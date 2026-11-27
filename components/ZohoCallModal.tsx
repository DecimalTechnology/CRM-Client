"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  User,
  ChevronDown,
  Search,
  Calendar,
  Clock,
  Loader2,
  Lock,
  Phone,
  PhoneCall,
  PhoneIncoming,
  PhoneOutgoing,
} from "lucide-react";
import {
  createCall,
  CreateCallPayload,
  CallClientItem,
} from "../app/api/client/calls";
import {
  getAllAdminsForAssignment,
  AdminAssignee,
} from "../app/api/client/leads";
import { getCurrentUser } from "../app/utils/auth";
import ZohoRelatedEntitySearch from "./ZohoRelatedEntitySearch";
import {
  CALL_TYPES,
  CALL_REMINDERS,
  CALL_PURPOSES,
  CALL_RESULTS,
  CALL_FOR_TYPES,
  type CallType,
  type CallStatus,
  type CallReminder,
  type CallPurpose,
  type CallResult,
  type CallForType,
} from "../app/api/client/callConstants";

interface ZohoCallModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode?: "schedule" | "log";
  onCallSaved?: (call: CallClientItem) => void;
  prefillCallFor?: CallForType;
  prefillRelatedId?: string;
  prefillRelatedName?: string;
}

const TIME_OPTIONS = [
  "08:00 AM", "08:30 AM", "09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM",
  "11:00 AM", "11:30 AM", "12:00 PM", "12:30 PM", "01:00 PM", "01:30 PM",
  "02:00 PM", "02:30 PM", "03:00 PM", "03:30 PM", "04:00 PM", "04:30 PM",
  "05:00 PM", "05:30 PM", "06:00 PM", "06:30 PM", "07:00 PM", "07:30 PM",
  "08:00 PM",
];

function parseDateAnd12hTime(dateStr: string, time12h: string): string {
  try {
    const parts = time12h.trim().split(" ");
    const timeParts = parts[0].split(":");
    let hours = parseInt(timeParts[0], 10);
    const minutes = parseInt(timeParts[1] || "0", 10);
    const meridiem = (parts[1] || "AM").toUpperCase();

    if (meridiem === "PM" && hours < 12) hours += 12;
    if (meridiem === "AM" && hours === 12) hours = 0;

    const pad = (n: number) => n.toString().padStart(2, "0");
    return `${dateStr}T${pad(hours)}:${pad(minutes)}:00`;
  } catch {
    return `${dateStr}T11:00:00`;
  }
}

