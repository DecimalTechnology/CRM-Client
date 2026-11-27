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
  Pencil,
  Check,
  MapPin,
  FileText,
  Bell,
  ArrowLeft,
  Users,
} from "lucide-react";
import {
  createMeeting,
  CreateMeetingPayload,
  MeetingClientItem,
} from "../app/api/client/meetings";
import {
  getAllAdminsForAssignment,
  AdminAssignee,
} from "../app/api/client/leads";
import { getCurrentUser } from "../app/utils/auth";
import ZohoRelatedEntitySearch from "./ZohoRelatedEntitySearch";
import {
  MEETING_REMINDER_OPTIONS,
  MEETING_REPEAT_TYPES,
  MeetingRepeatType,
  MeetingReminderOption,
  MeetingRelatedType,
} from "../app/api/client/meetingConstants";

interface ZohoCreateMeetingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onMeetingCreated?: (meeting: MeetingClientItem) => void;
  prefillRelatedType?: MeetingRelatedType;
  prefillRelatedId?: string;
  prefillRelatedName?: string;
}

// 12-hour format helper options
const TIME_OPTIONS = [
  "08:00 AM", "08:30 AM", "09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM",
  "11:00 AM", "11:30 AM", "12:00 PM", "12:30 PM", "01:00 PM", "01:30 PM",
  "02:00 PM", "02:30 PM", "03:00 PM", "03:30 PM", "04:00 PM", "04:30 PM",
  "05:00 PM", "05:30 PM", "06:00 PM", "06:30 PM", "07:00 PM", "07:30 PM",
  "08:00 PM",
];

// Helper to convert date YYYY-MM-DD + "01:00 PM" to ISO string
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
    return `${dateStr}T12:00:00`;
  }
}

