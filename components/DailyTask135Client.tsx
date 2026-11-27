"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Plus,
  Check,
  Trash2,
  Edit3,
  RotateCw,
  Sparkles,
  Target,
  Flame,
  Layers,
  CheckCircle2,
  Clock,
  ArrowRight,
  AlertCircle,
  X,
  Users,
  CalendarDays,
  ListTodo,
  Play,
  CheckCheck,
  Lock,
  Unlock,
  CornerDownRight,
  ArrowUpRight,
  HelpCircle,
  Loader2,
} from "lucide-react";
import {
  DailyTask135Item,
  DailyTask135DayResponse,
  DailyTask135Priority,
  DailyTaskProgress,
  DayReviewStatus,
  getDailyTasks,
  createDailyTask,
  updateDailyTask,
  toggleDailyTask,
  updateTaskProgress,
  deleteDailyTask,
  startDay,
  reopenDay,
  closeDayAndReview,
  rolloverDailyTasks,
} from "../app/api/client/dailyTasks135";
import { getAllAdminsForAssignment, AdminAssignee } from "../app/api/client/leads";
import { getCurrentUser, isGlobalAdmin, AuthUser } from "../app/utils/auth";

// Format Date YYYY-MM-DD
const formatDateStr = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

// Next day calculation
const getNextDayStr = (dateStr: string): string => {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) {
    const now = new Date();
    now.setDate(now.getDate() + 1);
    return formatDateStr(now);
  }
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + 1);
  return formatDateStr(date);
};

