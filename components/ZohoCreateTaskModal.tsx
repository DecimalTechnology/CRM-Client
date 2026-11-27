"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  User,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Search,
  Calendar,
  Clock,
  Loader2,
  FileText,
  Bell,
  Mail,
  Repeat,
  Check,
  AlertCircle,
  HelpCircle,
} from "lucide-react";
import {
  createTask,
  CreateTaskPayload,
  TaskClientItem,
} from "../app/api/client/tasks";
import {
  getAllAdminsForAssignment,
  AdminAssignee,
} from "../app/api/client/leads";
import { getCurrentUser } from "../app/utils/auth";
import ZohoRelatedEntitySearch from "./ZohoRelatedEntitySearch";

interface ZohoCreateTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTaskCreated?: (task: TaskClientItem) => void;
  prefillContactName?: string;
  prefillRelatedType?: "Lead" | "Contact" | "Deal" | "General";
  prefillRelatedId?: string;
}

const PRIORITY_OPTIONS = ["High", "Highest", "Normal", "Low"];
const REPEAT_FREQUENCIES = ["Daily", "Weekly", "Monthly", "Yearly"];
const DAYS_OF_WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const STATUS_OPTIONS = [
  "Not Started",
  "In Progress",
  "Completed",
  "Deferred",
  "Waiting on someone else",
];
const RELATED_OPTIONS = ["Account", "Deal", "Lead", "Contact", "General"];

