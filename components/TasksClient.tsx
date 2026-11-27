"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckSquare,
  Clock,
  AlertCircle,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Calendar,
  Filter,
  Plus,
  Search,
  User,
  Users,
  ChevronDown,
  X,
  Eye,
  Edit2,
  Trash2,
  UserCheck,
  Send,
  Building2,
  Tag,
  ArrowRight,
  ExternalLink,
  Loader2,
  AlertTriangle,
  History,
  FileText,
  Phone,
  Mail,
  Video,
  Layers,
  Sparkles,
} from "lucide-react";
import {
  TASK_TYPES,
  TASK_STATUSES,
  TASK_PRIORITIES,
  RELATED_TYPES,
  STATUS_CONFIG,
  PRIORITY_CONFIG,
  TYPE_CONFIG,
  TASK_TABS,
  type TaskType,
  type TaskStatus,
  type TaskPriority,
  type RelatedType,
  type TaskTabId,
} from "../app/api/client/taskConstants";
import {
  TaskClientItem,
  TaskActivityItem,
  TaskSummaryMetrics,
  getTasks,
  getTaskSummary,
  getTaskById,
  createTask,
  updateTask,
  updateTaskStatus,
  reassignTask,
  reopenTask,
  deleteTask,
  getTaskHistory,
} from "../app/api/client/tasks";
import {
  getCurrentUser,
  isGlobalAdmin,
  AuthUser,
} from "../app/utils/auth";
import ZohoCreateTaskModal from "./ZohoCreateTaskModal";
import {
  getAllAdminsForAssignment,
  AdminAssignee,
  getLeadsClient,
  Lead,
} from "../app/api/client/leads";
import {
  getContactsClient,
  Contact,
} from "../app/api/client/contacts";
import {
  getDeals,
  Deal,
} from "../app/api/client/salesForecast";

