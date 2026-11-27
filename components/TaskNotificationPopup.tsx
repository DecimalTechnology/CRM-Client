"use client";

import React, { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  Bell,
  X,
  Calendar,
  AlertCircle,
  ArrowRight,
  Clock,
  CheckCircle2,
  User,
} from "lucide-react";
import {
  getUnseenNotifications,
  dismissTaskNotifications,
  TaskNotificationItem,
} from "../app/api/client/tasks";
import {
  PRIORITY_CONFIG,
  TYPE_CONFIG,
} from "../app/api/client/taskConstants";
import { getCurrentUser } from "../app/utils/auth";

export default function TaskNotificationPopup() {
  const router = useRouter();
  const pathname = usePathname();
  const [notifications, setNotifications] = useState<TaskNotificationItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isDismissing, setIsDismissing] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const fetchNotifications = async () => {
      const user = getCurrentUser();
      if (!user) return;

      try {
        const notifs = await getUnseenNotifications();
        if (isMounted && notifs && notifs.length > 0) {
          setNotifications(notifs);
          setIsOpen(true);
        }
      } catch (err) {
        // Silently catch to avoid disrupting user experience
        console.error("Failed to check task notifications:", err);
      }
    };

    fetchNotifications();

    // Listen for custom trigger to re-check if needed
    const handleRecheck = () => fetchNotifications();
    window.addEventListener("task-notification-refresh", handleRecheck);

    return () => {
      isMounted = false;
      window.removeEventListener("task-notification-refresh", handleRecheck);
    };
  }, [pathname]);

  if (!isOpen || notifications.length === 0) {
    return null;
  }

  const notifIds = notifications.map((n) => n._id);

  const handleDismiss = async () => {
    setIsDismissing(true);
    try {
      await dismissTaskNotifications(notifIds);
      setIsOpen(false);
      setNotifications([]);
    } catch (err) {
      console.error("Error dismissing task notifications:", err);
      setIsOpen(false);
    } finally {
      setIsDismissing(false);
    }
  };

  const handleViewTasks = async () => {
    setIsDismissing(true);
    try {
      await dismissTaskNotifications(notifIds);
      setIsOpen(false);
      setNotifications([]);
      router.push("/tasks");
    } catch (err) {
      console.error("Error navigating from notification popup:", err);
      setIsOpen(false);
      router.push("/tasks");
    } finally {
      setIsDismissing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-lg shadow-2xl border border-slate-300 w-full max-w-lg overflow-hidden flex flex-col max-h-[85vh] font-sans text-slate-800 animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-white">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-blue-50 border border-blue-200 flex items-center justify-center text-[#1976d2] shrink-0">
              <Bell className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="text-[17px] font-semibold text-slate-900 tracking-tight flex items-center gap-2">
                New Tasks Assigned
                <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-blue-100 text-[#1976d2] border border-blue-200">
                  {notifications.length}
                </span>
              </h3>
              <p className="text-[12px] text-slate-500 font-normal">
                You have new assignments requiring your action
              </p>
            </div>
          </div>
          <button
            onClick={handleDismiss}
            disabled={isDismissing}
            className="text-slate-400 hover:text-slate-700 p-1 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
            title="Dismiss popup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Task List */}
        <div className="p-4 space-y-3 overflow-y-auto flex-1 bg-slate-50/50">
          {notifications.map((notif) => {
            const task = notif.taskId;
            if (!task) return null;

            const priorityStyle =
              PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.Medium;
            const typeStyle = TYPE_CONFIG[task.taskType] || TYPE_CONFIG.Other;
            const formattedDueDate = task.dueAt
              ? new Date(task.dueAt).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "No due date";

            return (
              <div
                key={notif._id}
                className="p-3.5 bg-white rounded-lg border border-slate-200 hover:border-blue-300 shadow-2xs transition-all flex flex-col gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${typeStyle.bg} ${typeStyle.text}`}
                    >
                      {typeStyle.label}
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${priorityStyle.badge}`}
                    >
                      {priorityStyle.label} Priority
                    </span>
                    {task.isOverdue && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-100 text-red-700">
                        Overdue
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400 flex items-center gap-1 shrink-0">
                    <Clock className="w-3 h-3" />
                    <span>{formattedDueDate}</span>
                  </div>
                </div>

                <div>
                  <h4 className="text-[13px] font-semibold text-slate-800 leading-tight">
                    {task.title}
                  </h4>
                  {task.description && (
                    <p className="text-[11.5px] text-slate-600 line-clamp-2 mt-1">
                      {task.description}
                    </p>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                  <span className="flex items-center gap-1.5">
                    <User className="w-3 h-3 text-slate-400" />
                    Assigned by:{" "}
                    <strong className="text-slate-700 font-medium">
                      {task.assignedBy?.name || "Management"}
                    </strong>
                  </span>
                  {task.relatedType && task.relatedType !== "General" && (
                    <span className="px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px]">
                      {task.relatedType}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50/70 border-t border-slate-200 flex items-center justify-between gap-3">
          <button
            onClick={handleDismiss}
            disabled={isDismissing}
            className="px-4 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-medium rounded text-[13px] transition-colors cursor-pointer"
          >
            Acknowledge & Close
          </button>
          <button
            onClick={handleViewTasks}
            disabled={isDismissing}
            className="px-5 py-1.5 bg-[#1976d2] hover:bg-[#1565c0] text-white font-medium rounded text-[13px] shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <span>View All Tasks</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