// Pretty Display Date
const formatDisplayDate = (dateStr: string): string => {
  if (!dateStr) return "";
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const getRelativeLabel = (dateStr: string): string | null => {
  const today = formatDateStr(new Date());
  if (dateStr === today) return "Today";

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (dateStr === formatDateStr(yesterday)) return "Yesterday";

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (dateStr === formatDateStr(tomorrow)) return "Tomorrow";

  return null;
};

const PROGRESS_STEPS: DailyTaskProgress[] = [0, 25, 50, 75, 100];

export default function DailyTask135Client() {
  const [currentUser] = useState<AuthUser | null>(() => getCurrentUser());
  const isAdmin = isGlobalAdmin(currentUser);

  // Selected Date (defaults to today)
  const [selectedDate, setSelectedDate] = useState<string>(() => formatDateStr(new Date()));

  // Team Admin filter (for Super Admin)
  const [admins, setAdmins] = useState<AdminAssignee[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>("");

  // Data State
  const [dayData, setDayData] = useState<DailyTask135DayResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Modal State for Add / Edit
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [editingTask, setEditingTask] = useState<DailyTask135Item | null>(null);
  const [modalPriority, setModalPriority] = useState<DailyTask135Priority>("major");
  const [modalTitle, setModalTitle] = useState<string>("");
  const [modalDescription, setModalDescription] = useState<string>("");
  const [modalSubmitting, setModalSubmitting] = useState<boolean>(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Review & Close Day Modal State
  const [reviewModalOpen, setReviewModalOpen] = useState<boolean>(false);
  const [reviewTaskUpdates, setReviewTaskUpdates] = useState<
    Record<string, { progressPercentage: DailyTaskProgress; moveToTomorrow: boolean }>
  >({});
  const [tomorrowSlotLimits, setTomorrowSlotLimits] = useState<{
    majorRemaining: number;
    mediumRemaining: number;
    lowRemaining: number;
  }>({ majorRemaining: 1, mediumRemaining: 3, lowRemaining: 5 });
  const [reviewNotes, setReviewNotes] = useState<string>("");
  const [reviewSubmitting, setReviewSubmitting] = useState<boolean>(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  // Actions Loading State
  const [startingDay, setStartingDay] = useState<boolean>(false);
  const [reopeningDay, setReopeningDay] = useState<boolean>(false);
  const [notification, setNotification] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Fetch sub-admins if admin
  useEffect(() => {
    if (isAdmin) {
      getAllAdminsForAssignment()
        .then((list) => {
          setAdmins(list || []);
        })
        .catch(() => {});
    }
  }, [isAdmin]);

  // Auto-dismiss notifications
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  // Load Day Data
  const loadDayTasks = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await getDailyTasks(selectedDate, selectedUserId || undefined);
      setDayData(res);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to load 1-3-5 tasks");
    } finally {
      setLoading(false);
    }
  }, [selectedDate, selectedUserId]);

  useEffect(() => {
    loadDayTasks();
  }, [loadDayTasks]);

  // Date Navigation handlers
  const handlePrevDay = () => {
    const [y, m, d] = selectedDate.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    date.setDate(date.getDate() - 1);
    setSelectedDate(formatDateStr(date));
  };

  const handleNextDay = () => {
    const [y, m, d] = selectedDate.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    date.setDate(date.getDate() + 1);
    setSelectedDate(formatDateStr(date));
  };

  const handleToday = () => {
    setSelectedDate(formatDateStr(new Date()));
  };

  // Toggle Box Tick (Instant optimistic update + API call)
  const handleToggle = async (task: DailyTask135Item) => {
    if (!dayData) return;

    if (!isDayStarted) {
      setNotification({
        type: "error",
        text: "Please click 'Start My Day' at the bottom to start your day before checking off tasks.",
      });
      return;
    }

    const newCompleted = !task.completed;
    const newProgress: DailyTaskProgress = newCompleted ? 100 : 0;

    // Optimistically update local state
    setDayData((prev) => {
      if (!prev) return prev;
      const updateList = (list: DailyTask135Item[]) =>
        list.map((item) =>
          item._id === task._id
            ? {
                ...item,
                completed: newCompleted,
                progressPercentage: newProgress,
                completedAt: newCompleted ? new Date().toISOString() : null,
              }
            : item
        );

      const newMajor = updateList(prev.major);
      const newMedium = updateList(prev.medium);
      const newLow = updateList(prev.low);

      const majorCompleted = newMajor.filter((t) => t.completed || t.progressPercentage === 100).length;
      const mediumCompleted = newMedium.filter((t) => t.completed || t.progressPercentage === 100).length;
      const lowCompleted = newLow.filter((t) => t.completed || t.progressPercentage === 100).length;
      const totalCompleted = majorCompleted + mediumCompleted + lowCompleted;
      const pct = Math.round((totalCompleted / 9) * 100);

      const all = [...newMajor, ...newMedium, ...newLow];
      const partiallyCompleted = all.filter(
        (t) => !t.completed && t.progressPercentage > 0 && t.progressPercentage < 100
      ).length;
      const notDone = all.filter((t) => !t.completed && t.progressPercentage === 0).length;

      return {
        ...prev,
        major: newMajor,
        medium: newMedium,
        low: newLow,
        stats: {
          ...prev.stats,
          total: 9,
          completed: totalCompleted,
          pending: Math.max(0, 9 - totalCompleted),
          partiallyCompleted,
          notDone,
          percentage: pct,
          majorCompleted,
          mediumCompleted,
          lowCompleted,
          isAllCompleted: totalCompleted === 9,
        },
      };
    });

    try {
      await toggleDailyTask(task._id, newCompleted);
    } catch (err: any) {
      loadDayTasks();
      setNotification({ type: "error", text: err.message || "Failed to update task state" });
    }
  };

  // Inline Add Slot state
  const [activeAddSlot, setActiveAddSlot] = useState<string | null>(null);

  const handleInlineCreate = async (
    priority: DailyTask135Priority,
    title: string,
    description: string
  ) => {
    if (!title.trim()) return;
    try {
      await createDailyTask({
        date: selectedDate,
        priority,
        title: title.trim(),
        description: description.trim(),
        userId: selectedUserId || undefined,
      });
      setNotification({ type: "success", text: "Task added to 1-3-5 plan" });
      setActiveAddSlot(null);
      loadDayTasks();
    } catch (err: any) {
      setNotification({ type: "error", text: err.message || "Failed to add task" });
    }
  };

  // Open modal for new task
  const handleOpenAddModal = (priority: DailyTask135Priority) => {
    setEditingTask(null);
    setModalPriority(priority);
    setModalTitle("");
    setModalDescription("");
    setModalError(null);
    setModalOpen(true);
  };

  // Open modal for editing
  const handleOpenEditModal = (task: DailyTask135Item) => {
    setEditingTask(task);
    setModalPriority(task.priority);
    setModalTitle(task.title);
    setModalDescription(task.description || "");
    setModalError(null);
    setModalOpen(true);
  };

  // Handle Save (Add or Update)
  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalTitle.trim()) {
      setModalError("Please provide a task title");
      return;
    }

    setModalSubmitting(true);
    setModalError(null);

    try {
      if (editingTask) {
        await updateDailyTask(editingTask._id, {
          title: modalTitle.trim(),
          description: modalDescription.trim(),
          priority: modalPriority,
        });
        setNotification({ type: "success", text: "Task updated successfully" });
      } else {
        await createDailyTask({
          date: selectedDate,
          priority: modalPriority,
          title: modalTitle.trim(),
          description: modalDescription.trim(),
          userId: selectedUserId || undefined,
        });
        setNotification({ type: "success", text: "Task added to 1-3-5 plan" });
      }
      setModalOpen(false);
      loadDayTasks();
    } catch (err: any) {
      setModalError(err.message || "Failed to save daily task");
    } finally {
      setModalSubmitting(false);
    }
  };

  // Handle Delete
  const handleDeleteTask = async (task: DailyTask135Item) => {
    if (!window.confirm(`Delete "${task.title}"?`)) return;

    try {
      await deleteDailyTask(task._id);
      setNotification({ type: "success", text: "Task deleted" });
      loadDayTasks();
    } catch (err: any) {
      setNotification({ type: "error", text: err.message || "Failed to delete task" });
    }
  };

  // Handle Start My Day
  const handleStartDay = async () => {
    setStartingDay(true);
    try {
      const res = await startDay(selectedDate, selectedUserId || undefined);
      setNotification({ type: "success", text: res.message || "Your day has started! You can now check off your tasks." });
      setDayData((prev) => (prev ? { ...prev, dayStartedAt: new Date().toISOString(), dayReviewStatus: "Open" } : prev));
      await loadDayTasks();
    } catch (err: any) {
      setNotification({ type: "error", text: err.message || "Failed to start day" });
    } finally {
      setStartingDay(false);
    }
  };

  // Handle Reopen Day
  const handleReopenDay = async () => {
    if (!window.confirm("Reopen this day? You will be able to edit task statuses and add more items.")) {
      return;
    }
    setReopeningDay(true);
    try {
      const res = await reopenDay(selectedDate, selectedUserId || undefined);
      setNotification({ type: "success", text: res.message });
      loadDayTasks();
    } catch (err: any) {
      setNotification({ type: "error", text: err.message || "Failed to reopen day" });
    } finally {
      setReopeningDay(false);
    }
  };

  // Open "Review & Close My Day" Modal
  const handleOpenReviewModal = async () => {
    if (!dayData) return;

    const allTasks = [...dayData.major, ...dayData.medium, ...dayData.low];
    const initialUpdates: Record<
      string,
      { progressPercentage: DailyTaskProgress; moveToTomorrow: boolean }
    > = {};

    allTasks.forEach((t) => {
      initialUpdates[t._id] = {
        progressPercentage: t.progressPercentage || (t.completed ? 100 : 0),
        moveToTomorrow: !t.completed && t.progressPercentage < 100, // Pre-select incomplete tasks to move
      };
    });

    setReviewTaskUpdates(initialUpdates);
    setReviewNotes("");
    setReviewError(null);

    // Fetch tomorrow's tasks to calculate remaining capacity
    try {
      const tomorrowStr = getNextDayStr(selectedDate);
      const tomorrowData = await getDailyTasks(tomorrowStr, selectedUserId || undefined);
      setTomorrowSlotLimits({
        majorRemaining: Math.max(0, 1 - (tomorrowData.major?.length || 0)),
        mediumRemaining: Math.max(0, 3 - (tomorrowData.medium?.length || 0)),
        lowRemaining: Math.max(0, 5 - (tomorrowData.low?.length || 0)),
      });
    } catch {
      setTomorrowSlotLimits({ majorRemaining: 1, mediumRemaining: 3, lowRemaining: 5 });
    }

    setReviewModalOpen(true);
  };

  // Update task in review modal
  const handleReviewProgressChange = (taskId: string, progressPercentage: DailyTaskProgress) => {
    setReviewTaskUpdates((prev) => {
      const existing = prev[taskId] || { progressPercentage: 0, moveToTomorrow: true };
      const isNowCompleted = progressPercentage === 100;
      return {
        ...prev,
        [taskId]: {
          progressPercentage,
          moveToTomorrow: isNowCompleted ? false : existing.moveToTomorrow,
        },
      };
    });
  };

  const handleReviewMoveToggle = (taskId: string) => {
    setReviewTaskUpdates((prev) => {
      const existing = prev[taskId] || { progressPercentage: 0, moveToTomorrow: false };
      return {
        ...prev,
        [taskId]: {
          ...existing,
          moveToTomorrow: !existing.moveToTomorrow,
        },
      };
    });
  };

  // Submit Review & Close Day
  const handleConfirmCloseDay = async () => {
    setReviewSubmitting(true);
    setReviewError(null);

    try {
      const taskUpdates = Object.entries(reviewTaskUpdates).map(([taskId, val]) => ({
        taskId,
        progressPercentage: val.progressPercentage,
        moveToTomorrow: val.moveToTomorrow,
      }));

      const res = await closeDayAndReview({
        date: selectedDate,
        userId: selectedUserId || undefined,
        taskUpdates,
        notes: reviewNotes,
      });

      setNotification({
        type: "success",
        text: res.message || "Your day has been successfully closed. Unfinished tasks carried forward.",
      });
      setReviewModalOpen(false);
      loadDayTasks();
    } catch (err: any) {
      setReviewError(err.message || "Failed to close day");
    } finally {
      setReviewSubmitting(false);
    }
  };

  // Calculations for display
  const majorCount = dayData?.major?.length || 0;
  const mediumCount = dayData?.medium?.length || 0;
  const lowCount = dayData?.low?.length || 0;

  const majorCompleted =
    dayData?.stats?.majorCompleted ?? (dayData?.major?.filter((t) => t.completed || t.progressPercentage === 100).length || 0);
  const mediumCompleted =
    dayData?.stats?.mediumCompleted ?? (dayData?.medium?.filter((t) => t.completed || t.progressPercentage === 100).length || 0);
  const lowCompleted =
    dayData?.stats?.lowCompleted ?? (dayData?.low?.filter((t) => t.completed || t.progressPercentage === 100).length || 0);

  const completedTasks = majorCompleted + mediumCompleted + lowCompleted;
  const totalTasks = 9; // Total 1-3-5 Rule Target: 1 Major + 3 Medium + 5 Low = 9
  const percentage = Math.round((completedTasks / totalTasks) * 100);

  const relativeLabel = getRelativeLabel(selectedDate);
  const isDayClosed = dayData?.dayReviewStatus === "Closed";
  const isDayStarted = Boolean(dayData?.dayStartedAt) || isDayClosed;

  // Incomplete tasks for Review Modal
  const allCurrentTasks = useMemo(() => {
    if (!dayData) return [];
    return [...dayData.major, ...dayData.medium, ...dayData.low];
  }, [dayData]);

  const reviewIncompleteTasks = useMemo(() => {
    return allCurrentTasks.filter((task) => {
      const update = reviewTaskUpdates[task._id];
      const prog = update ? update.progressPercentage : task.progressPercentage;
      return prog < 100;
    });
  }, [allCurrentTasks, reviewTaskUpdates]);

  const reviewSummaryCounts = useMemo(() => {
    let completedCount = 0;
    let partialCount = 0;
    let notDoneCount = 0;
    let movedToTomorrowCount = 0;

    allCurrentTasks.forEach((t) => {
      const update = reviewTaskUpdates[t._id];
      const prog = update ? update.progressPercentage : t.progressPercentage;
      if (prog === 100) {
        completedCount++;
      } else {
        if (prog > 0) partialCount++;
        else notDoneCount++;

        if (update?.moveToTomorrow) {
          movedToTomorrowCount++;
        }
      }
    });

    const remainingIncompleteCount = Math.max(
      0,
      allCurrentTasks.length - completedCount - movedToTomorrowCount
    );

    return {
      totalTasks: allCurrentTasks.length,
      completedCount,
      partialCount,
      notDoneCount,
      movedToTomorrowCount,
      remainingIncompleteCount,
    };
  }, [allCurrentTasks, reviewTaskUpdates]);

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-5 font-sans space-y-6 pb-28">
      
      {/* Toast Notification */}
      {notification && (
        <div
          className={`fixed top-18 right-6 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-lg shadow-lg text-[13px] font-medium transition-all animate-in slide-in-from-top-2 ${
            notification.type === "success"
              ? "bg-emerald-600 text-white shadow-emerald-700/20"
              : "bg-rose-600 text-white shadow-rose-700/20"
          }`}
        >
          {notification.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
          )}
          <span>{notification.text}</span>
          <button
            onClick={() => setNotification(null)}
            className="ml-2 hover:opacity-80 p-0.5 rounded cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Top Controls Bar: Date Navigation & Team Switcher */}
      <div className="bg-white rounded-xl shadow-xs border border-slate-200/80 p-3 sm:p-3.5 px-3 sm:px-4 flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
        
        {/* Left: Date Switcher */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <div className="flex items-center bg-slate-100 rounded-lg p-1 border border-slate-200">
            <button
              onClick={handlePrevDay}
              title="Previous Day"
              className="p-1.5 rounded-md hover:bg-white text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={handleToday}
              className={`px-2.5 sm:px-3 py-1 rounded-md text-[12.5px] font-medium transition-colors cursor-pointer ${
                selectedDate === formatDateStr(new Date())
                  ? "bg-white text-[#1976d2] shadow-xs font-semibold"
                  : "text-slate-600 hover:text-slate-900 hover:bg-white/60"
              }`}
            >
              Today
            </button>
            <button
              onClick={handleNextDay}
              title="Next Day"
              className="p-1.5 rounded-md hover:bg-white text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Date Picker Input */}
          <div className="relative flex items-center">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              className="pl-8 pr-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[13px] text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
            />
            <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
          </div>

          {/* Date Heading & Status Badge */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 pl-1">
            <span className="text-[14px] sm:text-[15px] font-bold text-slate-900">
              {formatDisplayDate(selectedDate)}
            </span>
            {relativeLabel && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                {relativeLabel}
              </span>
            )}
            {isDayClosed ? (
              <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300">
                <Lock className="w-3 h-3" />
                Day Closed
              </span>
            ) : isDayStarted ? (
              <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Day in Progress
              </span>
            ) : (
              <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
                Planning Phase
              </span>
            )}
          </div>
        </div>

        {/* Right: Sub-Admin Selector (Super Admin) */}
        {isAdmin && (
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="bg-slate-50 border border-slate-200 text-slate-700 text-[12.5px] font-medium rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer w-full md:w-auto"
            >
              <option value="">My Daily Tasks</option>
              {admins.map((adm) => (
                <option key={adm.id} value={adm.id}>
                  {adm.name} ({adm.role === "super_admin" ? "Global Admin" : "Sub-Admin"})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* 1-3-5 Daily Productivity Focus Banner (Clean Light Design) */}
      <div className="bg-white text-slate-800 rounded-xl p-3.5 sm:p-5 shadow-2xs border border-slate-200">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          
          {/* Left Text & Progress Bar */}
          <div className="flex-1 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="text-[14px] sm:text-[15px] font-bold tracking-tight text-slate-900">
                  1-3-5 Daily Productivity Focus
                </h3>
                <span className="text-[11.5px] sm:text-[12px] text-slate-500 font-medium">
                  {completedTasks} of {totalTasks} completed
                </span>
              </div>
            </div>

            <p className="text-[12px] text-slate-500 font-normal">
              1 Major Goal, 3 Medium Priorities and 5 Low Quick Wins each day.
            </p>

            {/* Visual Progress Bar (Light Track + Clean Accent Fill) */}
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden mt-2.5">
              <div
                className="h-full bg-[#1976d2] rounded-full transition-all duration-500"
                style={{ width: `${percentage}%` }}
              />
            </div>
          </div>

          {/* Right Percentage & 3 Pills */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 sm:gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100">
            
            {/* Percentage Display */}
            <div className="text-right pr-2">
              <span className="text-[24px] sm:text-[26px] font-extrabold text-slate-900 leading-none tracking-tight">
                {percentage}%
              </span>
            </div>

            {/* 1 MAJOR Pill */}
            <div className="flex-1 sm:flex-initial flex flex-col items-center justify-center px-3.5 py-2 rounded-lg bg-rose-50/70 border border-rose-200/80 min-w-[70px]">
              <span className="text-[10px] uppercase font-bold text-rose-700 tracking-wider">
                1 MAJOR
              </span>
              <span className="text-[14px] font-bold text-slate-800">
                {majorCompleted} / 1
              </span>
            </div>

            {/* 3 MEDIUM Pill */}
            <div className="flex-1 sm:flex-initial flex flex-col items-center justify-center px-3.5 py-2 rounded-lg bg-blue-50/70 border border-blue-200/80 min-w-[70px]">
              <span className="text-[10px] uppercase font-bold text-[#1976d2] tracking-wider">
                3 MEDIUM
              </span>
              <span className="text-[14px] font-bold text-slate-800">
                {mediumCompleted} / 3
              </span>
            </div>

            {/* 5 LOW Pill */}
            <div className="flex-1 sm:flex-initial flex flex-col items-center justify-center px-3.5 py-2 rounded-lg bg-emerald-50/70 border border-emerald-200/80 min-w-[70px]">
              <span className="text-[10px] uppercase font-bold text-emerald-700 tracking-wider">
                5 LOW
              </span>
              <span className="text-[14px] font-bold text-slate-800">
                {lowCompleted} / 5
              </span>
            </div>

          </div>

        </div>
      </div>

      {/* 3 Main Column Grids (Attractive 1-3-5 Cards matching image) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">

        {/* =========================================================
            COLUMN 1: 1 MAJOR TASK (1 Box)
        ========================================================= */}
        <div className="bg-white rounded-2xl shadow-xs border border-rose-100 overflow-hidden flex flex-col">
          
          {/* Header */}
          <div className="px-4 py-3.5 bg-rose-50/70 border-b border-rose-100/80 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-6.5 h-6.5 rounded-lg bg-rose-600 text-white flex items-center justify-center font-bold text-[12.5px] shadow-xs">
                1
              </div>
              <div>
                <h3 className="text-[13.5px] font-bold text-slate-900 leading-tight">
                  1 Major Task
                </h3>
                <p className="text-[11px] text-slate-500">
                  Highest Priority & Impact
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white text-rose-700 border border-rose-200 shadow-2xs">
                {majorCount}/1
              </span>
              {majorCount < 1 && !isDayClosed && (
                <button
                  type="button"
                  onClick={() => !isDayClosed && setActiveAddSlot("major-0")}
                  className="w-6 h-6 rounded-md bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow-xs transition-colors cursor-pointer"
                  title="Add 1 Major Task"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[3]" />
                </button>
              )}
            </div>
          </div>

          {/* Body: Exactly 1 Box */}
          <div className="p-3.5 space-y-3.5 flex-1">
            {dayData?.major && dayData.major.length > 0 ? (
              <TaskCard
                task={dayData.major[0]}
                priorityType="major"
                onToggle={() => handleToggle(dayData.major[0])}
                onEdit={() => handleOpenEditModal(dayData.major[0])}
                onDelete={() => handleDeleteTask(dayData.major[0])}
                isDayStarted={isDayStarted}
                disabled={isDayClosed}
              />
            ) : (
              <EmptySlotCard
                priority="major"
                slotNumber={1}
                totalSlots={1}
                isAdding={activeAddSlot === "major-0"}
                onStartAdd={() => !isDayClosed && setActiveAddSlot("major-0")}
                onCancelAdd={() => setActiveAddSlot(null)}
                onSubmitAdd={(title, desc) => handleInlineCreate("major", title, desc)}
                disabled={isDayClosed}
              />
            )}

            {/* Primary Daily Objective Callout (Matching uploaded image) */}
            <div className="rounded-xl bg-rose-50/60 border border-rose-100 p-3.5 space-y-1">
              <h5 className="text-[12px] font-bold text-rose-700">
                Primary daily objective
              </h5>
              <p className="text-[11.5px] text-slate-500 leading-relaxed">
                Finish this #1 critical task before branching into secondary work.
              </p>
            </div>
          </div>
        </div>

        {/* =========================================================
            COLUMN 2: 3 MEDIUM TASKS (3 Boxes)
        ========================================================= */}
        <div className="bg-white rounded-2xl shadow-xs border border-blue-100 overflow-hidden flex flex-col">
          
          {/* Header */}
          <div className="px-4 py-3.5 bg-blue-50/70 border-b border-blue-100/80 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-6.5 h-6.5 rounded-lg bg-[#1976d2] text-white flex items-center justify-center font-bold text-[12.5px] shadow-xs">
                3
              </div>
              <div>
                <h3 className="text-[13.5px] font-bold text-slate-900 leading-tight">
                  3 Medium Tasks
                </h3>
                <p className="text-[11px] text-slate-500">
                  Core Operational Priorities
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white text-blue-700 border border-blue-200 shadow-2xs">
                {mediumCount}/3
              </span>
              {mediumCount < 3 && !isDayClosed && (
                <button
                  type="button"
                  onClick={() => !isDayClosed && setActiveAddSlot("medium-0")}
                  className="w-6 h-6 rounded-md bg-[#1976d2] hover:bg-blue-700 text-white flex items-center justify-center shadow-xs transition-colors cursor-pointer"
                  title="Add Medium Task"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[3]" />
                </button>
              )}
            </div>
          </div>

          {/* Body: Exactly 3 Boxes */}
          <div className="p-3.5 space-y-3 flex-1">
            {/* Added Medium Tasks */}
            {dayData?.medium?.map((task) => (
              <TaskCard
                key={task._id}
                task={task}
                priorityType="medium"
                onToggle={() => handleToggle(task)}
                onEdit={() => handleOpenEditModal(task)}
                onDelete={() => handleDeleteTask(task)}
                isDayStarted={isDayStarted}
                disabled={isDayClosed}
              />
            ))}

            {/* Remaining Empty Medium Slots to complete total 3 boxes */}
            {Array.from({ length: Math.max(0, 3 - mediumCount) }).map((_, idx) => {
              const slotId = `medium-${idx}`;
              return (
                <EmptySlotCard
                  key={`empty-medium-${idx}`}
                  priority="medium"
                  slotNumber={mediumCount + idx + 1}
                  totalSlots={3}
                  isAdding={activeAddSlot === slotId}
                  onStartAdd={() => !isDayClosed && setActiveAddSlot(slotId)}
                  onCancelAdd={() => setActiveAddSlot(null)}
                  onSubmitAdd={(title, desc) => handleInlineCreate("medium", title, desc)}
                  disabled={isDayClosed}
                />
              );
            })}
          </div>
        </div>

        {/* =========================================================
            COLUMN 3: 5 LOW PRIORITY TASKS (5 Boxes)
        ========================================================= */}
        <div className="bg-white rounded-2xl shadow-xs border border-emerald-100 overflow-hidden flex flex-col">
          
          {/* Header */}
          <div className="px-4 py-3.5 bg-emerald-50/70 border-b border-emerald-100/80 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-6.5 h-6.5 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-[12.5px] shadow-xs">
                5
              </div>
              <div>
                <h3 className="text-[13.5px] font-bold text-slate-900 leading-tight">
                  5 Low Priority Tasks
                </h3>
                <p className="text-[11px] text-slate-500">
                  Quick Wins & Errands
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white text-emerald-700 border border-emerald-200 shadow-2xs">
                {lowCount}/5
              </span>
              {lowCount < 5 && !isDayClosed && (
                <button
                  type="button"
                  onClick={() => !isDayClosed && setActiveAddSlot("low-0")}
                  className="w-6 h-6 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center shadow-xs transition-colors cursor-pointer"
                  title="Add Low Task"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[3]" />
                </button>
              )}
            </div>
          </div>

          {/* Body: Exactly 5 Boxes */}
          <div className="p-3.5 space-y-3 flex-1">
            {/* Added Low Tasks */}
            {dayData?.low?.map((task) => (
              <TaskCard
                key={task._id}
                task={task}
                priorityType="low"
                onToggle={() => handleToggle(task)}
                onEdit={() => handleOpenEditModal(task)}
                onDelete={() => handleDeleteTask(task)}
                isDayStarted={isDayStarted}
                disabled={isDayClosed}
              />
            ))}

            {/* Remaining Empty Low Slots to complete total 5 boxes */}
            {Array.from({ length: Math.max(0, 5 - lowCount) }).map((_, idx) => {
              const slotId = `low-${idx}`;
              return (
                <EmptySlotCard
                  key={`empty-low-${idx}`}
                  priority="low"
                  slotNumber={lowCount + idx + 1}
                  totalSlots={5}
                  isAdding={activeAddSlot === slotId}
                  onStartAdd={() => !isDayClosed && setActiveAddSlot(slotId)}
                  onCancelAdd={() => setActiveAddSlot(null)}
                  onSubmitAdd={(title, desc) => handleInlineCreate("low", title, desc)}
                  disabled={isDayClosed}
                />
              );
            })}
          </div>
        </div>

      </div>

      {/* =========================================================================
          BOTTOM BIG BUTTON BAR (Matching image: Start My Day / Review & Close My Day)
      ========================================================================= */}
      <div className="sticky bottom-3 z-30 bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-slate-200/90 p-4 px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all">
        
        {/* Left Info Text */}
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
              isDayClosed
                ? "bg-slate-100 text-slate-600"
                : isDayStarted
                ? "bg-emerald-50 text-emerald-600 border border-emerald-200"
                : "bg-blue-50 text-[#1976d2] border border-blue-200"
            }`}
          >
            {isDayClosed ? (
              <Lock className="w-5 h-5" />
            ) : isDayStarted ? (
              <CheckCheck className="w-5 h-5" />
            ) : (
              <Sparkles className="w-5 h-5" />
            )}
          </div>
          <div>
            <h4 className="text-[14px] font-bold text-slate-900 leading-tight">
              {isDayClosed
                ? "Day closed & archived."
                : isDayStarted
                ? "Day in progress."
                : "Plan your day."}
            </h4>
            <p className="text-[12px] text-slate-500 mt-0.5">
              {isDayClosed
                ? "Your review summary is recorded and unfinished tasks were moved to tomorrow."
                : isDayStarted
                ? "Track task progress as you go. Review incomplete tasks and close your day when finished."
                : "Add up to 9 tasks, then start your day to begin checking them off."}
            </p>
          </div>
        </div>

        {/* Right Big Button */}
        <div className="flex items-center gap-3 self-end sm:self-center">
          {isDayClosed ? (
            <button
              type="button"
              onClick={handleReopenDay}
              disabled={reopeningDay}
              className="flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-[13.5px] text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 shadow-xs transition-all cursor-pointer"
            >
              <Unlock className="w-4 h-4 text-slate-600" />
              <span>{reopeningDay ? "Reopening Day..." : "Reopen Day"}</span>
            </button>
          ) : isDayStarted ? (
            /* Review & Close My Day Big Button (Only appears once day is started) */
            <button
              type="button"
              onClick={handleOpenReviewModal}
              className="flex items-center gap-2.5 px-8 py-3.5 rounded-xl font-bold text-[14px] text-white bg-[#1976d2] hover:bg-[#1565c0] shadow-md hover:shadow-lg active:scale-98 transition-all cursor-pointer"
            >
              <CheckCheck className="w-4.5 h-4.5 text-white" />
              <span>Review & Close My Day</span>
            </button>
          ) : (
            /* Start My Day Big Button (Requires at least 1 task) */
            <div className="flex flex-col sm:items-end gap-1">
              <button
                type="button"
                onClick={() => {
                  if (allCurrentTasks.length === 0) {
                    setNotification({
                      type: "error",
                      text: "Please add at least 1 task to your 1-3-5 plan before starting your day.",
                    });
                    return;
                  }
                  handleStartDay();
                }}
                disabled={startingDay || allCurrentTasks.length === 0}
                className={`flex items-center gap-2.5 px-8 py-3.5 rounded-xl font-bold text-[14px] transition-all cursor-pointer ${
                  allCurrentTasks.length === 0
                    ? "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"
                    : "bg-[#1976d2] hover:bg-blue-700 text-white shadow-md hover:shadow-lg active:scale-98"
                }`}
              >
                <Play className={`w-4 h-4 fill-current ${startingDay ? "animate-spin" : ""}`} />
                <span>{startingDay ? "Starting Day..." : "Start My Day"}</span>
              </button>
              {allCurrentTasks.length === 0 && (
                <span className="text-[10.5px] text-amber-600 font-semibold">
                  * At least 1 task required to start
                </span>
              )}
            </div>
          )}
        </div>

      </div>

      {/* =========================================================================
          MODAL: REVIEW & CLOSE MY DAY
      ========================================================================= */}
      {reviewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-lg shadow-2xl border border-slate-300 w-full max-w-2xl overflow-hidden flex flex-col font-sans text-slate-800 my-6">
            
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-white">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-md bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shrink-0">
                  <CheckCheck className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="text-[17px] font-semibold text-slate-900 tracking-tight">Review & Close My Day</h3>
                  <p className="text-[12px] text-slate-500 font-normal">
                    {formatDisplayDate(selectedDate)} — Evaluate incomplete tasks and set up tomorrow
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReviewModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
                title="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
              
              {reviewError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[12.5px] flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{reviewError}</span>
                </div>
              )}

              {/* Incomplete Tasks Section */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-[13px] font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                    <span>Incomplete Tasks</span>
                    <span className="px-2 py-0.2 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800">
                      {reviewIncompleteTasks.length} remaining
                    </span>
                  </h4>
                  <span className="text-[11.5px] text-slate-500">
                    Carry forward target: <strong>Tomorrow ({formatDisplayDate(getNextDayStr(selectedDate))})</strong>
                  </span>
                </div>

                {reviewIncompleteTasks.length === 0 ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-6 text-center">
                    <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-2" />
                    <h5 className="text-[14px] font-bold text-emerald-900">
                      Outstanding! All Planned Tasks Are 100% Completed
                    </h5>
                    <p className="text-[12px] text-emerald-700 mt-1 max-w-md mx-auto">
                      You have zero incomplete tasks left for today. You can confirm and close your day with a clean slate!
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {reviewIncompleteTasks.map((task) => {
                      const update = reviewTaskUpdates[task._id] || {
                        progressPercentage: task.progressPercentage,
                        moveToTomorrow: true,
                      };

                      const priorityBadge = {
                        major: { label: "1 Major", class: "bg-rose-100 text-rose-800 border-rose-200" },
                        medium: { label: "3 Medium", class: "bg-blue-100 text-blue-800 border-blue-200" },
                        low: { label: "5 Low", class: "bg-emerald-100 text-emerald-800 border-emerald-200" },
                      }[task.priority];

                      // Tomorrow slot limit check
                      const slotRemaining =
                        task.priority === "major"
                          ? tomorrowSlotLimits.majorRemaining
                          : task.priority === "medium"
                          ? tomorrowSlotLimits.mediumRemaining
                          : tomorrowSlotLimits.lowRemaining;

                      const isTomorrowFull = slotRemaining <= 0;

                      return (
                        <div
                          key={task._id}
                          className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3 transition-colors hover:bg-slate-50 hover:border-slate-300"
                        >
                          {/* Task Title & Priority */}
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span
                                  className={`px-2 py-0.2 rounded-full text-[10px] font-bold uppercase border ${priorityBadge.class}`}
                                >
                                  {priorityBadge.label}
                                </span>
                                <h5 className="text-[13.5px] font-bold text-slate-900 leading-tight">
                                  {task.title}
                                </h5>
                              </div>
                              {task.description && (
                                <p className="text-[12px] text-slate-500 mt-1 line-clamp-2">
                                  {task.description}
                                </p>
                              )}
                            </div>
                            <span className="text-[12px] font-bold text-slate-700 bg-white border border-slate-200 px-2 py-1 rounded-md">
                              {update.progressPercentage}%
                            </span>
                          </div>

                          {/* Progress Selector */}
                          <div>
                            <div className="flex items-center justify-between text-[11px] text-slate-600 mb-1 font-medium">
                              <span>Update Progress:</span>
                              <span className={update.progressPercentage === 100 ? "text-emerald-600 font-bold" : "text-slate-700 font-semibold"}>
                                {update.progressPercentage === 100
                                  ? "100% (Completed)"
                                  : `${update.progressPercentage}% Completed`}
                              </span>
                            </div>

                            {/* Visual Progress Bar in Review Modal */}
                            <div className="w-full h-2 bg-slate-200/80 rounded-full overflow-hidden mb-2">
                              <div
                                className={`h-full transition-all duration-300 rounded-full ${
                                  update.progressPercentage === 100
                                    ? "bg-emerald-500"
                                    : update.progressPercentage >= 75
                                    ? "bg-blue-600"
                                    : update.progressPercentage >= 50
                                    ? "bg-blue-500"
                                    : update.progressPercentage >= 25
                                    ? "bg-amber-500"
                                    : "bg-transparent"
                                }`}
                                style={{ width: `${update.progressPercentage}%` }}
                              />
                            </div>

                            <div className="grid grid-cols-5 gap-1.5">
                              {PROGRESS_STEPS.map((step) => {
                                const isSelected = update.progressPercentage === step;
                                return (
                                  <button
                                    key={step}
                                    type="button"
                                    onClick={() => handleReviewProgressChange(task._id, step)}
                                    className={`py-1.5 px-1 rounded-lg text-[11.5px] font-semibold text-center transition-all cursor-pointer border ${
                                      isSelected
                                        ? step === 100
                                          ? "bg-emerald-600 border-emerald-600 text-white shadow-xs"
                                          : "bg-[#1976d2] border-[#1976d2] text-white shadow-xs"
                                        : "bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-100"
                                    }`}
                                  >
                                    {step === 0
                                      ? "Not Started (0%)"
                                      : step === 100
                                      ? "Complete (100%)"
                                      : `${step}% Complete`}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Forward Task to Next Day Option (When progress < 100%) */}
                          {update.progressPercentage < 100 ? (
                            <div className="pt-2.5 border-t border-slate-200 space-y-1">
                              <div
                                onClick={() => !isTomorrowFull && handleReviewMoveToggle(task._id)}
                                className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                                  update.moveToTomorrow
                                    ? "bg-blue-50/80 border-blue-400 ring-1 ring-blue-500 shadow-2xs"
                                    : "bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                                } ${isTomorrowFull ? "opacity-60 cursor-not-allowed" : ""}`}
                              >
                                <div className="flex items-center gap-3">
                                  <div
                                    className={`w-5 h-5 rounded-md flex items-center justify-center border transition-all ${
                                      update.moveToTomorrow
                                        ? "bg-[#1976d2] border-[#1976d2] text-white"
                                        : "border-slate-300 bg-white"
                                    }`}
                                  >
                                    {update.moveToTomorrow && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                                  </div>
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <span className="text-[13px] font-bold text-slate-800">
                                        Forward task to next day
                                      </span>
                                      <span
                                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                                          update.moveToTomorrow
                                            ? "bg-blue-600 text-white"
                                            : "bg-slate-200 text-slate-600"
                                        }`}
                                      >
                                        {update.moveToTomorrow ? "Forwarding to Tomorrow" : "Keep in Today's History"}
                                      </span>
                                    </div>
                                    <p className="text-[11.5px] text-slate-500 mt-0.5">
                                      {update.moveToTomorrow
                                        ? `Task will appear in tomorrow's 1-3-5 planner resuming at ${update.progressPercentage}% progress`
                                        : "Task remains recorded in today's history and will not be carried over"}
                                    </p>
                                  </div>
                                </div>

                                {isTomorrowFull ? (
                                  <span className="text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-md shrink-0">
                                    Tomorrow&apos;s slot full
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleReviewMoveToggle(task._id);
                                    }}
                                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                                      update.moveToTomorrow
                                        ? "bg-[#1976d2] text-white shadow-2xs"
                                        : "bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200"
                                    }`}
                                  >
                                    {update.moveToTomorrow ? "Selected" : "Forward to Next Day"}
                                  </button>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="pt-2.5 border-t border-slate-200 flex items-center gap-2 text-emerald-700 bg-emerald-50/70 p-2.5 rounded-lg border border-emerald-200">
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              <span className="text-[12px] font-semibold">Completed today — will not be carried forward to next day.</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Review Summary Statistics Card */}
              <div className="bg-slate-100/80 rounded-xl p-4 border border-slate-200 space-y-2">
                <h4 className="text-[12px] font-bold text-slate-700 uppercase tracking-wider">
                  Day Close Summary
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1 text-[12px]">
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                    <span className="text-slate-500 block text-[11px]">Total Tasks Planned</span>
                    <strong className="text-[14px] text-slate-900">
                      {reviewSummaryCounts.totalTasks}
                    </strong>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-emerald-200">
                    <span className="text-emerald-700 block text-[11px]">Completed (100%)</span>
                    <strong className="text-[14px] text-emerald-800">
                      {reviewSummaryCounts.completedCount}
                    </strong>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-blue-200">
                    <span className="text-blue-700 block text-[11px]">Partially Completed</span>
                    <strong className="text-[14px] text-blue-800">
                      {reviewSummaryCounts.partialCount}
                    </strong>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                    <span className="text-slate-500 block text-[11px]">Not Done (0%)</span>
                    <strong className="text-[14px] text-slate-900">
                      {reviewSummaryCounts.notDoneCount}
                    </strong>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-indigo-200">
                    <span className="text-indigo-700 block text-[11px]">Moved to Tomorrow</span>
                    <strong className="text-[14px] text-indigo-800">
                      {reviewSummaryCounts.movedToTomorrowCount}
                    </strong>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                    <span className="text-slate-500 block text-[11px]">Remaining in History</span>
                    <strong className="text-[14px] text-slate-900">
                      {reviewSummaryCounts.remainingIncompleteCount}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Optional Notes */}
              <div>
                <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                  Daily Handover Notes / Reflection (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Summarize key achievements, blockers, or notes for tomorrow..."
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-[12.5px] text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white resize-none"
                />
              </div>

            </div>

            {/* Footer */}
            <div className="px-6 py-3.5 bg-slate-50/70 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setReviewModalOpen(false)}
                className="px-4 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-medium rounded text-[13px] transition-colors cursor-pointer"
              >
                Cancel / Keep Open
              </button>
              <button
                type="button"
                onClick={handleConfirmCloseDay}
                disabled={reviewSubmitting}
                className="px-5 py-1.5 bg-[#1976d2] hover:bg-[#1565c0] text-white font-medium rounded text-[13px] shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {reviewSubmitting ? (
                  <>
                    <RotateCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Closing Day...</span>
                  </>
                ) : (
                  <>
                    <CheckCheck className="w-4 h-4" />
                    <span>Confirm & Close My Day</span>
                  </>
                )}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: ADD OR EDIT 1-3-5 TASK
      ========================================================================= */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-lg shadow-2xl border border-slate-300 w-full max-w-lg overflow-hidden flex flex-col font-sans text-slate-800">
            
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-white">
              <h3 className="text-[17px] font-semibold text-slate-900 tracking-tight flex items-center gap-2">
                <ListTodo className="w-5 h-5 text-[#1976d2]" />
                <span>{editingTask ? "Edit 1-3-5 Daily Task" : "Add 1-3-5 Daily Task"}</span>
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
                title="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveModal} className="p-5 space-y-4">
              {modalError && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[12.5px] flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              {/* Priority Selector (1-3-5) */}
              <div>
                <label className="block text-[12px] font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Select Priority Level (1-3-5)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  
                  {/* Major Button */}
                  <button
                    type="button"
                    onClick={() => setModalPriority("major")}
                    disabled={!editingTask && majorCount >= 1}
                    className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                      modalPriority === "major"
                        ? "border-rose-500 bg-rose-50/80 ring-1 ring-rose-500"
                        : "border-slate-200 hover:border-slate-300 bg-white"
                    } ${!editingTask && majorCount >= 1 ? "opacity-40 cursor-not-allowed bg-slate-50" : ""}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-bold text-rose-600">1 Major</span>
                      <span className="text-[10px] text-slate-500 font-medium">
                        {majorCount}/1
                      </span>
                    </div>
                    <p className="text-[10.5px] text-slate-500 mt-0.5 leading-tight">
                      Highest impact
                    </p>
                  </button>

                  {/* Medium Button */}
                  <button
                    type="button"
                    onClick={() => setModalPriority("medium")}
                    disabled={!editingTask && mediumCount >= 3}
                    className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                      modalPriority === "medium"
                        ? "border-blue-500 bg-blue-50/80 ring-1 ring-blue-500"
                        : "border-slate-200 hover:border-slate-300 bg-white"
                    } ${!editingTask && mediumCount >= 3 ? "opacity-40 cursor-not-allowed bg-slate-50" : ""}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-bold text-blue-600">3 Medium</span>
                      <span className="text-[10px] text-slate-500 font-medium">
                        {mediumCount}/3
                      </span>
                    </div>
                    <p className="text-[10.5px] text-slate-500 mt-0.5 leading-tight">
                      Core priorities
                    </p>
                  </button>

                  {/* Low Button */}
                  <button
                    type="button"
                    onClick={() => setModalPriority("low")}
                    disabled={!editingTask && lowCount >= 5}
                    className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                      modalPriority === "low"
                        ? "border-emerald-500 bg-emerald-50/80 ring-1 ring-emerald-500"
                        : "border-slate-200 hover:border-slate-300 bg-white"
                    } ${!editingTask && lowCount >= 5 ? "opacity-40 cursor-not-allowed bg-slate-50" : ""}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-bold text-emerald-600">5 Low</span>
                      <span className="text-[10px] text-slate-500 font-medium">
                        {lowCount}/5
                      </span>
                    </div>
                    <p className="text-[10.5px] text-slate-500 mt-0.5 leading-tight">
                      Quick wins
                    </p>
                  </button>

                </div>
              </div>

              {/* Task Title */}
              <div>
                <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                  Task Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Finalize Q4 Enterprise Contract with Acme Corp"
                  value={modalTitle}
                  onChange={(e) => setModalTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-[13px] text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white"
                />
              </div>

              {/* Task Description */}
              <div>
                <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                  Task Description & Action Items (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Check agreement clauses, confirm payment milestones with client, send final DocuSign..."
                  value={modalDescription}
                  onChange={(e) => setModalDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-[13px] text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white resize-none"
                />
              </div>

              {/* Date Info */}
              <div className="flex items-center justify-between pt-1 text-[11.5px] text-slate-500 border-t border-slate-100">
                <span>Date: <strong>{formatDisplayDate(selectedDate)}</strong></span>
                <span>User: <strong>{dayData?.user?.name || "Me"}</strong></span>
              </div>

              {/* Modal Actions */}
              <div className="px-6 py-3.5 bg-slate-50/70 border-t border-slate-200 -mx-5 -mb-5 mt-4 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-medium rounded text-[13px] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={modalSubmitting || !modalTitle.trim()}
                  className="px-5 py-1.5 bg-[#1976d2] hover:bg-[#1565c0] text-white font-medium rounded text-[13px] shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {modalSubmitting ? "Saving..." : editingTask ? "Update Task" : "Add Task"}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}

// =========================================================================
// SUB-COMPONENT: Task Box Card (With tick box, title, description, actions)
// =========================================================================
interface TaskCardProps {
  task: DailyTask135Item;
  priorityType: DailyTask135Priority;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
  isDayStarted: boolean;
  disabled?: boolean;
}

function TaskCard({
  task,
  priorityType,
  onToggle,
  onEdit,
  onDelete,
  isDayStarted,
  disabled = false,
}: TaskCardProps) {
  const accentClasses = {
    major: {
      border: "border-slate-200 hover:border-rose-300",
      badge: "bg-rose-100 text-rose-800 border-rose-200",
      badgeLabel: "1 Major",
    },
    medium: {
      border: "border-slate-200 hover:border-blue-300",
      badge: "bg-blue-100 text-blue-800 border-blue-200",
      badgeLabel: "3 Medium",
    },
    low: {
      border: "border-slate-200 hover:border-emerald-300",
      badge: "bg-emerald-100 text-emerald-800 border-emerald-200",
      badgeLabel: "5 Low",
    },
  }[priorityType];

  const progress = task.progressPercentage ?? (task.completed ? 100 : 0);
  const isComplete = progress === 100 || task.completed;

  return (
    <div
      className={`relative rounded-xl border p-4 transition-all duration-200 shadow-2xs hover:shadow-xs ${
        accentClasses.border
      } ${isComplete ? "bg-slate-50/80 border-slate-200 opacity-80" : "bg-white"}`}
    >
      <div className="flex items-start gap-3.5">
        
        {/* Checkbox Tick Option */}
        <button
          type="button"
          onClick={onToggle}
          disabled={disabled}
          title={
            !isDayStarted
              ? "Click 'Start My Day' at the bottom to start checking off tasks"
              : isComplete
              ? "Mark as pending"
              : "Tick to complete task"
          }
          className={`w-6 h-6 rounded-md flex items-center justify-center transition-all flex-shrink-0 mt-0.5 cursor-pointer disabled:cursor-not-allowed ${
            isComplete
              ? "bg-emerald-600 border-2 border-emerald-600 text-white shadow-xs hover:bg-emerald-700"
              : !isDayStarted
              ? "border-2 border-dashed border-slate-300 bg-slate-50 text-slate-300 hover:border-blue-400"
              : "border-2 border-slate-300 hover:border-[#1976d2] bg-white hover:bg-blue-50/50"
          }`}
        >
          {isComplete ? (
            <Check className="w-4 h-4 stroke-[3]" />
          ) : (
            <span className="w-2 h-2 rounded-xs bg-transparent" />
          )}
        </button>

        {/* Task Title & Details */}
        <div className="flex-1 min-w-0 pr-1">
          
          {/* Header Row: Title & Badges */}
          <div className="flex items-center gap-2 flex-wrap">
            <h4
              onClick={!disabled ? onToggle : undefined}
              className={`text-[14px] font-semibold leading-tight transition-colors ${
                disabled ? "cursor-default" : "cursor-pointer"
              } ${isComplete ? "line-through text-slate-400" : "text-slate-900 hover:text-[#1976d2]"}`}
            >
              {task.title}
            </h4>

            {/* Carried Forward Badge */}
            {task.isCarriedForward && (
              <span className="px-2 py-0.2 rounded-full text-[9.5px] font-bold bg-amber-100 text-amber-800 border border-amber-300 flex items-center gap-1">
                <CornerDownRight className="w-2.5 h-2.5" />
                Carried over {task.carriedForwardFrom ? `from ${task.carriedForwardFrom}` : ""}
              </span>
            )}

            {/* Carried Forward Partial Progress Badge (if carried over at 25%, 50%, or 75%) */}
            {!isComplete && task.progressPercentage > 0 && (
              <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                {task.progressPercentage}% Completed
              </span>
            )}

            {/* Completed Badge */}
            {isComplete && (
              <span className="px-2 py-0.2 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                <Check className="w-3 h-3 stroke-[2.5]" />
                Completed
              </span>
            )}
          </div>

          {/* Description */}
          {task.description && (
            <p
              className={`text-[12px] mt-1.5 leading-relaxed whitespace-pre-wrap ${
                isComplete ? "text-slate-400" : "text-slate-600"
              }`}
            >
              {task.description}
            </p>
          )}

          {/* Completion Timestamp */}
          {task.completedAt && (
            <div className="flex items-center gap-1 mt-2 text-[10.5px] text-slate-400">
              <Clock className="w-3 h-3 text-emerald-600" />
              <span>Done at {new Date(task.completedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
            </div>
          )}
        </div>

        {/* Action Buttons: Edit & Delete */}
        {!disabled && (
          <div className="flex items-center gap-1 flex-shrink-0">
            <button
              type="button"
              onClick={onEdit}
              title="Edit Task"
              className="p-1.5 rounded-md text-slate-400 hover:text-[#1976d2] hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <Edit3 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onDelete}
              title="Delete Task"
              className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}

      </div>
    </div>
  );
}

// =========================================================================
// SUB-COMPONENT: Empty Slot Box Card (Matching uploaded attractive image)
// =========================================================================
interface EmptySlotCardProps {
  priority: DailyTask135Priority;
  slotNumber: number;
  totalSlots: number;
  onClick?: () => void;
  disabled?: boolean;
  isAdding?: boolean;
  onStartAdd?: () => void;
  onCancelAdd?: () => void;
  onSubmitAdd?: (title: string, description: string) => Promise<void>;
}

function EmptySlotCard({
  priority,
  slotNumber,
  totalSlots,
  onClick,
  disabled = false,
  isAdding = false,
  onStartAdd,
  onCancelAdd,
  onSubmitAdd,
}: EmptySlotCardProps) {
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isAdding) {
      setTitle("");
      setDesc("");
      setSubmitting(false);
    }
  }, [isAdding]);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!title.trim() || submitting || !onSubmitAdd) return;
    setSubmitting(true);
    try {
      await onSubmitAdd(title, desc);
    } catch {
      setSubmitting(false);
    }
  };

  const config = {
    major: {
      border: "border-slate-300 hover:border-rose-400 hover:bg-rose-50/20",
      activeBorder: "border-rose-400 ring-2 ring-rose-100",
      iconBg: "border-rose-300 text-rose-500 group-hover:bg-rose-600 group-hover:text-white group-hover:border-rose-600",
      badgeBg: "bg-rose-50 text-rose-700 border-rose-200",
      btnBg: "bg-rose-600 hover:bg-rose-700 text-white",
      title: "Add 1 Major Task",
      subtitle: "Click to set your #1 highest impact objective",
    },
    medium: {
      border: "border-slate-300 hover:border-blue-400 hover:bg-blue-50/20",
      activeBorder: "border-blue-400 ring-2 ring-blue-100",
      iconBg: "border-blue-300 text-blue-500 group-hover:bg-[#1976d2] group-hover:text-white group-hover:border-[#1976d2]",
      badgeBg: "bg-blue-50 text-blue-700 border-blue-200",
      btnBg: "bg-[#1976d2] hover:bg-blue-700 text-white",
      title: "Add Medium Task",
      subtitle: "Click to assign a secondary priority or deal action",
    },
    low: {
      border: "border-slate-300 hover:border-emerald-400 hover:bg-emerald-50/20",
      activeBorder: "border-emerald-400 ring-2 ring-emerald-100",
      iconBg: "border-emerald-300 text-emerald-500 group-hover:bg-emerald-600 group-hover:text-white group-hover:border-emerald-600",
      badgeBg: "bg-emerald-50 text-emerald-700 border-emerald-200",
      btnBg: "bg-emerald-600 hover:bg-emerald-700 text-white",
      title: "Add Low Priority Task",
      subtitle: "Click to add a quick win, email, or follow-up",
    },
  }[priority];

  if (isAdding) {
    return (
      <form
        onSubmit={handleSubmit}
        className={`rounded-xl border ${config.activeBorder} bg-white p-3.5 shadow-xs space-y-2.5 transition-all`}
      >
        <div className="flex items-center justify-between pb-1 border-b border-slate-100">
          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${config.badgeBg}`}>
            New {priority} Task • Slot {slotNumber}/{totalSlots}
          </span>
          <button
            type="button"
            onClick={onCancelAdd}
            className="text-slate-400 hover:text-slate-600 p-0.5 rounded cursor-pointer"
            title="Cancel"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div>
          <input
            type="text"
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              } else if (e.key === "Escape") {
                e.preventDefault();
                onCancelAdd?.();
              }
            }}
            placeholder="Task title or goal..."
            className="w-full px-2.5 py-1.5 text-[13px] font-medium text-slate-800 placeholder-slate-400 bg-slate-50 focus:bg-white rounded-lg border border-slate-200 focus:border-[#1976d2] focus:ring-1 focus:ring-blue-100 outline-none transition-all"
          />
        </div>

        <div>
          <textarea
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                onCancelAdd?.();
              }
            }}
            placeholder="Description or notes (optional)..."
            rows={2}
            className="w-full px-2.5 py-1.5 text-[12px] text-slate-700 placeholder-slate-400 bg-slate-50 focus:bg-white rounded-lg border border-slate-200 focus:border-[#1976d2] focus:ring-1 focus:ring-blue-100 outline-none transition-all resize-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onCancelAdd}
            disabled={submitting}
            className="px-2.5 py-1 text-[12px] font-medium text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!title.trim() || submitting}
            className={`px-3 py-1 rounded-md text-[12px] font-semibold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${config.btnBg}`}
          >
            {submitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Adding...
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" />
                Add Task
              </>
            )}
          </button>
        </div>
      </form>
    );
  }

  return (
    <div
      onClick={!disabled ? (onStartAdd || onClick) : undefined}
      className={`relative rounded-xl border border-dashed bg-white ${config.border} p-3.5 transition-all duration-150 ${
        disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer group"
      } flex items-start justify-between gap-3 shadow-2xs hover:shadow-xs`}
    >
      <div className="flex items-start gap-3 min-w-0 flex-1">
        <div
          className={`w-5.5 h-5.5 rounded-md border-2 border-dashed ${config.iconBg} flex items-center justify-center transition-colors flex-shrink-0 mt-0.5`}
        >
          <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-bold text-slate-800 group-hover:text-[#1976d2] transition-colors truncate">
            {config.title}
          </p>
          <p className="text-[11.5px] text-slate-400 mt-0.5 line-clamp-1">
            {config.subtitle}
          </p>
        </div>
      </div>
      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50 px-2 py-0.5 rounded border border-slate-200/90 shrink-0">
        SLOT {slotNumber}/{totalSlots}
      </span>
    </div>
  );
}
