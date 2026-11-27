"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  CheckSquare,
  Plus,
  Clock,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  RotateCcw,
  User,
  Loader2,
  X,
  ExternalLink,
} from "lucide-react";
import {
  TaskClientItem,
  getRelatedTasks,
  createTask,
  updateTaskStatus,
} from "../app/api/client/tasks";
import {
  TASK_TYPES,
  STATUS_CONFIG,
  PRIORITY_CONFIG,
  TYPE_CONFIG,
  type TaskType,
  type TaskStatus,
  type TaskPriority,
  type RelatedType,
} from "../app/api/client/taskConstants";
import {
  getAllAdminsForAssignment,
  AdminAssignee,
} from "../app/api/client/leads";
import { getCurrentUser, isGlobalAdmin } from "../app/utils/auth";
import Link from "next/link";
import ZohoCreateTaskModal from "./ZohoCreateTaskModal";

interface RelatedTasksSectionProps {
  relatedType: "Lead" | "Contact" | "Deal";
  relatedId: string;
  recordTitle?: string;
}

export default function RelatedTasksSection({
  relatedType,
  relatedId,
  recordTitle,
}: RelatedTasksSectionProps) {
  const [tasks, setTasks] = useState<TaskClientItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);
  const [assignees, setAssignees] = useState<AdminAssignee[]>([]);
  const [currentUser] = useState(() => getCurrentUser());
  const isAdmin = isGlobalAdmin(currentUser);

  // Form State
  const [form, setForm] = useState({
    title: "",
    taskType: "Follow-up" as TaskType,
    description: "",
    assignedTo: "",
    dueDate: new Date().toISOString().split("T")[0],
    dueTime: "17:00",
    priority: "Medium" as TaskPriority,
  });
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Quick Action Modal states
  const [completeTaskId, setCompleteTaskId] = useState<string | null>(null);
  const [completionNotes, setCompletionNotes] = useState("");
  const [rejectTaskId, setRejectTaskId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  const loadTasks = useCallback(async () => {
    if (!relatedId) return;
    setIsLoading(true);
    try {
      const data = await getRelatedTasks(relatedType, relatedId);
      setTasks(data || []);
    } catch (err) {
      console.error("Failed to load related tasks:", err);
    } finally {
      setIsLoading(false);
    }
  }, [relatedType, relatedId]);

  useEffect(() => {
    loadTasks();
    getAllAdminsForAssignment().then((list) => {
      setAssignees(list || []);
      if (list && list.length > 0 && !form.assignedTo) {
        setForm((prev) => ({ ...prev, assignedTo: list[0].id }));
      }
    });
  }, [loadTasks]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!form.title.trim()) {
      setError("Task title is required");
      return;
    }
    if (!form.description.trim()) {
      setError("Description is required");
      return;
    }
    if (!form.assignedTo) {
      setError("Please select an assignee");
      return;
    }

    setIsSubmitting(true);
    try {
      await createTask({
        title: form.title.trim(),
        description: form.description.trim(),
        taskType: form.taskType,
        relatedType: relatedType as RelatedType,
        relatedId,
        assignedTo: form.assignedTo,
        dueDate: form.dueDate,
        dueTime: form.dueTime,
        priority: form.priority,
      });

      setIsCreateOpen(false);
      setForm({
        title: "",
        taskType: "Follow-up",
        description: "",
        assignedTo: assignees[0]?.id || "",
        dueDate: new Date().toISOString().split("T")[0],
        dueTime: "17:00",
        priority: "Medium",
      });
      loadTasks();
      window.dispatchEvent(new CustomEvent("task-notification-refresh"));
    } catch (err: any) {
      setError(err?.message || "Failed to create task");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleComplete = async () => {
    if (!completeTaskId || !completionNotes.trim()) return;
    setIsSubmitting(true);
    try {
      await updateTaskStatus(completeTaskId, {
        status: "Completed",
        completionNotes: completionNotes.trim(),
      });
      setCompleteTaskId(null);
      setCompletionNotes("");
      loadTasks();
      window.dispatchEvent(new CustomEvent("task-notification-refresh"));
    } catch (err: any) {
      alert(err?.message || "Failed to complete task");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (!rejectTaskId || !rejectionReason.trim()) return;
    setIsSubmitting(true);
    try {
      await updateTaskStatus(rejectTaskId, {
        status: "Rejected",
        rejectionReason: rejectionReason.trim(),
      });
      setRejectTaskId(null);
      setRejectionReason("");
      loadTasks();
      window.dispatchEvent(new CustomEvent("task-notification-refresh"));
    } catch (err: any) {
      alert(err?.message || "Failed to reject task");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mt-8 pt-6 border-t border-slate-200">
      {/* Section Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <CheckSquare className="w-5 h-5 text-[#1976d2]" />
          <h2 className="text-[16px] font-semibold text-slate-900">
            Related Tasks & Follow-ups ({tasks.length})
          </h2>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setError(null);
              setIsCreateOpen(true);
            }}
            className="px-3 py-1.5 rounded bg-[#1976d2] hover:bg-[#1565c0] text-white text-[12.5px] font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Task</span>
          </button>
        )}
      </div>

      {/* Task List / Empty State */}
      {isLoading ? (
        <div className="py-8 text-center text-slate-400">
          <Loader2 className="w-5 h-5 animate-spin mx-auto text-[#1976d2] mb-1" />
          <span className="text-xs">Loading related tasks...</span>
        </div>
      ) : tasks.length === 0 ? (
        <div className="p-6 rounded-lg border border-dashed border-slate-300 text-center text-slate-500 bg-slate-50/50">
          <p className="text-[13px] font-medium text-slate-700">
            No tasks or follow-ups linked to this {relatedType.toLowerCase()} yet
          </p>
          <p className="text-[11.5px] text-slate-400 mt-1">
            {isAdmin
              ? `Click "Add Task" above to assign a follow-up, call, or demo for this ${relatedType.toLowerCase()}.`
              : "Tasks assigned to you will appear here."}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-left text-[12px] border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold text-[10.5px] uppercase tracking-wider">
                <th className="py-2.5 px-3">Title & Instructions</th>
                <th className="py-2.5 px-3">Type</th>
                <th className="py-2.5 px-3">Assigned To</th>
                <th className="py-2.5 px-3">Due Date & Time</th>
                <th className="py-2.5 px-3">Priority</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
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
                  : "-";

                return (
                  <tr key={task._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-3 max-w-[200px]">
                      <Link
                        href={`/tasks?tab=all&taskId=${task._id}`}
                        className="font-semibold text-slate-800 hover:text-[#1976d2] transition-colors line-clamp-1 block cursor-pointer"
                        title="View task details"
                      >
                        {task.title}
                      </Link>
                      {task.description && (
                        <div className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                          {task.description}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${typeStyle.bg} ${typeStyle.text}`}
                      >
                        {typeStyle.label}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-slate-700">
                      <div className="flex items-center gap-1.5">
                        <User className="w-3 h-3 text-slate-400" />
                        <span>{task.assignedTo?.name || "Unassigned"}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {task.isOverdue ? (
                        <span className="flex items-center gap-1 text-rose-600 font-semibold text-[11px]">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          {formattedDate}
                        </span>
                      ) : (
                        <span className="text-slate-600 text-[11px]">{formattedDate}</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.2 rounded-full border ${priorityStyle.badge}`}
                      >
                        {priorityStyle.label}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full inline-flex items-center gap-1.5 ${statusStyle.bg} ${statusStyle.text} border ${statusStyle.border}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
                        {statusStyle.label}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/tasks?tab=all&taskId=${task._id}`}
                          className="px-2.5 py-1 text-slate-700 hover:text-[#1976d2] bg-white hover:bg-slate-50 rounded text-[11px] font-medium transition-colors flex items-center gap-1 border border-slate-200 shadow-2xs"
                          title="Open Task Details"
                        >
                          <span>View</span>
                          <ExternalLink className="w-3 h-3 text-slate-400" />
                        </Link>
                        {["Pending", "In Progress"].includes(task.status) && (
                          <button
                            type="button"
                            onClick={() => {
                              setCompleteTaskId(task._id);
                              setCompletionNotes("");
                            }}
                            className="p-1 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded transition-colors cursor-pointer"
                            title="Complete task"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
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

      {/* ZOHO CRM CREATE TASK MODAL */}
      <ZohoCreateTaskModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        prefillRelatedType={relatedType}
        prefillRelatedId={relatedId}
        prefillContactName={recordTitle}
        onTaskCreated={() => loadTasks()}
      />

      {/* COMPLETE MODAL */}
      {completeTaskId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-lg shadow-2xl border border-slate-300 w-full max-w-md overflow-hidden flex flex-col font-sans text-slate-800">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-white">
              <h3 className="text-[17px] font-semibold text-slate-900 tracking-tight flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span>Complete Task</span>
              </h3>
              <button
                type="button"
                onClick={() => setCompleteTaskId(null)}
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
                  placeholder="e.g., Client confirmed proposal and accepted dates."
                  value={completionNotes}
                  onChange={(e) => setCompletionNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="px-6 py-3.5 bg-slate-50/70 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setCompleteTaskId(null)}
                className="px-4 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-medium rounded text-[13px] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting || !completionNotes.trim()}
                onClick={handleComplete}
                className="px-5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded text-[13px] shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                Confirm Completion
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REJECT MODAL */}
      {rejectTaskId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-lg shadow-2xl border border-slate-300 w-full max-w-md overflow-hidden flex flex-col font-sans text-slate-800">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-white">
              <h3 className="text-[17px] font-semibold text-slate-900 tracking-tight flex items-center gap-2">
                <XCircle className="w-5 h-5 text-rose-600" />
                <span>Reject Task</span>
              </h3>
              <button
                type="button"
                onClick={() => setRejectTaskId(null)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
                title="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <p className="text-slate-600 leading-relaxed">
                Please provide the reason why this task cannot be performed.
              </p>
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  Rejection Reason <span className="text-red-500">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="e.g., Lead was unreachable after 3 attempts or requested cancellation."
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
                />
              </div>
            </div>

            <div className="px-6 py-3.5 bg-slate-50/70 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setRejectTaskId(null)}
                className="px-4 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-medium rounded text-[13px] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting || !rejectionReason.trim()}
                onClick={handleReject}
                className="px-5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-medium rounded text-[13px] shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