export default function ZohoCreateMeetingModal({
  isOpen,
  onClose,
  onMeetingCreated,
  prefillRelatedType = "Lead",
  prefillRelatedId = "",
  prefillRelatedName = "",
}: ZohoCreateMeetingModalProps) {
  // Sub-views: "main", "repeat", "add_participants"
  const [subView, setSubView] = useState<"main" | "repeat" | "add_participants">("main");

  // Show "More Details"
  const [showMoreDetails, setShowMoreDetails] = useState(false);

  // Admins
  const [admins, setAdmins] = useState<AdminAssignee[]>([]);
  const [loadingAdmins, setLoadingAdmins] = useState(false);

  // Meeting Form State (Zoho CRM layout)
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [allDay, setAllDay] = useState(false);

  const [fromDate, setFromDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  });
  const [fromTime, setFromTime] = useState("12:00 PM");

  const [toDate, setToDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  });
  const [toTime, setToTime] = useState("01:00 PM");

  const [hostId, setHostId] = useState("");
  const [participants, setParticipants] = useState<string[]>([]);
  const [newParticipantInput, setNewParticipantInput] = useState("");

  const [relatedType, setRelatedType] = useState<MeetingRelatedType>(prefillRelatedType);
  const [relatedName, setRelatedName] = useState(prefillRelatedName);
  const [selectedRelatedId, setSelectedRelatedId] = useState(prefillRelatedId || "");
  const [addRelatedAsParticipant, setAddRelatedAsParticipant] = useState(true);

  const [repeatType, setRepeatType] = useState<MeetingRepeatType>("None");
  const [reminder, setReminder] = useState<MeetingReminderOption>("None");
  const [description, setDescription] = useState("");

  // Submitting
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize data on open
  useEffect(() => {
    if (isOpen) {
      setError(null);
      setSubView("main");
      setShowMoreDetails(false);
      setTitle("");
      setLocation("");
      setAllDay(false);

      const today = new Date();
      const dateString = today.toISOString().split("T")[0];
      setFromDate(dateString);
      setToDate(dateString);
      setFromTime("12:00 PM");
      setToTime("01:00 PM");

      setRelatedType(prefillRelatedType || "Lead");
      setRelatedName(prefillRelatedName || "");
      setSelectedRelatedId(prefillRelatedId || "");
      setAddRelatedAsParticipant(true);
      setRepeatType("None");
      setReminder("None");
      setDescription("");
      setParticipants(prefillRelatedName ? [prefillRelatedName] : []);

      setLoadingAdmins(true);
      getAllAdminsForAssignment()
        .then((data) => {
          setAdmins(data || []);
          const cur = getCurrentUser();
          if (cur?.id) {
            const found = data.find((a) => a.id === cur.id);
            if (found) {
              setHostId(found.id);
            } else if (data.length > 0) {
              setHostId(data[0].id);
            }
          } else if (data.length > 0) {
            setHostId(data[0].id);
          }
        })
        .catch((err) => console.error("Could not load admins:", err))
        .finally(() => setLoadingAdmins(false));
    }
  }, [isOpen, prefillRelatedType, prefillRelatedName]);

  if (!isOpen) return null;

  const handleAddParticipant = () => {
    if (!newParticipantInput.trim()) return;
    if (!participants.includes(newParticipantInput.trim())) {
      setParticipants([...participants, newParticipantInput.trim()]);
    }
    setNewParticipantInput("");
  };

  const handleRemoveParticipant = (p: string) => {
    setParticipants(participants.filter((item) => item !== p));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fromDate || !fromTime) {
      setError("Please specify From date and time");
      return;
    }
    if (!toDate || !toTime) {
      setError("Please specify To date and time");
      return;
    }
    if (!hostId) {
      setError("Please select a meeting host");
      return;
    }

    try {
      setSubmitting(true);

      const fromIso = parseDateAnd12hTime(fromDate, fromTime);
      const toIso = parseDateAnd12hTime(toDate, toTime);

      const payload: CreateMeetingPayload = {
        title: title.trim() || (relatedName ? `Meeting with ${relatedName}` : "Client Meeting"),
        location: location.trim(),
        allDay,
        from: fromIso,
        to: toIso,
        fromTime,
        toTime,
        host: hostId,
        participants,
        relatedType,
        relatedId: selectedRelatedId || prefillRelatedId || undefined,
        relatedName: relatedName.trim() || undefined,
        addRelatedAsParticipant,
        repeat: repeatType,
        reminder,
        description: description.trim(),
      };

      const newMeeting = await createMeeting(payload);

      if (onMeetingCreated) {
        onMeetingCreated(newMeeting);
      }
      onClose();
    } catch (err: any) {
      setError(err?.message || "Failed to schedule meeting");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-lg shadow-2xl border border-slate-200 w-full max-w-[540px] overflow-hidden text-slate-800 text-[13px] font-sans">
        
        {/* ============================================================== */}
        {/* VIEW 1: REPEAT DRAWER / MODAL (Screenshot 3)                    */}
        {/* ============================================================== */}
        {subView === "repeat" && (
          <div className="flex flex-col">
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 bg-slate-50/60">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSubView("main")}
                  className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <h3 className="text-[14px] font-semibold text-slate-900">Repeat</h3>
              </div>
              <button
                type="button"
                onClick={() => setSubView("main")}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* All day checkbox */}
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="repeatAllDay"
                  checked={allDay}
                  onChange={(e) => setAllDay(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-[#1976d2] focus:ring-[#1976d2]"
                />
                <label htmlFor="repeatAllDay" className="text-[13px] text-slate-700">
                  All day
                </label>
              </div>

              {/* From */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11.5px] font-medium text-slate-500 mb-1">
                    From Date
                  </label>
                  <input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded text-[12.5px] focus:outline-none focus:border-[#1976d2]"
                  />
                </div>
                <div>
                  <label className="block text-[11.5px] font-medium text-slate-500 mb-1">
                    From Time
                  </label>
                  <select
                    value={fromTime}
                    disabled={allDay}
                    onChange={(e) => setFromTime(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded text-[12.5px] focus:outline-none focus:border-[#1976d2] bg-white disabled:bg-slate-100"
                  >
                    {TIME_OPTIONS.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* To */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11.5px] font-medium text-slate-500 mb-1">
                    To Date
                  </label>
                  <input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded text-[12.5px] focus:outline-none focus:border-[#1976d2]"
                  />
                </div>
                <div>
                  <label className="block text-[11.5px] font-medium text-slate-500 mb-1">
                    To Time
                  </label>
                  <select
                    value={toTime}
                    disabled={allDay}
                    onChange={(e) => setToTime(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded text-[12.5px] focus:outline-none focus:border-[#1976d2] bg-white disabled:bg-slate-100"
                  >
                    {TIME_OPTIONS.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Repeat Type */}
              <div>
                <label className="block text-[11.5px] font-medium text-slate-500 mb-1">
                  Repeat type
                </label>
                <select
                  value={repeatType}
                  onChange={(e) => setRepeatType(e.target.value as MeetingRepeatType)}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded text-[12.5px] focus:outline-none focus:border-[#1976d2] bg-white"
                >
                  {MEETING_REPEAT_TYPES.map((rt) => (
                    <option key={rt} value={rt}>{rt}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end p-4 border-t border-slate-100 bg-slate-50/50">
              <button
                type="button"
                onClick={() => setSubView("main")}
                className="px-5 py-1.5 bg-[#1976d2] hover:bg-blue-700 text-white font-medium rounded text-[13px] shadow-xs transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* VIEW 2: ADD PARTICIPANTS (Screenshot 5 - No email invite)       */}
        {/* ============================================================== */}
        {subView === "add_participants" && (
          <div className="flex flex-col">
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 bg-slate-50/60">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSubView("main")}
                  className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <h3 className="text-[14px] font-semibold text-slate-900">Add Participants</h3>
              </div>
              <button
                type="button"
                onClick={() => setSubView("main")}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Enter participant name or email..."
                  value={newParticipantInput}
                  onChange={(e) => setNewParticipantInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddParticipant();
                    }
                  }}
                  className="flex-1 px-3 py-1.5 border border-slate-200 rounded text-[12.5px] focus:outline-none focus:border-[#1976d2]"
                />
                <button
                  type="button"
                  onClick={handleAddParticipant}
                  className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded text-[12.5px]"
                >
                  Add
                </button>
              </div>

              {/* Team members quick pick */}
              <div>
                <span className="text-[11px] font-semibold uppercase text-slate-400 tracking-wider">
                  Quick Add Team Member:
                </span>
                <div className="flex flex-wrap gap-1.5 mt-2 max-h-36 overflow-y-auto">
                  {admins.map((adm) => {
                    const isSelected = participants.includes(adm.name);
                    return (
                      <button
                        key={adm.id}
                        type="button"
                        onClick={() => {
                          if (isSelected) {
                            handleRemoveParticipant(adm.name);
                          } else {
                            setParticipants([...participants, adm.name]);
                          }
                        }}
                        className={`text-[11.5px] px-2 py-1 rounded-full border transition-all ${
                          isSelected
                            ? "bg-blue-50 border-blue-300 text-blue-700 font-medium"
                            : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
                        }`}
                      >
                        {isSelected ? "✓ " : "+ "}
                        {adm.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selected Participants List */}
              <div className="pt-2 border-t border-slate-100">
                <span className="text-[11px] font-semibold uppercase text-slate-400 tracking-wider">
                  Current Participants ({participants.length}):
                </span>
                {participants.length === 0 ? (
                  <p className="text-[12px] text-slate-400 mt-2 italic">
                    No extra participants added yet.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5 mt-2 max-h-40 overflow-y-auto">
                    {participants.map((p) => (
                      <span
                        key={p}
                        className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-800 text-[11.5px] px-2.5 py-1 rounded-md"
                      >
                        <span>{p}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveParticipant(p)}
                          className="text-slate-400 hover:text-rose-500"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end p-4 border-t border-slate-100 bg-slate-50/50">
              <button
                type="button"
                onClick={() => setSubView("main")}
                className="px-5 py-1.5 bg-[#1976d2] hover:bg-blue-700 text-white font-medium rounded text-[13px] shadow-xs transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* VIEW 3: MAIN MEETING INFORMATION (Screenshots 1, 2, 4)           */}
        {/* ============================================================== */}
        {subView === "main" && (
          <form onSubmit={handleSave}>
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-3.5 border-b border-slate-100">
              <h2 className="text-[15px] font-semibold text-slate-900">
                Meeting Information
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="text-slate-400 hover:text-slate-600 transition-colors p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mx-6 mt-3 px-3 py-2 bg-rose-50 border border-rose-200 text-rose-700 text-[12px] rounded">
                {error}
              </div>
            )}

            {/* Body */}
            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">

              {/* Optional Title input if "Add More Details" is clicked or user types */}
              {showMoreDetails && (
                <div className="space-y-1">
                  <label className="block text-[12.5px] text-slate-600">
                    Title / Subject
                  </label>
                  <input
                    type="text"
                    placeholder={relatedName ? `Meeting with ${relatedName}` : "e.g. Project Discussion / Demo"}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded text-[13px] focus:outline-none focus:border-[#1976d2]"
                  />
                </div>
              )}

              {/* Location (revealed when More Details is active) */}
              {showMoreDetails && (
                <div className="space-y-1">
                  <label className="block text-[12.5px] text-slate-600">
                    Location
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="e.g. Google Meet, Zoom, Office"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded text-[13px] focus:outline-none focus:border-[#1976d2]"
                    />
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-2.5 top-2.5" />
                  </div>
                </div>
              )}

              {/* All Day Checkbox (shown in More Details) */}
              {showMoreDetails && (
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="mainAllDay"
                    checked={allDay}
                    onChange={(e) => setAllDay(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-[#1976d2] focus:ring-[#1976d2]"
                  />
                  <label htmlFor="mainAllDay" className="text-[12.5px] text-slate-700">
                    All day
                  </label>
                </div>
              )}

              {/* From Date & Time (Screenshot 1: red required indicator bar) */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <span className="w-1 h-3.5 bg-rose-500 rounded-xs inline-block" />
                  <label className="text-[12.5px] text-slate-600">From</label>
                </div>
                <div className="grid grid-cols-2 gap-3 pl-2.5">
                  <div className="relative">
                    <input
                      type="date"
                      value={fromDate}
                      onChange={(e) => setFromDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 border-b border-slate-300 rounded-none text-[13px] focus:outline-none focus:border-[#1976d2] hover:border-slate-400 bg-transparent"
                    />
                  </div>
                  <div>
                    <select
                      value={fromTime}
                      disabled={allDay}
                      onChange={(e) => setFromTime(e.target.value)}
                      className="w-full px-2 py-1.5 border-b border-slate-300 rounded-none text-[13px] focus:outline-none focus:border-[#1976d2] bg-transparent disabled:opacity-50"
                    >
                      {TIME_OPTIONS.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* To Date & Time (Screenshot 1: red required indicator bar) */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <span className="w-1 h-3.5 bg-rose-500 rounded-xs inline-block" />
                  <label className="text-[12.5px] text-slate-600">To</label>
                </div>
                <div className="grid grid-cols-2 gap-3 pl-2.5">
                  <div className="relative">
                    <input
                      type="date"
                      value={toDate}
                      onChange={(e) => setToDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 border-b border-slate-300 rounded-none text-[13px] focus:outline-none focus:border-[#1976d2] hover:border-slate-400 bg-transparent"
                    />
                  </div>
                  <div>
                    <select
                      value={toTime}
                      disabled={allDay}
                      onChange={(e) => setToTime(e.target.value)}
                      className="w-full px-2 py-1.5 border-b border-slate-300 rounded-none text-[13px] focus:outline-none focus:border-[#1976d2] bg-transparent disabled:opacity-50"
                    >
                      {TIME_OPTIONS.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Host Selector (Screenshot 1) */}
              <div className="grid grid-cols-3 items-center pt-1">
                <label className="text-[12.5px] text-slate-600">Host</label>
                <div className="col-span-2 relative">
                  <select
                    value={hostId}
                    onChange={(e) => setHostId(e.target.value)}
                    disabled={loadingAdmins}
                    className="w-full pr-8 py-1.5 border-b border-slate-300 rounded-none text-[13px] text-slate-800 bg-transparent focus:outline-none focus:border-[#1976d2] appearance-none cursor-pointer"
                  >
                    {admins.map((adm) => (
                      <option key={adm.id} value={adm.id}>
                        {adm.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-1 top-2.5 pointer-events-none" />
                </div>
              </div>

              {/* Participants (Screenshot 1: "None  + Add") */}
              <div className="grid grid-cols-3 items-center pt-1">
                <label className="text-[12.5px] text-slate-600">Participants</label>
                <div className="col-span-2 flex items-center justify-between py-1 border-b border-slate-200">
                  <span className="text-[12.5px] text-slate-700">
                    {participants.length === 0
                      ? "None"
                      : `${participants.length} participant${participants.length > 1 ? "s" : ""}`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSubView("add_participants")}
                    className="text-[#1976d2] hover:text-blue-700 font-medium text-[12.5px] flex items-center gap-1 cursor-pointer"
                  >
                    + Add
                  </button>
                </div>
              </div>

              {/* Related To (Screenshot 1: dropdown) */}
              <div className="grid grid-cols-3 items-center pt-1">
                <label className="text-[12.5px] text-slate-600">Related To</label>
                <div className="col-span-2 relative">
                  <select
                    value={relatedType}
                    onChange={(e) => setRelatedType(e.target.value as MeetingRelatedType)}
                    className="w-full pr-8 py-1.5 border-b border-slate-300 rounded-none text-[13px] text-slate-800 bg-transparent focus:outline-none focus:border-[#1976d2] appearance-none cursor-pointer"
                  >
                    <option value="Lead">Lead</option>
                    <option value="Contact">Contact</option>
                    <option value="Deal">Deal</option>
                    <option value="Others">Others</option>
                    <option value="None">None</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-1 top-2.5 pointer-events-none" />
                </div>
              </div>

              {/* Related Lookup / Name (Screenshot 1) */}
              {relatedType !== "None" && (
                <div className="grid grid-cols-3 items-center pt-1">
                  <label className="text-[12.5px] text-slate-600">{relatedType}</label>
                  <div className="col-span-2 relative z-30">
                    <ZohoRelatedEntitySearch
                      entityType={relatedType}
                      value={relatedName}
                      selectedId={selectedRelatedId}
                      onChange={(name, id) => {
                        setRelatedName(name);
                        if (id) {
                          setSelectedRelatedId(id);
                        } else {
                          setSelectedRelatedId("");
                        }
                        if (name && addRelatedAsParticipant && !participants.includes(name)) {
                          setParticipants((prev) => [...prev, name]);
                        }
                      }}
                      placeholder={`Search or enter ${relatedType} name...`}
                    />
                  </div>
                </div>
              )}

              {/* Add [Name] as participant checkbox (Screenshot 1) */}
              {relatedName && (
                <div className="grid grid-cols-3 items-center">
                  <div />
                  <div className="col-span-2 flex items-center gap-2 pt-0.5">
                    <input
                      type="checkbox"
                      id="addAsParticipant"
                      checked={addRelatedAsParticipant}
                      onChange={(e) => setAddRelatedAsParticipant(e.target.checked)}
                      className="w-3.5 h-3.5 rounded border-slate-300 text-[#1976d2] focus:ring-[#1976d2]"
                    />
                    <label htmlFor="addAsParticipant" className="text-[12px] text-slate-600 select-none">
                      Add {relatedName} as a participant
                    </label>
                  </div>
                </div>
              )}

              {/* Repeat (Screenshot 1: "None ✏️") */}
              <div className="grid grid-cols-3 items-center pt-1">
                <label className="text-[12.5px] text-slate-600">Repeat</label>
                <div className="col-span-2 flex items-center justify-between py-1.5 border-b border-slate-200">
                  <span className="text-[12.5px] text-slate-700">{repeatType}</span>
                  <button
                    type="button"
                    onClick={() => setSubView("repeat")}
                    title="Configure repeat"
                    className="p-1 text-slate-400 hover:text-[#1976d2] transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Participants Reminder (Screenshot 2) */}
              <div className="grid grid-cols-3 items-center pt-1">
                <label className="text-[12.5px] text-slate-600">
                  Participants Reminder
                </label>
                <div className="col-span-2 relative">
                  <select
                    value={reminder}
                    onChange={(e) => setReminder(e.target.value as MeetingReminderOption)}
                    className="w-full pr-8 py-1.5 border-b border-slate-300 rounded-none text-[13px] text-slate-800 bg-transparent focus:outline-none focus:border-[#1976d2] appearance-none cursor-pointer"
                  >
                    {MEETING_REMINDER_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-1 top-2.5 pointer-events-none" />
                </div>
              </div>

              {/* Description / Agenda (shown in More Details) */}
              {showMoreDetails && (
                <div className="space-y-1 pt-1">
                  <label className="block text-[12.5px] text-slate-600">
                    Description / Agenda
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Enter meeting agenda, discussion topics, or notes..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded text-[12.5px] focus:outline-none focus:border-[#1976d2] resize-none"
                  />
                </div>
              )}

            </div>

            {/* Footer matching Screenshot 1 */}
            <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-slate-50/50">
              <button
                type="button"
                onClick={() => setShowMoreDetails(!showMoreDetails)}
                className="text-[#1976d2] hover:text-blue-700 text-[12.5px] font-medium transition-colors cursor-pointer"
              >
                {showMoreDetails ? "Hide details" : "Add more details"}
              </button>

              <div className="flex items-center gap-2">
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
                  Save
                </button>
              </div>
            </div>
          </form>
        )}

      </div>
    </div>
  );
}