export default function ZohoCallModal({
  isOpen,
  onClose,
  mode = "schedule",
  onCallSaved,
  prefillCallFor = "Lead",
  prefillRelatedId = "",
  prefillRelatedName = "",
}: ZohoCallModalProps) {
  // Admins / Call Owners
  const [admins, setAdmins] = useState<AdminAssignee[]>([]);
  const [loadingAdmins, setLoadingAdmins] = useState(false);

  // Form State
  const [callFor, setCallFor] = useState<CallForType>(prefillCallFor);
  const [relatedName, setRelatedName] = useState(prefillRelatedName);
  const [selectedRelatedId, setSelectedRelatedId] = useState(prefillRelatedId || "");
  const [callType, setCallType] = useState<CallType>("Outbound");

  const [callDate, setCallDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  });
  const [callTime, setCallTime] = useState("11:00 AM");

  const [durationMinutes, setDurationMinutes] = useState<number>(0);
  const [durationSeconds, setDurationSeconds] = useState<number>(0);

  const [callOwnerId, setCallOwnerId] = useState("");
  const [subject, setSubject] = useState("");
  const [reminder, setReminder] = useState<CallReminder>("None");
  const [callPurpose, setCallPurpose] = useState<string>("Follow-up");
  const [callResult, setCallResult] = useState<string>("Interested");
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize data on open
  useEffect(() => {
    if (isOpen) {
      setError(null);
      setCallFor(prefillCallFor || "Lead");
      setRelatedName(prefillRelatedName || "");
      setSelectedRelatedId(prefillRelatedId || "");
      setCallType("Outbound");

      const today = new Date();
      setCallDate(today.toISOString().split("T")[0]);

      // Default time formatting
      const hours = today.getHours();
      const minutes = today.getMinutes();
      const meridiem = hours >= 12 ? "PM" : "AM";
      const displayHours = hours % 12 || 12;
      const displayMinutes = minutes < 30 ? "00" : "30";
      setCallTime(
        `${displayHours.toString().padStart(2, "0")}:${displayMinutes} ${meridiem}`
      );

      setDurationMinutes(mode === "log" ? 2 : 0);
      setDurationSeconds(0);
      setReminder("None");
      setCallPurpose("Follow-up");
      setCallResult(mode === "log" ? "Interested" : "Follow-up Needed");
      setNotes("");

      // Set default subject based on mode and related name
      if (mode === "schedule") {
        setSubject(
          prefillRelatedName
            ? `Call scheduled with ${prefillRelatedName}`
            : "Scheduled Call"
        );
      } else {
        setSubject(
          prefillRelatedName
            ? `Outgoing call to ${prefillRelatedName}`
            : "Outgoing Call"
        );
      }

      setLoadingAdmins(true);
      getAllAdminsForAssignment()
        .then((data) => {
          setAdmins(data || []);
          const cur = getCurrentUser();
          if (cur?.id) {
            const found = data.find((a) => a.id === cur.id);
            if (found) {
              setCallOwnerId(found.id);
            } else if (data.length > 0) {
              setCallOwnerId(data[0].id);
            }
          } else if (data.length > 0) {
            setCallOwnerId(data[0].id);
          }
        })
        .catch((err) => console.error("Could not load admins:", err))
        .finally(() => setLoadingAdmins(false));
    }
  }, [isOpen, mode, prefillCallFor, prefillRelatedName]);

  // Update default subject dynamically if relatedName changes
  const handleRelatedNameChange = (val: string) => {
    setRelatedName(val);
    if (!subject || subject.startsWith("Call scheduled with") || subject.startsWith("Outgoing call to")) {
      if (mode === "schedule") {
        setSubject(val ? `Call scheduled with ${val}` : "Scheduled Call");
      } else {
        setSubject(val ? `Outgoing call to ${val}` : "Outgoing Call");
      }
    }
  };

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!callDate || !callTime) {
      setError("Please specify call start date and time");
      return;
    }

    if (!subject.trim()) {
      setError("Please provide a call subject");
      return;
    }

    if (!callOwnerId) {
      setError("Please select a call owner");
      return;
    }

    try {
      setSubmitting(true);
      const callStartIso = parseDateAnd12hTime(callDate, callTime);

      const status: CallStatus = mode === "log" ? "Completed" : "Scheduled";

      const payload: CreateCallPayload = {
        callFor,
        relatedId: selectedRelatedId || prefillRelatedId || undefined,
        relatedName: relatedName.trim() || undefined,
        callType,
        callStatus: status,
        callStartTime: callStartIso,
        callStartTimeStr: callTime,
        callDurationMinutes: mode === "log" ? durationMinutes : 0,
        callDurationSeconds: mode === "log" ? durationSeconds : 0,
        callOwner: callOwnerId,
        subject: subject.trim(),
        reminder: mode === "schedule" ? reminder : "None",
        callPurpose,
        callResult: mode === "log" ? callResult : undefined,
        notes: notes.trim(),
      };

      const saved = await createCall(payload);
      if (onCallSaved) {
        onCallSaved(saved);
      }
      onClose();
    } catch (err: any) {
      setError(err?.message || "Failed to save call");
    } finally {
      setSubmitting(false);
    }
  };

  const isScheduleMode = mode === "schedule";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-lg shadow-2xl border border-slate-200 w-full max-w-[560px] overflow-hidden text-slate-800 text-[13px] font-sans">
        
        {/* Modal Header (Matching Screenshots 2 & 3) */}
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-blue-50 text-[#1976d2] flex items-center justify-center">
              <Phone className="w-3.5 h-3.5" />
            </div>
            <h2 className="text-[15px] font-semibold text-slate-900">
              {isScheduleMode ? "Schedule a call" : "Log a call"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 transition-colors p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Section Subheader */}
        <div className="px-6 pt-3 pb-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Call Information
          </span>
        </div>

        {/* Error message */}
        {error && (
          <div className="mx-6 my-2 px-3 py-2 bg-rose-50 border border-rose-200 text-rose-700 text-[12px] rounded">
            {error}
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit}>
          <div className="px-6 py-3 space-y-4 max-h-[72vh] overflow-y-auto">

            {/* 1. Call For & Name (Screenshot 2: Call For | Lead ▾ | Thankachan Mandapathil Joy 🔍) */}
            <div className="grid grid-cols-3 items-center">
              <label className="text-[12.5px] text-slate-600">Call For</label>
              <div className="col-span-2 grid grid-cols-12 gap-2">
                <div className="col-span-4 relative">
                  <select
                    value={callFor}
                    onChange={(e) => {
                      const newType = e.target.value as CallForType;
                      setCallFor(newType);
                      setRelatedName("");
                      setSelectedRelatedId("");
                    }}
                    className="w-full pr-6 py-1.5 border-b border-slate-300 text-[12.5px] text-slate-800 bg-transparent focus:outline-none focus:border-[#1976d2] appearance-none cursor-pointer"
                  >
                    {CALL_FOR_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-1 top-2.5 pointer-events-none" />
                </div>
                <div className="col-span-8 relative z-30">
                  <ZohoRelatedEntitySearch
                    entityType={callFor}
                    value={relatedName}
                    selectedId={selectedRelatedId}
                    onChange={(name, id) => {
                      handleRelatedNameChange(name);
                      if (id) {
                        setSelectedRelatedId(id);
                      } else {
                        setSelectedRelatedId("");
                      }
                    }}
                    placeholder={`Search or enter ${callFor} name...`}
                  />
                </div>
              </div>
            </div>

            {/* 2. Call Type (Outbound / Inbound) */}
            <div className="grid grid-cols-3 items-center">
              <div className="flex items-center gap-1.5">
                <span className="w-1 h-3.5 bg-rose-500 rounded-xs inline-block" />
                <label className="text-[12.5px] text-slate-600">Call Type</label>
              </div>
              <div className="col-span-2 relative">
                <select
                  value={callType}
                  onChange={(e) => setCallType(e.target.value as CallType)}
                  className="w-full pr-8 py-1.5 border-b border-slate-300 text-[12.5px] text-slate-800 bg-transparent focus:outline-none focus:border-[#1976d2] appearance-none cursor-pointer"
                >
                  <option value="Outbound">Outbound</option>
                  <option value="Inbound">Inbound</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-1 top-2.5 pointer-events-none" />
              </div>
            </div>

            {/* 3. Outgoing Call Status (Locked) */}
            <div className="grid grid-cols-3 items-center">
              <label className="text-[12.5px] text-slate-600">Outgoing Call Status</label>
              <div className="col-span-2 flex items-center justify-between py-1.5 border-b border-slate-200 text-slate-500">
                <span className="text-[12.5px] font-medium text-slate-700">
                  {isScheduleMode ? "Scheduled" : "Completed"}
                </span>
                <Lock className="w-3.5 h-3.5 text-slate-400" />
              </div>
            </div>

            {/* 4. Call Start Time (Screenshot 2: Date + Time with red bar) */}
            <div className="grid grid-cols-3 items-center">
              <div className="flex items-center gap-1.5">
                <span className="w-1 h-3.5 bg-rose-500 rounded-xs inline-block" />
                <label className="text-[12.5px] text-slate-600">Call Start Time</label>
              </div>
              <div className="col-span-2 grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={callDate}
                  onChange={(e) => setCallDate(e.target.value)}
                  className="w-full px-2 py-1.5 border-b border-slate-300 text-[12.5px] text-slate-800 bg-transparent focus:outline-none focus:border-[#1976d2]"
                />
                <select
                  value={callTime}
                  onChange={(e) => setCallTime(e.target.value)}
                  className="w-full px-2 py-1.5 border-b border-slate-300 text-[12.5px] text-slate-800 bg-transparent focus:outline-none focus:border-[#1976d2]"
                >
                  {TIME_OPTIONS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* 5. Call Duration (Screenshot 3: Only in "Log a call") */}
            {!isScheduleMode && (
              <div className="grid grid-cols-3 items-center">
                <div className="flex items-center gap-1.5">
                  <span className="w-1 h-3.5 bg-rose-500 rounded-xs inline-block" />
                  <label className="text-[12.5px] text-slate-600">Call Duration</label>
                </div>
                <div className="col-span-2 flex items-center gap-2 py-1">
                  <input
                    type="number"
                    min="0"
                    placeholder="00"
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(parseInt(e.target.value, 10) || 0)}
                    className="w-16 px-2 py-1 border-b border-slate-300 text-[12.5px] text-center focus:outline-none focus:border-[#1976d2]"
                  />
                  <span className="text-[12px] text-slate-500">minutes</span>
                  <input
                    type="number"
                    min="0"
                    max="59"
                    placeholder="00"
                    value={durationSeconds}
                    onChange={(e) => setDurationSeconds(parseInt(e.target.value, 10) || 0)}
                    className="w-16 px-2 py-1 border-b border-slate-300 text-[12.5px] text-center focus:outline-none focus:border-[#1976d2]"
                  />
                  <span className="text-[12px] text-slate-500">seconds</span>
                </div>
              </div>
            )}

            {/* 6. Call Owner (Screenshot 2: Host / Owner) */}
            <div className="grid grid-cols-3 items-center">
              <label className="text-[12.5px] text-slate-600">Call Owner</label>
              <div className="col-span-2 relative">
                <select
                  value={callOwnerId}
                  onChange={(e) => setCallOwnerId(e.target.value)}
                  disabled={loadingAdmins}
                  className="w-full pr-8 py-1.5 border-b border-slate-300 text-[12.5px] text-slate-800 bg-transparent focus:outline-none focus:border-[#1976d2] appearance-none cursor-pointer"
                >
                  {admins.map((adm) => (
                    <option key={adm.id} value={adm.id}>
                      {adm.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-1 top-2.5 pointer-events-none" />
              </div>
            </div>

            {/* 7. Subject (Screenshot 2 & 3) */}
            <div className="grid grid-cols-3 items-center">
              <label className="text-[12.5px] text-slate-600">Subject</label>
              <div className="col-span-2">
                <input
                  type="text"
                  placeholder="Enter subject for call..."
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full py-1.5 border-b border-slate-300 text-[12.5px] text-slate-800 bg-transparent focus:outline-none focus:border-[#1976d2]"
                />
              </div>
            </div>

            {/* 8. Reminder (Only in Schedule Mode - Screenshot 2) */}
            {isScheduleMode && (
              <div className="grid grid-cols-3 items-center">
                <label className="text-[12.5px] text-slate-600">Reminder</label>
                <div className="col-span-2 relative">
                  <select
                    value={reminder}
                    onChange={(e) => setReminder(e.target.value as CallReminder)}
                    className="w-full pr-8 py-1.5 border-b border-slate-300 text-[12.5px] text-slate-800 bg-transparent focus:outline-none focus:border-[#1976d2] appearance-none cursor-pointer"
                  >
                    {CALL_REMINDERS.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-1 top-2.5 pointer-events-none" />
                </div>
              </div>
            )}

            {/* 9. Call Purpose (Dropdown) */}
            <div className="grid grid-cols-3 items-center">
              <label className="text-[12.5px] text-slate-600">Call Purpose</label>
              <div className="col-span-2 relative">
                <select
                  value={callPurpose}
                  onChange={(e) => setCallPurpose(e.target.value)}
                  className="w-full pr-8 py-1.5 border-b border-slate-300 text-[12.5px] text-slate-800 bg-transparent focus:outline-none focus:border-[#1976d2] appearance-none cursor-pointer"
                >
                  {CALL_PURPOSES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-1 top-2.5 pointer-events-none" />
              </div>
            </div>

            {/* 10. Call Result (When logging a call) */}
            {!isScheduleMode && (
              <div className="grid grid-cols-3 items-center">
                <label className="text-[12.5px] text-slate-600">Call Result</label>
                <div className="col-span-2 relative">
                  <select
                    value={callResult}
                    onChange={(e) => setCallResult(e.target.value)}
                    className="w-full pr-8 py-1.5 border-b border-slate-300 text-[12.5px] text-slate-800 bg-transparent focus:outline-none focus:border-[#1976d2] appearance-none cursor-pointer"
                  >
                    {CALL_RESULTS.map((res) => (
                      <option key={res} value={res}>{res}</option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-1 top-2.5 pointer-events-none" />
                </div>
              </div>
            )}

            {/* 11. Notes / Description */}
            <div className="space-y-1 pt-1">
              <label className="block text-[12px] text-slate-600">
                {isScheduleMode ? "Call Agenda / Notes" : "Call Discussion & Next Steps"}
              </label>
              <textarea
                rows={3}
                placeholder={
                  isScheduleMode
                    ? "Enter topics to discuss, quotation details, or reminders..."
                    : "Enter summary of discussion, customer feedback, next action..."
                }
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded text-[12.5px] focus:outline-none focus:border-[#1976d2] resize-none"
              />
            </div>

          </div>

          {/* Modal Footer (Cancel + Schedule / Save) */}
          <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-slate-100 bg-slate-50/50">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 rounded text-[12.5px] font-medium transition-colors shadow-2xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-1.5 bg-[#1976d2] hover:bg-blue-700 text-white font-medium rounded text-[12.5px] shadow-xs flex items-center gap-1.5 transition-colors disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {isScheduleMode ? "Schedule" : "Save"}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}

