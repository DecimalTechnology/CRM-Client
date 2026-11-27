"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Phone,
  PhoneCall,
  PhoneIncoming,
  PhoneOutgoing,
  Clock,
  Calendar,
  Plus,
  Loader2,
  Trash2,
  Check,
  X,
  ChevronDown,
  User,
  Tag,
  CheckCircle2,
} from "lucide-react";
import {
  CallClientItem,
  getRelatedCalls,
  updateCallStatus,
  deleteCall,
} from "../app/api/client/calls";
import {
  STATUS_CONFIG,
  CALL_RESULTS,
  type CallStatus,
} from "../app/api/client/callConstants";
import ZohoCallModal from "./ZohoCallModal";

interface RelatedCallsSectionProps {
  relatedType: "Lead" | "Contact" | "Deal";
  relatedId: string;
  recordTitle?: string;
}

export default function RelatedCallsSection({
  relatedType,
  relatedId,
  recordTitle = "",
}: RelatedCallsSectionProps) {
  const [calls, setCalls] = useState<CallClientItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"schedule" | "log">("schedule");
  const [actionMenuOpen, setActionMenuOpen] = useState(false);

  // Complete Call dialog state
  const [completeCallItem, setCompleteCallItem] = useState<CallClientItem | null>(null);
  const [durationMins, setDurationMins] = useState(2);
  const [durationSecs, setDurationSecs] = useState(0);
  const [callResult, setCallResult] = useState("Interested");
  const [completionNotes, setCompletionNotes] = useState("");
  const [isSubmittingComplete, setIsSubmittingComplete] = useState(false);

  const loadCalls = useCallback(async () => {
    if (!relatedId) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const data = await getRelatedCalls(relatedType, relatedId);
      setCalls(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to load related calls:", err);
      setCalls([]);
    } finally {
      setIsLoading(false);
    }
  }, [relatedType, relatedId]);

  useEffect(() => {
    loadCalls();
  }, [loadCalls]);

  const handleOpenModal = (mode: "schedule" | "log") => {
    setModalMode(mode);
    setIsModalOpen(true);
    setActionMenuOpen(false);
  };

  const handleCompleteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!completeCallItem) return;

    setIsSubmittingComplete(true);
    try {
      const callId = completeCallItem.id || completeCallItem._id;
      await updateCallStatus(callId, "Completed", {
        callDurationMinutes: durationMins,
        callDurationSeconds: durationSecs,
        callResult,
        notes: completionNotes.trim() || undefined,
      });
      setCompleteCallItem(null);
      setCompletionNotes("");
      loadCalls();
    } catch (err: any) {
      alert(err?.message || "Failed to complete call");
    } finally {
      setIsSubmittingComplete(false);
    }
  };

  const handleDeleteCall = async (callId: string) => {
    if (!window.confirm("Are you sure you want to delete this call record?")) return;
    try {
      await deleteCall(callId);
      loadCalls();
    } catch (err: any) {
      alert(err?.message || "Failed to delete call");
    }
  };

  const formatDuration = (mins?: number, secs?: number, totalSecs?: number) => {
    const total = totalSecs ?? ((mins || 0) * 60 + (secs || 0));
    if (!total || total === 0) return "-";
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}m ${s > 0 ? `${s}s` : ""}`;
  };

  const formatCallDate = (dateStr?: string) => {
    if (!dateStr) return "-";
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr || "-";
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="mt-8 pt-6 border-t border-slate-200">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <Phone className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-[15px] font-semibold text-slate-800">Calls</h3>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">
                {calls.length}
              </span>
            </div>
            <p className="text-[12px] text-slate-500">
              Scheduled customer calls, outbound follow-ups, and logged conversations
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="relative flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleOpenModal("schedule")}
            className="px-3 py-1.5 rounded bg-[#1976d2] hover:bg-[#1565c0] text-white text-[12.5px] font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs transition-colors"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Schedule a Call</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenModal("log")}
            className="px-3 py-1.5 rounded bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-[12.5px] font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs transition-colors"
          >
            <PhoneCall className="w-3.5 h-3.5 text-emerald-600" />
            <span>Log a Call</span>
          </button>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="py-8 text-center text-slate-400">
          <Loader2 className="w-5 h-5 animate-spin mx-auto text-[#1976d2] mb-1" />
          <span className="text-xs">Loading calls...</span>
        </div>
      ) : calls.length === 0 ? (
        <div className="p-6 rounded-lg border border-dashed border-slate-300 text-center text-slate-500 bg-slate-50/50">
          <p className="text-[13px] font-medium text-slate-700">
            No calls recorded yet for this {relatedType.toLowerCase()}
          </p>
          <p className="text-[11.5px] text-slate-400 mt-1">
            Click &quot;Schedule a Call&quot; or &quot;Log a Call&quot; above to track touchpoints.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-left text-[12px] border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold text-[10.5px] uppercase tracking-wider">
                <th className="py-2.5 px-3">Subject & Purpose</th>
                <th className="py-2.5 px-3">Type</th>
                <th className="py-2.5 px-3">Call Owner</th>
                <th className="py-2.5 px-3">Call Time</th>
                <th className="py-2.5 px-3">Duration</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {calls.map((call) => {
                const statusStyle =
                  (call.callStatus && STATUS_CONFIG[call.callStatus]) || {
                    label: call.callStatus || "Scheduled",
                    badge: "bg-blue-50 text-blue-700 border-blue-200",
                    border: "border-blue-500",
                    bg: "bg-blue-50",
                    text: "text-blue-700",
                  };
                const cId = call.id || call._id;
                const ownerName =
                  typeof call.callOwner === "object"
                    ? call.callOwner?.name
                    : call.callOwnerName || call.callOwner || "Owner";

                return (
                  <tr key={cId} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-3">
                      <div className="font-medium text-slate-800 text-[12.5px]">
                        {call.subject}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        {call.callPurpose && (
                          <span className="text-[11px] font-medium text-blue-600 bg-blue-50 px-1.5 py-0.2 rounded">
                            {call.callPurpose}
                          </span>
                        )}
                        {call.callResult && (
                          <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded">
                            Result: {call.callResult}
                          </span>
                        )}
                      </div>
                      {call.notes && (
                        <p className="text-[11px] text-slate-500 mt-1 line-clamp-1 italic">
                          &quot;{call.notes}&quot;
                        </p>
                      )}
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-slate-700">
                        {call.callType === "Inbound" ? (
                          <PhoneIncoming className="w-3.5 h-3.5 text-blue-500" />
                        ) : (
                          <PhoneOutgoing className="w-3.5 h-3.5 text-emerald-600" />
                        )}
                        <span>{call.callType}</span>
                      </span>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <div className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-bold flex items-center justify-center">
                          {ownerName ? ownerName.charAt(0).toUpperCase() : "O"}
                        </div>
                        <span className="text-[12px] text-slate-700 font-medium">
                          {ownerName}
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap text-slate-700 font-medium text-[12px]">
                      {formatCallDate(call.callStartTime)}
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap text-slate-600 font-medium text-[12px]">
                      {formatDuration(
                        call.callDurationMinutes,
                        call.callDurationSeconds,
                        call.callDuration
                      )}
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${statusStyle.badge}`}
                      >
                        {call.callStatus}
                      </span>
                    </td>

                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        {call.callStatus === "Scheduled" && (
                          <button
                            type="button"
                            onClick={() => {
                              setCompleteCallItem(call);
                              setDurationMins(2);
                              setDurationSecs(0);
                              setCallResult("Interested");
                              setCompletionNotes("");
                            }}
                            title="Complete and Log Call Outcome"
                            className="px-2 py-1 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-medium text-[11px] flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <Check className="w-3 h-3" />
                            <span>Log Outcome</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleDeleteCall(cId)}
                          title="Delete Call Record"
                          className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Zoho Call Modal */}
      <ZohoCallModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        mode={modalMode}
        onCallSaved={() => loadCalls()}
        prefillCallFor={relatedType}
        prefillRelatedId={relatedId}
        prefillRelatedName={recordTitle}
      />

      {/* Log Call Outcome Dialog for Scheduled Call */}
      {completeCallItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-lg shadow-xl border border-slate-200 max-w-md w-full overflow-hidden p-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h4 className="text-[14px] font-semibold text-slate-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Log Call Outcome
              </h4>
              <button
                type="button"
                onClick={() => setCompleteCallItem(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCompleteSubmit} className="pt-4 space-y-3.5">
              <div>
                <p className="text-[12.5px] text-slate-600">
                  Call:{" "}
                  <span className="font-semibold text-slate-800">
                    {completeCallItem.subject}
                  </span>
                </p>
              </div>

              {/* Call Duration */}
              <div>
                <label className="block text-[12px] font-medium text-slate-600 mb-1">
                  Call Duration
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    value={durationMins}
                    onChange={(e) =>
                      setDurationMins(parseInt(e.target.value, 10) || 0)
                    }
                    className="w-16 px-2 py-1 border border-slate-200 rounded text-[12.5px] text-center"
                  />
                  <span className="text-[12px] text-slate-500">minutes</span>
                  <input
                    type="number"
                    min="0"
                    max="59"
                    value={durationSecs}
                    onChange={(e) =>
                      setDurationSecs(parseInt(e.target.value, 10) || 0)
                    }
                    className="w-16 px-2 py-1 border border-slate-200 rounded text-[12.5px] text-center"
                  />
                  <span className="text-[12px] text-slate-500">seconds</span>
                </div>
              </div>

              {/* Call Result */}
              <div>
                <label className="block text-[12px] font-medium text-slate-600 mb-1">
                  Call Result
                </label>
                <select
                  value={callResult}
                  onChange={(e) => setCallResult(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded text-[12.5px] focus:outline-none focus:border-[#1976d2] bg-white cursor-pointer"
                >
                  {CALL_RESULTS.map((res) => (
                    <option key={res} value={res}>
                      {res}
                    </option>
                  ))}
                </select>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-[12px] font-medium text-slate-600 mb-1">
                  Discussion Notes & Next Action
                </label>
                <textarea
                  rows={3}
                  value={completionNotes}
                  onChange={(e) => setCompletionNotes(e.target.value)}
                  placeholder="Summary of discussion, client interest level, follow-up date..."
                  className="w-full px-3 py-2 border border-slate-200 rounded text-[12.5px] focus:outline-none focus:border-[#1976d2] resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCompleteCallItem(null)}
                  className="px-4 py-1.5 border border-slate-300 rounded text-[12.5px] text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingComplete}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[12.5px] font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingComplete && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  Mark Completed
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