export default function ZohoCreateTaskModal({
  isOpen,
  onClose,
  onTaskCreated,
  prefillContactName = "",
  prefillRelatedType = "General",
  prefillRelatedId = "",
}: ZohoCreateTaskModalProps) {
  // Navigation view: "main" (Image 1) or "more_fields" (Image 2)
  const [currentView, setCurrentView] = useState<"main" | "more_fields">("main");

  // Admins / Owners
  const [admins, setAdmins] = useState<AdminAssignee[]>([]);
  const [loadingAdmins, setLoadingAdmins] = useState(false);

  // Form State matching Zoho CRM fields
  const [subject, setSubject] = useState("");
  const [dueDate, setDueDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  });
  const [dueTime, setDueTime] = useState("17:00");
  const [priority, setPriority] = useState("High");
  const [ownerId, setOwnerId] = useState("");

  // Reminder State
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderType, setReminderType] = useState<"popup" | "email" | "both">("both");
  const [reminderDate, setReminderDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  });
  const [reminderTime, setReminderTime] = useState("09:00");

  // Repeat State
  const [repeatEnabled, setRepeatEnabled] = useState(false);
  const [repeatFrequency, setRepeatFrequency] = useState("Weekly");
  const [repeatInterval, setRepeatInterval] = useState(1);
  const [repeatDays, setRepeatDays] = useState<string[]>(["Mon"]);
  const [repeatEnds, setRepeatEnds] = useState<"Never" | "After" | "On">("Never");
  const [repeatCount, setRepeatCount] = useState<number>(5);
  const [repeatUntil, setRepeatUntil] = useState("");

  // More Fields State (Image 2)
  const [contactType, setContactType] = useState<"Lead" | "Contact">(
    prefillRelatedType === "Contact" ? "Contact" : "Lead"
  );
  const [contactName, setContactName] = useState(prefillContactName);
  const [selectedRelatedId, setSelectedRelatedId] = useState(prefillRelatedId || "");
  const [relatedTo, setRelatedTo] = useState<string>(prefillRelatedType);
  const [status, setStatus] = useState("Not Started");
  const [description, setDescription] = useState("");

  // UI state
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset or load initial data when modal opens
  useEffect(() => {
    if (isOpen) {
      setError(null);
      setCurrentView("main");
      setSubject("");
      setContactName(prefillContactName || "");
      setSelectedRelatedId(prefillRelatedId || "");
      setRelatedTo(prefillRelatedType || "General");
      setDescription("");

      setLoadingAdmins(true);
      getAllAdminsForAssignment()
        .then((list) => {
          setAdmins(list || []);
          const currentUser = getCurrentUser();
          const defaultAdmin = list.find((a) => a.id === currentUser?.id) || list[0];
          if (defaultAdmin) {
            setOwnerId(defaultAdmin.id);
          }
        })
        .finally(() => setLoadingAdmins(false));
    }
  }, [isOpen, prefillContactName, prefillRelatedType]);

  if (!isOpen) return null;

  const toggleRepeatDay = (day: string) => {
    setRepeatDays((prev) =>
      prev.includes(day)
        ? prev.length > 1
          ? prev.filter((d) => d !== day)
          : prev
        : [...prev, day]
    );
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!subject.trim()) {
      setError("Subject is required");
      setCurrentView("main");
      return;
    }

    if (!ownerId) {
      setError("Task Owner is required");
      setCurrentView("main");
      return;
    }

    if (!dueDate) {
      setError("Due Date is required");
      setCurrentView("main");
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      const dueDateTime = dueTime ? `${dueDate}T${dueTime}:00` : `${dueDate}T09:00:00`;

      // Map priority to system priorities: High, Medium, Low
      const systemPriority =
        priority === "Highest" || priority === "High"
          ? "High"
          : priority === "Normal"
          ? "Medium"
          : "Low";

      const payload: CreateTaskPayload = {
        title: subject.trim(),
        subject: subject.trim(),
        description: description.trim() || subject.trim(),
        taskType: "Follow-up",
        relatedType:
          relatedTo === "Lead"
            ? "Lead"
            : relatedTo === "Contact"
            ? "Contact"
            : relatedTo === "Deal"
            ? "Deal"
            : "General",
        relatedId: selectedRelatedId || prefillRelatedId || undefined,
        assignedTo: ownerId,
        owner: ownerId,
        dueDate,
        dueTime,
        dueAt: dueDateTime,
        priority: systemPriority,
        status: status === "Not Started" ? "Pending" : status,

        // Zoho Reminder Fields
        reminder: reminderEnabled,
        reminderEnabled,
        reminderType: reminderEnabled ? reminderType : "both",
        reminderAt: reminderEnabled ? `${reminderDate}T${reminderTime}:00` : undefined,
        reminderTime: reminderEnabled ? reminderTime : undefined,

        // Zoho Repeat Fields
        repeat: repeatEnabled,
        repeatEnabled,
        repeatFrequency: repeatEnabled ? (repeatFrequency as any) : undefined,
        repeatInterval: repeatEnabled ? repeatInterval : undefined,
        repeatDays: repeatEnabled ? repeatDays : undefined,
        repeatEnds: repeatEnabled ? repeatEnds : undefined,
        repeatCount: repeatEnabled && repeatEnds === "After" ? repeatCount : undefined,
        repeatUntil: repeatEnabled && repeatEnds === "On" ? repeatUntil : undefined,

        // Zoho Contact Name / Lead lookup
        contactName: contactName.trim() || undefined,
      };

      const created = await createTask(payload);
      if (onTaskCreated) {
        onTaskCreated(created);
      }
      onClose();
    } catch (err: any) {
      console.error("Failed to create task:", err);
      setError(err?.message || "Failed to create task. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-lg shadow-2xl border border-slate-300 w-full max-w-[560px] max-h-[92vh] overflow-hidden flex flex-col font-sans text-slate-800 animate-scaleUp">
        
        {/* ============================================================== */}
        {/* VIEW 1: MAIN "CREATE TASK" VIEW (Matching Image 1)             */}
        {/* ============================================================== */}
        {currentView === "main" ? (
          <>
            {/* Modal Top Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-[17px] font-semibold text-slate-900 tracking-tight">
                Create Task
              </h3>
              <button
                type="button"
                onClick={onClose}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form Body */}
            <div className="p-6 overflow-y-auto space-y-4.5 flex-1">
              {error && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                  <span>{error}</span>
                </div>
              )}

              {/* Subject (with red left indicator line & note icon) */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <label className="sm:w-32 text-slate-700 text-[13.5px] font-normal flex items-center gap-1.5 shrink-0">
                  <span className="w-1.5 h-3.5 bg-rose-500 rounded-xs inline-block" />
                  <span>Subject</span>
                </label>
                <div className="flex-1 relative">
                  <input
                    type="text"
                    required
                    autoFocus
                    placeholder=""
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full h-[36px] bg-white border border-slate-300 hover:border-slate-400 focus:border-[#1976d2] focus:outline-none rounded px-3 pr-8 text-[13.5px] text-slate-800 transition-colors shadow-2xs"
                  />
                  <div className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                    <FileText className="w-3.5 h-3.5" />
                  </div>
                </div>
              </div>

              {/* Due Date & Time */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <label className="sm:w-32 text-slate-700 text-[13.5px] font-normal shrink-0 pl-3">
                  Due Date
                </label>
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="relative">
                    <input
                      type="date"
                      required
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="w-full h-[36px] bg-white border border-slate-300 hover:border-slate-400 focus:border-[#1976d2] focus:outline-none rounded px-3 text-[13px] text-slate-800 transition-colors shadow-2xs cursor-pointer"
                    />
                  </div>
                  <div className="relative">
                    <input
                      type="time"
                      value={dueTime}
                      onChange={(e) => setDueTime(e.target.value)}
                      className="w-full h-[36px] bg-white border border-slate-300 hover:border-slate-400 focus:border-[#1976d2] focus:outline-none rounded px-3 text-[13px] text-slate-800 transition-colors shadow-2xs cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* Priority */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <label className="sm:w-32 text-slate-700 text-[13.5px] font-normal shrink-0 pl-3">
                  Priority
                </label>
                <div className="flex-1 relative">
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full h-[36px] bg-white border border-slate-300 hover:border-slate-400 focus:border-[#1976d2] focus:outline-none rounded px-3 pr-8 text-[13.5px] text-slate-800 cursor-pointer appearance-none shadow-2xs transition-colors"
                  >
                    {PRIORITY_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* Owner (with User Icon on right) */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <label className="sm:w-32 text-slate-700 text-[13.5px] font-normal shrink-0 pl-3">
                  Owner
                </label>
                <div className="flex-1 relative flex items-center">
                  <select
                    value={ownerId}
                    onChange={(e) => setOwnerId(e.target.value)}
                    className="w-full h-[36px] bg-white border border-slate-300 hover:border-slate-400 focus:border-[#1976d2] focus:outline-none rounded px-3 pr-16 text-[13.5px] text-slate-800 cursor-pointer appearance-none shadow-2xs transition-colors"
                  >
                    {admins.map((adm) => (
                      <option key={adm.id} value={adm.id}>
                        {adm.name}
                      </option>
                    ))}
                  </select>
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5 pointer-events-none text-slate-500">
                    <ChevronDown className="w-3.5 h-3.5" />
                    <User className="w-4 h-4 text-slate-400" />
                  </div>
                </div>
              </div>

              {/* Lead / Contact Selector (Zoho Style) */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <label className="sm:w-32 text-slate-700 text-[13.5px] font-normal shrink-0 pl-3">
                  Lead / Contact
                </label>
                <div className="flex-1 flex items-center gap-2 relative z-30">
                  <div className="relative w-28 shrink-0">
                    <select
                      value={contactType}
                      onChange={(e) => setContactType(e.target.value as any)}
                      className="w-full h-[36px] bg-white border border-slate-300 hover:border-slate-400 focus:border-[#1976d2] focus:outline-none rounded px-2.5 pr-7 text-[12.5px] text-slate-800 cursor-pointer appearance-none shadow-2xs"
                    >
                      <option value="Lead">Lead</option>
                      <option value="Contact">Contact</option>
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                  <div className="flex-1 relative">
                    <ZohoRelatedEntitySearch
                      entityType={contactType || "Lead"}
                      value={contactName}
                      selectedId={selectedRelatedId}
                      onChange={(name, id) => {
                        setContactName(name);
                        if (id) {
                          setSelectedRelatedId(id);
                        } else {
                          setSelectedRelatedId("");
                        }
                        if (!subject || subject.startsWith("Follow-up with") || subject.startsWith("Task for")) {
                          setSubject(name ? `Follow-up with ${name}` : "");
                        }
                      }}
                      placeholder={`Search or select ${contactType || "Lead"}...`}
                    />
                  </div>
                </div>
              </div>

              {/* Reminder Switch (Zoho style toggle) */}
              <div className="border-t border-slate-100 pt-3">
                <div className="flex items-center justify-between">
                  <label className="sm:w-32 text-slate-700 text-[13.5px] font-normal pl-3">
                    Reminder
                  </label>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={reminderEnabled}
                    onClick={() => setReminderEnabled(!reminderEnabled)}
                    className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
                      reminderEnabled ? "bg-[#1976d2]" : "bg-slate-300"
                    }`}
                  >
                    <div
                      className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                        reminderEnabled ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                {/* Expanded Reminder Settings: Popup, Mail, Both */}
                {reminderEnabled && (
                  <div className="mt-3 ml-3 p-3.5 bg-slate-50/80 rounded-lg border border-slate-200/80 space-y-3 animate-fadeIn text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-700">Remind Via:</span>
                      <div className="inline-flex rounded-md border border-slate-300 bg-white p-0.5 shadow-2xs">
                        <button
                          type="button"
                          onClick={() => setReminderType("popup")}
                          className={`px-3 py-1 rounded text-xs transition-colors cursor-pointer ${
                            reminderType === "popup"
                              ? "bg-[#1976d2] text-white font-medium"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          Popup
                        </button>
                        <button
                          type="button"
                          onClick={() => setReminderType("email")}
                          className={`px-3 py-1 rounded text-xs transition-colors cursor-pointer ${
                            reminderType === "email"
                              ? "bg-[#1976d2] text-white font-medium"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          Email
                        </button>
                        <button
                          type="button"
                          onClick={() => setReminderType("both")}
                          className={`px-3 py-1 rounded text-xs transition-colors cursor-pointer ${
                            reminderType === "both"
                              ? "bg-[#1976d2] text-white font-medium"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          Both
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div>
                        <label className="block text-slate-500 text-[11px] mb-1">
                          Reminder Date
                        </label>
                        <input
                          type="date"
                          value={reminderDate}
                          onChange={(e) => setReminderDate(e.target.value)}
                          className="w-full h-8 px-2.5 bg-white border border-slate-300 rounded text-xs focus:outline-none focus:border-blue-500 cursor-pointer"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-500 text-[11px] mb-1">
                          Reminder Time
                        </label>
                        <input
                          type="time"
                          value={reminderTime}
                          onChange={(e) => setReminderTime(e.target.value)}
                          className="w-full h-8 px-2.5 bg-white border border-slate-300 rounded text-xs focus:outline-none focus:border-blue-500 cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Repeat Switch (Zoho style recurrence) */}
              <div className="border-t border-slate-100 pt-3">
                <div className="flex items-center justify-between">
                  <label className="sm:w-32 text-slate-700 text-[13.5px] font-normal pl-3">
                    Repeat
                  </label>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={repeatEnabled}
                    onClick={() => setRepeatEnabled(!repeatEnabled)}
                    className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
                      repeatEnabled ? "bg-[#1976d2]" : "bg-slate-300"
                    }`}
                  >
                    <div
                      className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                        repeatEnabled ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                {/* Expanded Repeat Recurrence Options */}
                {repeatEnabled && (
                  <div className="mt-3 ml-3 p-3.5 bg-slate-50/80 rounded-lg border border-slate-200/80 space-y-3 animate-fadeIn text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-700 w-24">Frequency:</span>
                      <select
                        value={repeatFrequency}
                        onChange={(e) => setRepeatFrequency(e.target.value)}
                        className="flex-1 h-8 px-2.5 bg-white border border-slate-300 rounded text-xs focus:outline-none focus:border-blue-500 cursor-pointer"
                      >
                        {REPEAT_FREQUENCIES.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-700 w-24">Repeat Every:</span>
                      <input
                        type="number"
                        min="1"
                        max="99"
                        value={repeatInterval}
                        onChange={(e) => setRepeatInterval(Number(e.target.value) || 1)}
                        className="w-16 h-8 px-2 bg-white border border-slate-300 rounded text-xs text-center focus:outline-none focus:border-blue-500"
                      />
                      <span className="text-slate-600">
                        {repeatFrequency === "Daily"
                          ? "Day(s)"
                          : repeatFrequency === "Weekly"
                          ? "Week(s)"
                          : repeatFrequency === "Monthly"
                          ? "Month(s)"
                          : "Year(s)"}
                      </span>
                    </div>

                    {/* Days of week selector for Weekly */}
                    {repeatFrequency === "Weekly" && (
                      <div className="pt-1">
                        <span className="block text-slate-500 text-[11px] mb-1.5 font-medium">
                          Repeat On:
                        </span>
                        <div className="flex gap-1.5">
                          {DAYS_OF_WEEK.map((day) => {
                            const isSelected = repeatDays.includes(day);
                            return (
                              <button
                                key={day}
                                type="button"
                                onClick={() => toggleRepeatDay(day)}
                                className={`w-8 h-8 rounded-full text-xs font-semibold flex items-center justify-center transition-all cursor-pointer ${
                                  isSelected
                                    ? "bg-[#1976d2] text-white shadow-2xs"
                                    : "bg-white border border-slate-300 text-slate-600 hover:bg-slate-100"
                                }`}
                              >
                                {day.slice(0, 1)}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Recurrence End Conditions */}
                    <div className="pt-1">
                      <span className="block text-slate-500 text-[11px] mb-1.5 font-medium">
                        Ends:
                      </span>
                      <div className="space-y-1.5">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="repeatEnds"
                            checked={repeatEnds === "Never"}
                            onChange={() => setRepeatEnds("Never")}
                            className="text-blue-600 cursor-pointer"
                          />
                          <span className="text-slate-700">Never</span>
                        </label>
                        <div className="flex items-center gap-2">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="radio"
                              name="repeatEnds"
                              checked={repeatEnds === "After"}
                              onChange={() => setRepeatEnds("After")}
                              className="text-blue-600 cursor-pointer"
                            />
                            <span className="text-slate-700">After</span>
                          </label>
                          <input
                            type="number"
                            min="1"
                            max="999"
                            disabled={repeatEnds !== "After"}
                            value={repeatCount}
                            onChange={(e) => setRepeatCount(Number(e.target.value) || 1)}
                            className="w-14 h-7 px-1.5 bg-white border border-slate-300 rounded text-xs text-center disabled:bg-slate-100"
                          />
                          <span className="text-slate-600 text-xs">occurrences</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="radio"
                              name="repeatEnds"
                              checked={repeatEnds === "On"}
                              onChange={() => setRepeatEnds("On")}
                              className="text-blue-600 cursor-pointer"
                            />
                            <span className="text-slate-700">On</span>
                          </label>
                          <input
                            type="date"
                            disabled={repeatEnds !== "On"}
                            value={repeatUntil}
                            onChange={(e) => setRepeatUntil(e.target.value)}
                            className="h-7 px-2 bg-white border border-slate-300 rounded text-xs disabled:bg-slate-100 cursor-pointer"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* More Fields > Link Row matching Image 1 */}
              <div className="pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setCurrentView("more_fields")}
                  className="w-full flex items-center justify-between text-[13px] text-slate-700 hover:text-blue-600 py-1 transition-colors cursor-pointer group"
                >
                  <span className="font-normal group-hover:underline">More Fields</span>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all" />
                </button>
              </div>
            </div>

            {/* Modal Bottom Actions matching Image 1 */}
            <div className="px-6 py-3.5 bg-slate-50/70 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="px-4 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-medium rounded text-[13px] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={submitting}
                className="px-5 py-1.5 bg-[#1976d2] hover:bg-[#1565c0] text-white font-medium rounded text-[13px] shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Save</span>
              </button>
            </div>
          </>
        ) : (
          /* ============================================================== */
          /* VIEW 2: "MORE FIELDS" VIEW (Matching Image 2)                  */
          /* ============================================================== */
          <>
            {/* Modal Top Header with Back chevron */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentView("main")}
                  className="p-1 rounded hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <h3 className="text-[17px] font-semibold text-slate-900 tracking-tight">
                  More Fields
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* More Fields Form Body matching Image 2 */}
            <div className="p-6 overflow-y-auto space-y-4.5 flex-1">
              {/* Contact Name (Lead ▾ Amnant Ali 🔍) */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <label className="sm:w-32 text-slate-700 text-[13.5px] font-normal shrink-0">
                  Contact Name
                </label>
                <div className="flex-1 flex items-center gap-2 relative z-30">
                  <div className="relative w-28 shrink-0">
                    <select
                      value={contactType}
                      onChange={(e) => setContactType(e.target.value as any)}
                      className="w-full h-[36px] bg-white border border-slate-300 hover:border-slate-400 focus:border-[#1976d2] focus:outline-none rounded px-2.5 pr-7 text-[12.5px] text-slate-800 cursor-pointer appearance-none shadow-2xs"
                    >
                      <option value="Lead">Lead</option>
                      <option value="Contact">Contact</option>
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                  <div className="flex-1 relative">
                    <ZohoRelatedEntitySearch
                      entityType={contactType}
                      value={contactName}
                      selectedId={selectedRelatedId}
                      onChange={(name, id) => {
                        setContactName(name);
                        if (id) {
                          setSelectedRelatedId(id);
                        } else {
                          setSelectedRelatedId("");
                        }
                      }}
                      placeholder={`Search or select ${contactType}...`}
                    />
                  </div>
                </div>
              </div>

              {/* Related To (Account ▾, Deal ▾, Lead ▾, Contact ▾, General ▾) */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <label className="sm:w-32 text-slate-700 text-[13.5px] font-normal shrink-0">
                  Related To
                </label>
                <div className="flex-1 relative">
                  <select
                    value={relatedTo}
                    onChange={(e) => setRelatedTo(e.target.value)}
                    className="w-full h-[36px] bg-white border border-slate-300 hover:border-slate-400 focus:border-[#1976d2] focus:outline-none rounded px-3 pr-8 text-[13.5px] text-slate-800 cursor-pointer appearance-none shadow-2xs transition-colors"
                  >
                    {RELATED_OPTIONS.map((rel) => (
                      <option key={rel} value={rel}>
                        {rel}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* Status (Not Started ▾) */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <label className="sm:w-32 text-slate-700 text-[13.5px] font-normal shrink-0">
                  Status
                </label>
                <div className="flex-1 relative">
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full h-[36px] bg-white border border-slate-300 hover:border-slate-400 focus:border-[#1976d2] focus:outline-none rounded px-3 pr-8 text-[13.5px] text-slate-800 cursor-pointer appearance-none shadow-2xs transition-colors"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* Description (multiline textarea with resize handle matching Image 2) */}
              <div className="flex flex-col sm:flex-row sm:items-start gap-2">
                <label className="sm:w-32 text-slate-700 text-[13.5px] font-normal shrink-0 sm:pt-2">
                  Description
                </label>
                <div className="flex-1">
                  <textarea
                    rows={4}
                    placeholder="Enter task instructions or details..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full p-3 bg-white border border-slate-300 hover:border-slate-400 focus:border-[#1976d2] focus:outline-none rounded text-[13px] text-slate-800 shadow-2xs transition-colors resize-y leading-relaxed"
                  />
                </div>
              </div>
            </div>

            {/* Modal Bottom Actions matching Image 2 (Done button) */}
            <div className="px-6 py-3.5 bg-slate-50/70 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setCurrentView("main")}
                className="px-4 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-medium rounded text-[13px] transition-colors cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => setCurrentView("main")}
                className="px-5 py-1.5 bg-[#1976d2] hover:bg-[#1565c0] text-white font-medium rounded text-[13px] shadow-2xs transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