export default function TasksClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Current Auth User
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => getCurrentUser());
  const isAdmin = isGlobalAdmin(currentUser);

  // Tab State
  const initialTab = (searchParams.get("tab") as TaskTabId) || "all";
  const [activeTab, setActiveTab] = useState<TaskTabId>(initialTab);

  // Data State
  const [tasks, setTasks] = useState<TaskClientItem[]>([]);
  const [totalRecords, setTotalRecords] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [summary, setSummary] = useState<TaskSummaryMetrics>({
    totalTasks: 0,
    pending: 0,
    inProgress: 0,
    completed: 0,
    rejected: 0,
    overdue: 0,
    today: 0,
    upcoming: 0,
  });

  // Filter State
  const [search, setSearch] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");
  const [selectedPriority, setSelectedPriority] = useState<string>("ALL");
  const [selectedTaskType, setSelectedTaskType] = useState<string>("ALL");
  const [selectedRelatedType, setSelectedRelatedType] = useState<string>("ALL");
  const [selectedAssignee, setSelectedAssignee] = useState<string>("ALL");

  // Admin Assignees List (for Main Admin task creation / reassignment)
  const [assignees, setAssignees] = useState<AdminAssignee[]>([]);

  // Searchable entity lists for Create Task modal
  const [leadsList, setLeadsList] = useState<Lead[]>([]);
  const [contactsList, setContactsList] = useState<Contact[]>([]);
  const [dealsList, setDealsList] = useState<Deal[]>([]);
  const [entitySearch, setEntitySearch] = useState<string>("");

  // Modals State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState<boolean>(false);
  const [selectedTask, setSelectedTask] = useState<TaskClientItem | null>(null);
  const [taskHistory, setTaskHistory] = useState<TaskActivityItem[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState<boolean>(false);

  // Specific Action Modals
  const [completeModalOpen, setCompleteModalOpen] = useState<boolean>(false);
  const [completionNotes, setCompletionNotes] = useState<string>("");
  const [rejectModalOpen, setRejectModalOpen] = useState<boolean>(false);
  const [rejectionReason, setRejectionReason] = useState<string>("");
  const [reassignModalOpen, setReassignModalOpen] = useState<boolean>(false);
  const [reassignTo, setReassignTo] = useState<string>("");
  const [reassignNote, setReassignNote] = useState<string>("");
  const [reopenModalOpen, setReopenModalOpen] = useState<boolean>(false);
  const [reopenNote, setReopenNote] = useState<string>("");

  // Create Task Form State
  const [createForm, setCreateForm] = useState({
    title: "",
    taskType: "Follow-up" as TaskType,
    description: "",
    relatedType: "General" as RelatedType,
    relatedId: "",
    assignedTo: "",
    dueDate: new Date().toISOString().split("T")[0],
    dueTime: "17:00",
    priority: "Medium" as TaskPriority,
  });
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Toast / Alert Feedback State
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const showToast = useCallback((message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4500);
  }, []);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  // Load assignees and entity lists on mount
  useEffect(() => {
    setCurrentUser(getCurrentUser());

    const loadAssignees = async () => {
      try {
        const list = await getAllAdminsForAssignment();
        setAssignees(list);
        if (list.length > 0 && !createForm.assignedTo) {
          // Default assignment to first available assignee
          setCreateForm((prev) => ({ ...prev, assignedTo: list[0].id }));
        }
      } catch (err) {
        console.error("Failed to load admin assignees:", err);
      }
    };

    loadAssignees();
  }, []);

  // Pre-load searchable leads, contacts, deals when Create Modal is opened
  useEffect(() => {
    if (isCreateModalOpen) {
      getLeadsClient({ page: 1, limit: 100 })
        .then((res) => setLeadsList(res.leads || []))
        .catch(() => {});

      getContactsClient({ page: 1, limit: 100 })
        .then((res) => setContactsList(res.contacts || []))
        .catch(() => {});

      getDeals({ limit: 100 })
        .then((res) => setDealsList(res.deals || []))
        .catch(() => {});
    }
  }, [isCreateModalOpen]);

  // Fetch summary counts
  const fetchSummary = useCallback(async () => {
    try {
      const assigneeFilter = !isAdmin && currentUser?.id ? currentUser.id : undefined;
      const data = await getTaskSummary(assigneeFilter);
      setSummary(data);
    } catch (err) {
      console.error("Failed to fetch task summary:", err);
    }
  }, [isAdmin, currentUser]);

  // Fetch tasks table records
  const fetchTasksData = useCallback(async () => {
    setIsLoading(true);
    try {
      const queryParams: any = {
        page,
        limit: 15,
        search: debouncedSearch || undefined,
        tab: activeTab !== "all" ? activeTab : undefined,
        priority: selectedPriority !== "ALL" ? selectedPriority : undefined,
        taskType: selectedTaskType !== "ALL" ? selectedTaskType : undefined,
        relatedType: selectedRelatedType !== "ALL" ? selectedRelatedType : undefined,
        assignedTo: isAdmin && selectedAssignee !== "ALL" ? selectedAssignee : undefined,
      };

      const res = await getTasks(queryParams);
      setTasks(res.tasks || []);
      setTotalRecords(res.totalRecords || 0);
      setTotalPages(res.totalPages || 1);
    } catch (err: any) {
      showToast(err?.message || "Failed to load tasks", "error");
    } finally {
      setIsLoading(false);
    }
  }, [
    page,
    debouncedSearch,
    activeTab,
    selectedPriority,
    selectedTaskType,
    selectedRelatedType,
    selectedAssignee,
    isAdmin,
    showToast,
  ]);

  useEffect(() => {
    fetchTasksData();
    fetchSummary();
  }, [fetchTasksData, fetchSummary]);

  // Open Task Details Modal
  const handleOpenDetails = async (task: TaskClientItem) => {
    setSelectedTask(task);
    setIsDetailsModalOpen(true);
    setIsLoadingHistory(true);
    try {
      const history = await getTaskHistory(task._id);
      setTaskHistory(history || []);
    } catch (err) {
      console.error("Failed to fetch task history:", err);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  // Auto-open task details modal when taskId query parameter is in URL
  useEffect(() => {
    const taskIdParam = searchParams.get("taskId");
    if (!taskIdParam) return;

    const openTaskFromUrl = async () => {
      try {
        const task = await getTaskById(taskIdParam);
        if (task) {
          handleOpenDetails(task);
        }
      } catch (err) {
        console.error("Failed to open task from taskId query param:", err);
      }
    };

    openTaskFromUrl();
  }, [searchParams]);

  // Quick Status Transition (In Progress, Complete modal, Reject modal)
  const handleStatusChange = async (task: TaskClientItem, newStatus: TaskStatus) => {
    if (newStatus === "Completed") {
      setSelectedTask(task);
      setCompletionNotes("");
      setCompleteModalOpen(true);
      return;
    }

    if (newStatus === "Rejected") {
      setSelectedTask(task);
      setRejectionReason("");
      setRejectModalOpen(true);
      return;
    }

    // Direct transition to In Progress or Pending
    try {
      await updateTaskStatus(task._id, { status: newStatus });
      showToast(`Task status updated to "${newStatus}"`, "success");
      fetchTasksData();
      fetchSummary();
      window.dispatchEvent(new CustomEvent("task-notification-refresh"));
      if (selectedTask?._id === task._id) {
        const updated = await getTaskById(task._id);
        setSelectedTask(updated);
        const history = await getTaskHistory(task._id);
        setTaskHistory(history);
      }
    } catch (err: any) {
      showToast(err?.message || "Failed to update status", "error");
    }
  };

  // Submit Completed Task with Notes
  const handleConfirmComplete = async () => {
    if (!selectedTask) return;
    if (!completionNotes.trim()) {
      showToast("Completion notes are mandatory when marking task as completed", "error");
      return;
    }

    setIsSubmitting(true);
    try {
      await updateTaskStatus(selectedTask._id, {
        status: "Completed",
        completionNotes: completionNotes.trim(),
      });
      showToast("Task completed successfully!", "success");
      setCompleteModalOpen(false);
      setCompletionNotes("");
      fetchTasksData();
      fetchSummary();
      window.dispatchEvent(new CustomEvent("task-notification-refresh"));
      if (isDetailsModalOpen) {
        const updated = await getTaskById(selectedTask._id);
        setSelectedTask(updated);
        const history = await getTaskHistory(selectedTask._id);
        setTaskHistory(history);
      }
    } catch (err: any) {
      showToast(err?.message || "Failed to complete task", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit Rejected Task with Reason
  const handleConfirmReject = async () => {
    if (!selectedTask) return;
    if (!rejectionReason.trim()) {
      showToast("Rejection reason is mandatory when rejecting task", "error");
      return;
    }

    setIsSubmitting(true);
    try {
      await updateTaskStatus(selectedTask._id, {
        status: "Rejected",
        rejectionReason: rejectionReason.trim(),
      });
      showToast("Task rejected. Management has been notified.", "success");
      setRejectModalOpen(false);
      setRejectionReason("");
      fetchTasksData();
      fetchSummary();
      window.dispatchEvent(new CustomEvent("task-notification-refresh"));
      if (isDetailsModalOpen) {
        const updated = await getTaskById(selectedTask._id);
        setSelectedTask(updated);
        const history = await getTaskHistory(selectedTask._id);
        setTaskHistory(history);
      }
    } catch (err: any) {
      showToast(err?.message || "Failed to reject task", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit Reassign Task (Main Admin only)
  const handleConfirmReassign = async () => {
    if (!selectedTask || !reassignTo) return;

    setIsSubmitting(true);
    try {
      await reassignTask(selectedTask._id, {
        assignedTo: reassignTo,
        notes: reassignNote.trim() || undefined,
      });
      showToast("Task reassigned successfully!", "success");
      setReassignModalOpen(false);
      setReassignNote("");
      fetchTasksData();
      fetchSummary();
      window.dispatchEvent(new CustomEvent("task-notification-refresh"));
      if (isDetailsModalOpen) {
        const updated = await getTaskById(selectedTask._id);
        setSelectedTask(updated);
        const history = await getTaskHistory(selectedTask._id);
        setTaskHistory(history);
      }
    } catch (err: any) {
      showToast(err?.message || "Failed to reassign task", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit Reopen Task (Main Admin only)
  const handleConfirmReopen = async () => {
    if (!selectedTask) return;

    setIsSubmitting(true);
    try {
      await reopenTask(selectedTask._id, {
        notes: reopenNote.trim() || undefined,
      });
      showToast("Task reopened successfully!", "success");
      setReopenModalOpen(false);
      setReopenNote("");
      fetchTasksData();
      fetchSummary();
      window.dispatchEvent(new CustomEvent("task-notification-refresh"));
      if (isDetailsModalOpen) {
        const updated = await getTaskById(selectedTask._id);
        setSelectedTask(updated);
        const history = await getTaskHistory(selectedTask._id);
        setTaskHistory(history);
      }
    } catch (err: any) {
      showToast(err?.message || "Failed to reopen task", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Task (Main Admin only)
  const handleDeleteTask = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this task? This action cannot be undone.")) {
      return;
    }

    try {
      await deleteTask(id);
      showToast("Task deleted successfully", "success");
      if (selectedTask?._id === id) {
        setIsDetailsModalOpen(false);
        setSelectedTask(null);
      }
      fetchTasksData();
      fetchSummary();
      window.dispatchEvent(new CustomEvent("task-notification-refresh"));
    } catch (err: any) {
      showToast(err?.message || "Failed to delete task", "error");
    }
  };

  // Submit Create Task
  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!createForm.title.trim()) {
      setFormError("Task title is required");
      return;
    }
    if (!createForm.description.trim()) {
      setFormError("Task description is required");
      return;
    }
    if (!createForm.assignedTo) {
      setFormError("Please select an assignee");
      return;
    }
    if (!createForm.dueDate) {
      setFormError("Please select a due date");
      return;
    }

    setIsSubmitting(true);
    try {
      await createTask({
        title: createForm.title.trim(),
        description: createForm.description.trim(),
        taskType: createForm.taskType,
        relatedType: createForm.relatedType,
        relatedId: createForm.relatedType !== "General" ? createForm.relatedId || null : null,
        assignedTo: createForm.assignedTo,
        dueDate: createForm.dueDate,
        dueTime: createForm.dueTime,
        priority: createForm.priority,
      });

      showToast("Task created successfully!", "success");
      setIsCreateModalOpen(false);
      setCreateForm({
        title: "",
        taskType: "Follow-up",
        description: "",
        relatedType: "General",
        relatedId: "",
        assignedTo: assignees[0]?.id || "",
        dueDate: new Date().toISOString().split("T")[0],
        dueTime: "17:00",
        priority: "Medium",
      });
      fetchTasksData();
      fetchSummary();
      window.dispatchEvent(new CustomEvent("task-notification-refresh"));
    } catch (err: any) {
      setFormError(err?.message || "Failed to create task");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filtered entity options for Create Task Modal
  const filteredEntities = useMemo(() => {
    const q = entitySearch.toLowerCase().trim();
    if (createForm.relatedType === "Lead") {
      return leadsList
        .filter((l) => !q || l.name?.toLowerCase().includes(q) || l.company?.toLowerCase().includes(q) || l.email?.toLowerCase().includes(q))
        .map((l) => ({ id: l.id, label: `${l.name} ${l.company ? `(${l.company})` : ""}` }));
    }
    if (createForm.relatedType === "Contact") {
      return contactsList
        .filter((c) => !q || c.name?.toLowerCase().includes(q) || c.company?.toLowerCase().includes(q) || c.email?.toLowerCase().includes(q))
        .map((c) => ({ id: c.id, label: `${c.name} ${c.company ? `(${c.company})` : ""}` }));
    }
    if (createForm.relatedType === "Deal") {
      return dealsList
        .filter((d) => !q || d.title?.toLowerCase().includes(q) || d.service?.toLowerCase().includes(q))
        .map((d) => ({ id: d.id, label: `${d.title} (${d.service} - AED ${d.dealValue.toLocaleString()})` }));
    }
    return [];
  }, [createForm.relatedType, entitySearch, leadsList, contactsList, dealsList]);

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto w-full space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-lg shadow-xl text-white text-xs font-medium flex items-center gap-2 animate-in slide-in-from-bottom-5 duration-200 ${
            toast.type === "success" ? "bg-emerald-600" : "bg-red-600"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <CheckSquare className="w-5 h-5 text-[#1976d2]" />
            <span>Tasks & Follow-ups</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {isAdmin
              ? "Oversee team tasks, assign follow-ups, and track execution across CRM records"
              : "Track your assigned follow-ups, customer touchpoints, and scheduled tasks"}
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={() => {
              setFormError(null);
              setIsCreateModalOpen(true);
            }}
            className="px-3.5 py-2 bg-[#1976d2] hover:bg-blue-700 text-white rounded-md text-xs font-medium flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Create Task</span>
          </button>
        )}
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
        {/* Total Tasks */}
        <div
          onClick={() => setActiveTab("all")}
          className={`p-3 sm:p-3.5 rounded-lg border bg-white shadow-2xs hover:shadow-xs transition-all cursor-pointer ${
            activeTab === "all" ? "border-blue-500 ring-1 ring-blue-500" : "border-slate-200"
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Total Tasks</span>
            <Layers className="w-3.5 h-3.5 text-slate-400" />
          </div>
          <p className="text-xl font-bold text-slate-900 mt-1">{summary.totalTasks}</p>
          <div className="text-[10px] text-slate-400 mt-0.5">All CRM assignments</div>
        </div>

        {/* Pending */}
        <div
          onClick={() => setActiveTab("all")}
          className="p-3 sm:p-3.5 rounded-lg border border-slate-200 bg-white shadow-2xs hover:shadow-xs transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Pending</span>
            <Clock className="w-3.5 h-3.5 text-amber-500" />
          </div>
          <p className="text-xl font-bold text-amber-700 mt-1">{summary.pending}</p>
          <div className="text-[10px] text-amber-600/80 mt-0.5">Not yet started</div>
        </div>

        {/* In Progress */}
        <div
          onClick={() => setActiveTab("all")}
          className="p-3 sm:p-3.5 rounded-lg border border-slate-200 bg-white shadow-2xs hover:shadow-xs transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>In Progress</span>
            <RotateCcw className="w-3.5 h-3.5 text-blue-500" />
          </div>
          <p className="text-xl font-bold text-blue-700 mt-1">{summary.inProgress}</p>
          <div className="text-[10px] text-blue-600/80 mt-0.5">Actively worked on</div>
        </div>

        {/* Overdue */}
        <div
          onClick={() => setActiveTab("overdue")}
          className={`p-3 sm:p-3.5 rounded-lg border bg-white shadow-2xs hover:shadow-xs transition-all cursor-pointer ${
            activeTab === "overdue" ? "border-rose-400 ring-1 ring-rose-400" : "border-slate-200"
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Overdue</span>
            <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
          </div>
          <p className="text-xl font-bold text-rose-600 mt-1">{summary.overdue}</p>
          <div className="text-[10px] text-slate-400 mt-0.5 font-normal">Requires action</div>
        </div>

        {/* Completed */}
        <div
          onClick={() => setActiveTab("completed")}
          className={`p-3 sm:p-3.5 rounded-lg border bg-white shadow-2xs hover:shadow-xs transition-all cursor-pointer ${
            activeTab === "completed" ? "border-emerald-500 ring-1 ring-emerald-500" : "border-slate-200"
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Completed</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
          </div>
          <p className="text-xl font-bold text-emerald-700 mt-1">{summary.completed}</p>
          <div className="text-[10px] text-emerald-600/80 mt-0.5">Finished with notes</div>
        </div>

        {/* Rejected */}
        <div
          onClick={() => setActiveTab("rejected")}
          className={`p-3 sm:p-3.5 rounded-lg border bg-white shadow-2xs hover:shadow-xs transition-all cursor-pointer ${
            activeTab === "rejected" ? "border-rose-400 ring-1 ring-rose-400" : "border-slate-200"
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Rejected</span>
            <XCircle className="w-3.5 h-3.5 text-rose-400" />
          </div>
          <p className="text-xl font-bold text-rose-600 mt-1">{summary.rejected}</p>
          <div className="text-[10px] text-slate-400 mt-0.5">With rejection reasons</div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="border-b border-slate-200 flex items-center justify-between overflow-x-auto gap-4">
        <div className="flex items-center space-x-1 sm:space-x-2">
          {TASK_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            let tabCount: number | undefined;
            if (tab.id === "all") tabCount = summary.totalTasks;
            if (tab.id === "today") tabCount = summary.today;
            if (tab.id === "upcoming") tabCount = summary.upcoming;
            if (tab.id === "overdue") tabCount = summary.overdue;
            if (tab.id === "completed") tabCount = summary.completed;
            if (tab.id === "rejected") tabCount = summary.rejected;

            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setPage(1);
                }}
                className={`px-3 py-2 text-xs font-medium border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  isActive
                    ? "border-[#1976d2] text-[#1976d2] font-semibold"
                    : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300"
                }`}
              >
                <span>{tab.label}</span>
                {tabCount !== undefined && tabCount > 0 && (
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                      tab.id === "overdue"
                        ? "bg-rose-100 text-rose-700"
                        : isActive
                        ? "bg-blue-100 text-blue-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {tabCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-2.5 sm:p-3.5 rounded-lg border border-slate-200 shadow-2xs flex flex-wrap items-center gap-2 sm:gap-2.5">
        {/* Search */}
        <div className="relative flex-1 min-w-[180px] sm:min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search tasks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-md border border-slate-200 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Priority Filter */}
        <select
          value={selectedPriority}
          onChange={(e) => {
            setSelectedPriority(e.target.value);
            setPage(1);
          }}
          className="text-xs px-2 sm:px-2.5 py-1.5 rounded-md border border-slate-200 bg-white text-slate-700 focus:outline-none focus:border-blue-500 cursor-pointer flex-1 sm:flex-initial min-w-[120px] sm:min-w-0"
        >
          <option value="ALL">All Priorities</option>
          <option value="High">High Priority</option>
          <option value="Medium">Medium Priority</option>
          <option value="Low">Low Priority</option>
        </select>

        {/* Task Type Filter */}
        <select
          value={selectedTaskType}
          onChange={(e) => {
            setSelectedTaskType(e.target.value);
            setPage(1);
          }}
          className="text-xs px-2 sm:px-2.5 py-1.5 rounded-md border border-slate-200 bg-white text-slate-700 focus:outline-none focus:border-blue-500 cursor-pointer flex-1 sm:flex-initial min-w-[120px] sm:min-w-0"
        >
          <option value="ALL">All Types</option>
          {TASK_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>

        {/* Related Type Filter */}
        <select
          value={selectedRelatedType}
          onChange={(e) => {
            setSelectedRelatedType(e.target.value);
            setPage(1);
          }}
          className="text-xs px-2 sm:px-2.5 py-1.5 rounded-md border border-slate-200 bg-white text-slate-700 focus:outline-none focus:border-blue-500 cursor-pointer flex-1 sm:flex-initial min-w-[120px] sm:min-w-0"
        >
          <option value="ALL">All Relations</option>
          <option value="Lead">Leads</option>
          <option value="Contact">Contacts</option>
          <option value="Deal">Deals</option>
          <option value="General">General Tasks</option>
        </select>

        {/* Sub-Admin Assignee Filter (Main Admin only) */}
        {isAdmin && assignees.length > 0 && (
          <select
            value={selectedAssignee}
            onChange={(e) => {
              setSelectedAssignee(e.target.value);
              setPage(1);
            }}
            className="text-xs px-2 sm:px-2.5 py-1.5 rounded-md border border-slate-200 bg-white text-slate-700 focus:outline-none focus:border-blue-500 cursor-pointer flex-1 sm:flex-initial max-w-[180px]"
          >
            <option value="ALL">All Team Members</option>
            {assignees.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name || a.email}
              </option>
            ))}
          </select>
        )}

        {/* Reset Filter Button */}
        {(search ||
          selectedPriority !== "ALL" ||
          selectedTaskType !== "ALL" ||
          selectedRelatedType !== "ALL" ||
          selectedAssignee !== "ALL") && (
          <button
            onClick={() => {
              setSearch("");
              setSelectedPriority("ALL");
              setSelectedTaskType("ALL");
              setSelectedRelatedType("ALL");
              setSelectedAssignee("ALL");
              setPage(1);
            }}
            className="text-xs text-slate-500 hover:text-slate-800 px-2 py-1.5 rounded hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Reset
          </button>
        )}
      </div>

      {/* Tasks Table */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-2xs overflow-hidden">
        {isLoading ? (
          <div className="py-24 flex flex-col items-center justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-[#1976d2] mb-2" />
            <p className="text-xs text-slate-500 font-medium">Loading tasks...</p>
          </div>
        ) : tasks.length === 0 ? (
          <div className="py-20 text-center px-4">
            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 mx-auto flex items-center justify-center mb-3">
              <CheckSquare className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-semibold text-slate-800">No tasks found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
              There are no tasks matching the selected filters or tab.
            </p>
            {isAdmin && (
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="mt-4 px-3.5 py-1.5 bg-[#1976d2] text-white rounded text-xs font-medium hover:bg-blue-700 transition-colors cursor-pointer"
              >
                Create New Task
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto min-w-0">
            <table className="w-full text-left border-collapse text-xs min-w-[800px]">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10.5px]">
                  <th className="py-3 px-3.5">Task Title</th>
                  <th className="py-3 px-3">Type</th>
                  <th className="py-3 px-3">Related To</th>
                  <th className="py-3 px-3">Assigned To</th>
                  <th className="py-3 px-3">Due Date & Time</th>
                  <th className="py-3 px-3">Priority</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tasks.map((task) => {
                  const statusStyle = STATUS_CONFIG[task.status] || STATUS_CONFIG.Pending;
                  const priorityStyle = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.Medium;
                  const typeStyle = TYPE_CONFIG[task.taskType] || TYPE_CONFIG.Other;

                  const formattedDate = task.dueAt
                    ? new Date(task.dueAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "Not set";

                  return (
                    <tr
                      key={task._id}
                      className="hover:bg-slate-50/70 transition-colors group cursor-pointer"
                      onClick={() => handleOpenDetails(task)}
                    >
                      {/* Title & Description Preview */}
                      <td className="py-3 px-3.5 max-w-[240px]">
                        <div className="font-medium text-slate-900 line-clamp-1 group-hover:text-[#1976d2] transition-colors">
                          {task.title}
                        </div>
                        {task.description && (
                          <div className="text-[11px] text-slate-400 line-clamp-1 mt-0.5 font-normal">
                            {task.description}
                          </div>
                        )}
                      </td>

                      {/* Task Type */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="text-[10.5px] font-normal px-2 py-0.5 rounded bg-slate-100/80 text-slate-600 border border-slate-200/50">
                          {typeStyle.label}
                        </span>
                      </td>

                      {/* Related Entity */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        {task.relatedType === "General" ? (
                          <span className="text-[11px] text-slate-400 font-normal">
                            General Task
                          </span>
                        ) : (
                          <div className="flex items-center gap-1.5 text-[11px]">
                            <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-slate-100 text-slate-500">
                              {task.relatedType}
                            </span>
                            <span className="font-normal text-slate-700 truncate max-w-[130px]">
                              {task.relatedRecord?.name || task.relatedRecord?.title || "Record"}
                            </span>
                          </div>
                        )}
                      </td>

                      {/* Assigned To */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <div className="w-5 h-5 rounded-full bg-slate-100 border border-slate-200 text-slate-600 flex items-center justify-center text-[9.5px] font-medium uppercase">
                            {task.assignedTo?.name ? task.assignedTo.name.slice(0, 2) : "U"}
                          </div>
                          <span className="text-[11.5px] text-slate-700 font-normal">
                            {task.assignedTo?.name || "Unassigned"}
                          </span>
                        </div>
                      </td>

                      {/* Due Date & Time */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          {task.isOverdue ? (
                            <span className="flex items-center gap-1 text-rose-600 font-medium text-[11px]">
                              <Clock className="w-3 h-3 shrink-0" />
                              {formattedDate}
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-600 flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-slate-400" />
                              {formattedDate}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Priority */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`text-[10px] font-medium px-2 py-0.5 rounded border ${priorityStyle.badge}`}
                        >
                          {priorityStyle.label}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`text-[10px] font-medium px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5 ${statusStyle.bg} ${statusStyle.text} border ${statusStyle.border}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
                          {statusStyle.label}
                        </span>
                      </td>

                      {/* Actions */}
                      <td
                        className="py-3 px-3.5 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenDetails(task)}
                            className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded transition-colors shadow-2xs cursor-pointer"
                          >
                            View
                          </button>

                          {["Pending", "In Progress"].includes(task.status) && (
                            <button
                              onClick={() => handleStatusChange(task, "Completed")}
                              title="Mark Complete"
                              className="p-1 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded transition-colors cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {isAdmin && (
                            <button
                              onClick={() => {
                                setSelectedTask(task);
                                setReassignTo(task.assignedTo?._id || assignees[0]?.id || "");
                                setReassignNote("");
                                setReassignModalOpen(true);
                              }}
                              title="Reassign Task"
                              className="p-1 text-slate-400 hover:text-[#1976d2] hover:bg-blue-50 rounded transition-colors cursor-pointer"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {isAdmin && (
                            <button
                              onClick={() => handleDeleteTask(task._id)}
                              title="Delete Task"
                              className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {totalRecords > 0 && (
          <div className="px-3 sm:px-4 py-3 border-t border-slate-200 bg-slate-50/50 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <div>
              Showing <span className="font-semibold text-slate-700">{tasks.length}</span> of{" "}
              <span className="font-semibold text-slate-700">{totalRecords}</span> tasks
            </div>
            <div className="flex items-center gap-1.5">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-2.5 py-1 rounded border border-slate-200 bg-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Previous
              </button>
              <span className="px-2 font-medium text-slate-600">
                Page {page} of {totalPages}
              </span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-2.5 py-1 rounded border border-slate-200 bg-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ============================================================== */}
      {/* ZOHO CRM CREATE TASK MODAL (With Reminder, Repeat & More)      */}
      {/* ============================================================== */}
      <ZohoCreateTaskModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onTaskCreated={(newTask) => {
          setTasks((prev) => [newTask, ...prev]);
          setTotalRecords((prev) => prev + 1);
          fetchTasksData();
          fetchSummary();
        }}
      />

      {/* ============================================================== */}
      {/* TASK DETAILS MODAL (Details & History Audit Trail)             */}
      {/* ============================================================== */}
      {isDetailsModalOpen && selectedTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-lg shadow-2xl border border-slate-300 w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col font-sans text-slate-800">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-white">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-md bg-blue-50 border border-blue-200 flex items-center justify-center text-[#1976d2] shrink-0">
                  <CheckSquare className="w-4.5 h-4.5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-[16px] font-semibold text-slate-900 tracking-tight">
                      {selectedTask.title}
                    </h3>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                        PRIORITY_CONFIG[selectedTask.priority]?.badge
                      }`}
                    >
                      {selectedTask.priority}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[12px] text-slate-500 mt-0.5 font-normal">
                    <span className="font-medium text-slate-600">{selectedTask.taskType}</span>
                    <span>•</span>
                    <span>Due: {new Date(selectedTask.dueAt).toLocaleString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setIsDetailsModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
                title="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content Body */}
            <div className="p-6 overflow-y-auto space-y-4.5 flex-1">
              {/* Overdue Banner if applicable */}
              {selectedTask.isOverdue && (
                <div className="px-3.5 py-2.5 bg-rose-50/50 border border-rose-200/60 rounded text-xs text-rose-700 flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 shrink-0 text-rose-500" />
                  <div>
                    <strong className="font-semibold">Task is overdue:</strong> The scheduled deadline has passed.
                  </div>
                </div>
              )}

              {/* Status and Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-slate-50/60 rounded border border-slate-200">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500 font-medium">Status:</span>
                  <span
                    className={`text-[10.5px] font-medium px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5 ${
                      STATUS_CONFIG[selectedTask.status]?.bg
                    } ${STATUS_CONFIG[selectedTask.status]?.text} border ${
                      STATUS_CONFIG[selectedTask.status]?.border
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${STATUS_CONFIG[selectedTask.status]?.dot}`} />
                    {selectedTask.status}
                  </span>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {selectedTask.status === "Pending" && (
                    <button
                      onClick={() => handleStatusChange(selectedTask, "In Progress")}
                      className="px-3 py-1.5 bg-[#1976d2] hover:bg-[#1565c0] text-white rounded text-xs font-medium transition-colors cursor-pointer shadow-2xs"
                    >
                      Start (In Progress)
                    </button>
                  )}

                  {["Pending", "In Progress"].includes(selectedTask.status) && (
                    <>
                      <button
                        onClick={() => handleStatusChange(selectedTask, "Completed")}
                        className="px-3 py-1.5 bg-[#1976d2] hover:bg-[#1565c0] text-white rounded text-xs font-medium transition-colors cursor-pointer shadow-2xs"
                      >
                        Complete Task
                      </button>
                      <button
                        onClick={() => handleStatusChange(selectedTask, "Rejected")}
                        className="px-3 py-1.5 bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-300 text-slate-700 hover:text-rose-700 rounded text-xs font-medium transition-colors cursor-pointer"
                      >
                        Reject Task
                      </button>
                    </>
                  )}

                  {isAdmin && selectedTask.status === "Rejected" && (
                    <button
                      onClick={() => {
                        setReopenNote("");
                        setReopenModalOpen(true);
                      }}
                      className="px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded text-xs font-medium transition-colors cursor-pointer"
                    >
                      Reopen Task
                    </button>
                  )}

                  {isAdmin && (
                    <button
                      onClick={() => {
                        setReassignTo(selectedTask.assignedTo?._id || assignees[0]?.id || "");
                        setReassignNote("");
                        setReassignModalOpen(true);
                      }}
                      className="px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded text-xs font-medium transition-colors cursor-pointer"
                    >
                      Reassign
                    </button>
                  )}
                </div>
              </div>

              {/* Description */}
              <div>
                <h4 className="text-[12px] font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
                  Description / Instructions
                </h4>
                <div className="p-3 bg-white rounded border border-slate-200 text-[13px] text-slate-700 whitespace-pre-wrap leading-relaxed">
                  {selectedTask.description || "No specific instructions provided."}
                </div>
              </div>

              {/* Completion Notes (if completed) */}
              {selectedTask.status === "Completed" && (
                <div className="p-3.5 bg-emerald-50/40 border border-emerald-200/50 rounded">
                  <h4 className="text-xs font-semibold text-emerald-800 flex items-center gap-1.5 mb-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Completion Notes
                  </h4>
                  <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                    {selectedTask.completionNotes || "No notes provided"}
                  </p>
                  {selectedTask.completedAt && (
                    <div className="text-[10.5px] text-slate-500 font-normal mt-1.5">
                      Completed at: {new Date(selectedTask.completedAt).toLocaleString()}
                    </div>
                  )}
                </div>
              )}

              {/* Rejection Reason (if rejected) */}
              {selectedTask.status === "Rejected" && (
                <div className="p-3.5 bg-rose-50/40 border border-rose-200/50 rounded">
                  <h4 className="text-xs font-semibold text-rose-800 flex items-center gap-1.5 mb-1">
                    <XCircle className="w-3.5 h-3.5 text-rose-600" />
                    Rejection Reason
                  </h4>
                  <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                    {selectedTask.rejectionReason || "No reason provided"}
                  </p>
                  {selectedTask.rejectedAt && (
                    <div className="text-[10.5px] text-slate-500 font-normal mt-1.5">
                      Rejected at: {new Date(selectedTask.rejectedAt).toLocaleString()}
                    </div>
                  )}
                </div>
              )}

              {/* Meta Info Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-50 rounded border border-slate-200 space-y-1.5">
                  <div className="text-[11.5px] text-slate-500 font-semibold uppercase tracking-wider">
                    Assignment Details
                  </div>
                  <div className="text-slate-800 font-semibold flex items-center gap-1.5">
                    <div className="w-5 h-5 rounded-full bg-blue-100 text-[#1976d2] text-[10px] font-bold flex items-center justify-center shrink-0">
                      {selectedTask.assignedTo?.name ? selectedTask.assignedTo.name.charAt(0) : "U"}
                    </div>
                    <span>{selectedTask.assignedTo?.name || "Unassigned"}</span>
                    <span className="text-[10.5px] text-slate-500 font-normal">
                      ({selectedTask.assignedTo?.role || "sub_admin"})
                    </span>
                  </div>
                  {selectedTask.assignedBy && (
                    <div className="text-[11px] text-slate-500">
                      Assigned by: <strong className="text-slate-700">{selectedTask.assignedBy.name}</strong>
                    </div>
                  )}
                </div>

                <div className="p-3 bg-slate-50 rounded border border-slate-200 space-y-1.5">
                  <div className="text-[11.5px] text-slate-500 font-semibold uppercase tracking-wider">
                    Linked Record
                  </div>
                  {selectedTask.relatedType === "General" ? (
                    <div className="text-slate-600 font-medium">General Task (Not linked)</div>
                  ) : (
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="px-1.5 py-0.5 bg-blue-50 text-[#1976d2] border border-blue-200 rounded text-[10px] font-semibold mr-1.5">
                          {selectedTask.relatedType}
                        </span>
                        <strong className="text-slate-800">
                          {selectedTask.relatedRecord?.name || selectedTask.relatedRecord?.title || "Record"}
                        </strong>
                      </div>
                      {selectedTask.relatedId && selectedTask.relatedType === "Lead" && (
                        <button
                          onClick={() => {
                            setIsDetailsModalOpen(false);
                            router.push(`/leads/${selectedTask.relatedId}`);
                          }}
                          className="text-[11px] text-[#1976d2] hover:text-[#1565c0] font-semibold flex items-center gap-0.5 cursor-pointer"
                        >
                          <span>Open Lead</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Activity Audit Trail */}
              <div>
                <h4 className="text-[12px] font-semibold text-slate-600 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-slate-400" />
                  Activity History & Audit Trail
                </h4>

                {isLoadingHistory ? (
                  <div className="py-6 flex items-center justify-center text-xs text-slate-400 gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-[#1976d2]" />
                    <span>Loading activity log...</span>
                  </div>
                ) : taskHistory.length === 0 ? (
                  <div className="text-xs text-slate-400 py-3 text-center bg-slate-50 rounded border border-slate-200">
                    No history events recorded yet.
                  </div>
                ) : (
                  <div className="relative pl-6 space-y-3.5 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                    {taskHistory.map((item) => {
                      const isComplete = item.action.includes("COMPLETED");
                      const isReject = item.action.includes("REJECTED");
                      const isCreate = item.action.includes("CREATED");
                      const nodeColor = isComplete
                        ? "bg-emerald-600"
                        : isReject
                        ? "bg-rose-500"
                        : isCreate
                        ? "bg-blue-600"
                        : "bg-slate-400";

                      return (
                        <div key={item._id} className="relative text-xs">
                          <div
                            className={`absolute -left-[18px] top-1.5 w-2 h-2 rounded-full ${nodeColor} ring-2 ring-white`}
                          />
                          <div className="font-semibold text-slate-800 flex items-center gap-2">
                            <span>{item.action.replace("_", " ")}</span>
                            <span className="text-[10.5px] font-normal text-slate-400">
                              by {item.performedBy?.name || "System"}
                            </span>
                          </div>
                          {item.notes && (
                            <div className="text-[11.5px] text-slate-600 mt-0.5 leading-relaxed">
                              {item.notes}
                            </div>
                          )}
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {new Date(item.createdAt).toLocaleString()}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-3 border-t border-slate-200 bg-white flex items-center justify-between">
              {isAdmin && (
                <button
                  onClick={() => handleDeleteTask(selectedTask._id)}
                  className="text-xs text-rose-600 hover:text-rose-800 font-medium cursor-pointer hover:underline flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Task</span>
                </button>
              )}
              <button
                onClick={() => setIsDetailsModalOpen(false)}
                className="ml-auto px-4 py-1.5 border border-slate-300 hover:bg-slate-50 text-slate-700 text-[13px] font-medium rounded transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* COMPLETE TASK MODAL (Mandatory Notes)                           */}
      {/* ============================================================== */}
      {completeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-lg shadow-2xl border border-slate-300 w-full max-w-md overflow-hidden flex flex-col font-sans text-slate-800">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-white">
              <h3 className="text-[17px] font-semibold text-slate-900 tracking-tight flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span>Mark Task as Completed</span>
              </h3>
              <button
                type="button"
                onClick={() => setCompleteModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
                title="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <p className="text-slate-600 leading-relaxed">
                Please enter completion notes describing the outcome, customer response, or follow-up actions taken.
              </p>

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  Completion Notes <span className="text-red-500">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="e.g., Spoke with client, sent revised pricing, agreed to sign on Monday."
                  value={completionNotes}
                  onChange={(e) => setCompletionNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#1976d2] focus:ring-1 focus:ring-[#1976d2]"
                />
              </div>
            </div>

            <div className="px-6 py-3.5 bg-slate-50/70 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setCompleteModalOpen(false)}
                className="px-4 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-medium rounded text-[13px] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting || !completionNotes.trim()}
                onClick={handleConfirmComplete}
                className="px-5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded text-[13px] shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Confirm Completion</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* REJECT TASK MODAL (Mandatory Reason)                           */}
      {/* ============================================================== */}
      {rejectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-lg shadow-2xl border border-slate-300 w-full max-w-md overflow-hidden flex flex-col font-sans text-slate-800">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-white">
              <h3 className="text-[17px] font-semibold text-slate-900 tracking-tight flex items-center gap-2">
                <XCircle className="w-5 h-5 text-rose-600" />
                <span>Reject Assigned Task</span>
              </h3>
              <button
                type="button"
                onClick={() => setRejectModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
                title="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <p className="text-slate-600 leading-relaxed">
                Please provide the reason why this task cannot be performed. Main Admin will be notified immediately.
              </p>

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  Rejection Reason <span className="text-red-500">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="e.g., Client requested cancellation due to scheduling conflict or out of territory."
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
                />
              </div>
            </div>

            <div className="px-6 py-3.5 bg-slate-50/70 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setRejectModalOpen(false)}
                className="px-4 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-medium rounded text-[13px] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting || !rejectionReason.trim()}
                onClick={handleConfirmReject}
                className="px-5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-medium rounded text-[13px] shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Confirm Rejection</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* REASSIGN TASK MODAL (Main Admin only)                          */}
      {/* ============================================================== */}
      {reassignModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-lg shadow-2xl border border-slate-300 w-full max-w-md overflow-hidden flex flex-col font-sans text-slate-800">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-white">
              <h3 className="text-[17px] font-semibold text-slate-900 tracking-tight flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-[#1976d2]" />
                <span>Reassign Task</span>
              </h3>
              <button
                type="button"
                onClick={() => setReassignModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
                title="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  Reassign To <span className="text-red-500">*</span>
                </label>
                <select
                  value={reassignTo}
                  onChange={(e) => setReassignTo(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#1976d2] focus:ring-1 focus:ring-[#1976d2] cursor-pointer"
                >
                  {assignees.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name || a.email} ({a.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  Reassignment Note / Instructions (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Instructions for the new assignee..."
                  value={reassignNote}
                  onChange={(e) => setReassignNote(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#1976d2] focus:ring-1 focus:ring-[#1976d2]"
                />
              </div>
            </div>

            <div className="px-6 py-3.5 bg-slate-50/70 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setReassignModalOpen(false)}
                className="px-4 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-medium rounded text-[13px] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting || !reassignTo}
                onClick={handleConfirmReassign}
                className="px-5 py-1.5 bg-[#1976d2] hover:bg-[#1565c0] text-white font-medium rounded text-[13px] shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Confirm Reassignment</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* REOPEN TASK MODAL (Main Admin only)                            */}
      {/* ============================================================== */}
      {reopenModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-lg shadow-2xl border border-slate-300 w-full max-w-md overflow-hidden flex flex-col font-sans text-slate-800">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-white">
              <h3 className="text-[17px] font-semibold text-slate-900 tracking-tight flex items-center gap-2">
                <RotateCcw className="w-5 h-5 text-amber-600" />
                <span>Reopen Rejected / Completed Task</span>
              </h3>
              <button
                type="button"
                onClick={() => setReopenModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
                title="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <p className="text-slate-600 leading-relaxed">
                This will reset the task to <strong>Pending</strong> and clear the previous rejection/terminal state, allowing the assignee to work on it again.
              </p>

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  Reopening Instructions (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g., Client confirmed they will be available this afternoon; please proceed with call."
                  value={reopenNote}
                  onChange={(e) => setReopenNote(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                />
              </div>
            </div>

            <div className="px-6 py-3.5 bg-slate-50/70 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setReopenModalOpen(false)}
                className="px-4 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-medium rounded text-[13px] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleConfirmReopen}
                className="px-5 py-1.5 bg-[#1976d2] hover:bg-[#1565c0] text-white font-medium rounded text-[13px] shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Reopen Task</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

