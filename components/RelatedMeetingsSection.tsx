"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Calendar,
  Clock,
  Plus,
  Loader2,
  Video,
  MapPin,
  CheckCircle2,
  XCircle,
  MoreVertical,
  Trash2,
  Users,
  Repeat,
  Bell,
  Check,
  X,
} from "lucide-react";
import {
  MeetingClientItem,
  getRelatedMeetings,
  updateMeetingStatus,
  deleteMeeting,
} from "../app/api/client/meetings";
import {
  STATUS_CONFIG,
  type MeetingStatus,
} from "../app/api/client/meetingConstants";
import ZohoCreateMeetingModal from "./ZohoCreateMeetingModal";

interface RelatedMeetingsSectionProps {
  relatedType: "Lead" | "Contact" | "Deal";
  relatedId: string;
  recordTitle?: string;
}

export default function RelatedMeetingsSection({
  relatedType,
  relatedId,
  recordTitle = "",
}: RelatedMeetingsSectionProps) {
  const [meetings, setMeetings] = useState<MeetingClientItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);

  // Status update modal state
  const [statusModalMeeting, setStatusModalMeeting] = useState<MeetingClientItem | null>(null);
  const [targetStatus, setTargetStatus] = useState<MeetingStatus>("Completed");
  const [outcomeNotes, setOutcomeNotes] = useState<string>("");
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<boolean>(false);

  const loadMeetings = useCallback(async () => {
    if (!relatedId) return;
    setIsLoading(true);
    try {
      const data = await getRelatedMeetings(relatedType, relatedId);
      setMeetings(data || []);
    } catch (err) {
      console.error("Failed to load related meetings:", err);
    } finally {
      setIsLoading(false);
    }
  }, [relatedType, relatedId]);

  useEffect(() => {
    loadMeetings();
  }, [loadMeetings]);

  const handleStatusChangeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusModalMeeting) return;

    setIsUpdatingStatus(true);
    try {
      await updateMeetingStatus(statusModalMeeting.id || statusModalMeeting._id, targetStatus, outcomeNotes.trim());
      setStatusModalMeeting(null);
      setOutcomeNotes("");
      loadMeetings();
    } catch (err: any) {
      console.error("Failed to update meeting status:", err);
      alert(err?.message || "Failed to update meeting status");
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleDeleteMeeting = async (meetingId: string) => {
    if (!window.confirm("Are you sure you want to delete this meeting?")) return;
    try {
      await deleteMeeting(meetingId);
      loadMeetings();
    } catch (err: any) {
      console.error("Failed to delete meeting:", err);
      alert(err?.message || "Failed to delete meeting");
    }
  };

  const formatMeetingTime = (from: string, to: string, allDay?: boolean) => {
    if (allDay) {
      return `${new Date(from).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })} (All day)`;
    }

    const fromDate = new Date(from);
    const toDate = new Date(to);

    const dateStr = fromDate.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

    const timeStart = fromDate.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });

    const timeEnd = toDate.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });

    return `${dateStr}, ${timeStart} - ${timeEnd}`;
  };

  return (
    <div className="mt-8 pt-6 border-t border-slate-200">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#1976d2] flex items-center justify-center">
            <Video className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-[15px] font-semibold text-slate-800">Meetings</h3>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">
                {meetings.length}
              </span>
            </div>
            <p className="text-[12px] text-slate-500">
              Scheduled discussions, product demos, and client meetings
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsCreateOpen(true)}
          className="px-3 py-1.5 rounded bg-[#1976d2] hover:bg-[#1565c0] text-white text-[12.5px] font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Schedule Meeting</span>
        </button>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="py-8 text-center text-slate-400">
          <Loader2 className="w-5 h-5 animate-spin mx-auto text-[#1976d2] mb-1" />
          <span className="text-xs">Loading meetings...</span>
        </div>
      ) : meetings.length === 0 ? (
        <div className="p-6 rounded-lg border border-dashed border-slate-300 text-center text-slate-500 bg-slate-50/50">
          <p className="text-[13px] font-medium text-slate-700">
            No meetings scheduled yet for this {relatedType.toLowerCase()}
          </p>
          <p className="text-[11.5px] text-slate-400 mt-1">
            Click &quot;Schedule Meeting&quot; above to set up a meeting or call.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-left text-[12px] border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold text-[10.5px] uppercase tracking-wider">
                <th className="py-2.5 px-3">Title & Location</th>
                <th className="py-2.5 px-3">Host</th>
                <th className="py-2.5 px-3">Date & Time</th>
                <th className="py-2.5 px-3">Participants</th>
                <th className="py-2.5 px-3">Repeat / Reminder</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {meetings.map((meeting) => {
                const statusStyle = STATUS_CONFIG[meeting.status] || STATUS_CONFIG.Scheduled;
                const mId = meeting.id || meeting._id;

                return (
                  <tr key={mId} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-3">
                      <div className="font-medium text-slate-800 text-[12.5px]">
                        {meeting.title}
                      </div>
                      {meeting.location ? (
                        <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-0.5">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          <span>{meeting.location}</span>
                        </div>
                      ) : (
                        <div className="text-[11px] text-slate-400 mt-0.5">Online Meeting</div>
                      )}
                      {meeting.description && (
                        <p className="text-[11px] text-slate-500 mt-1 line-clamp-1 italic">
                          &quot;{meeting.description}&quot;
                        </p>
                      )}
                    </td>

                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1.5">
                        <div className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-bold flex items-center justify-center">
                          {meeting.host?.name ? meeting.host.name.charAt(0) : "H"}
                        </div>
                        <span className="text-[12px] text-slate-700 font-medium">
                          {meeting.host?.name || meeting.hostName || "Host"}
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 text-slate-700 font-medium text-[12px]">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>{formatMeetingTime(meeting.from, meeting.to, meeting.allDay)}</span>
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      {meeting.participants && meeting.participants.length > 0 ? (
                        <div className="flex flex-wrap gap-1 max-w-[180px]">
                          {meeting.participants.map((p, idx) => (
                            <span
                              key={idx}
                              className="inline-block bg-slate-100 text-slate-700 text-[10.5px] px-1.5 py-0.5 rounded"
                            >
                              {p}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400">None</span>
                      )}
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="space-y-0.5">
                        {meeting.repeat && meeting.repeat !== "None" && (
                          <div className="flex items-center gap-1 text-[11px] text-indigo-600 font-medium">
                            <Repeat className="w-3 h-3" />
                            <span>{meeting.repeat}</span>
                          </div>
                        )}
                        {meeting.reminder && meeting.reminder !== "None" && (
                          <div className="flex items-center gap-1 text-[11px] text-amber-600">
                            <Bell className="w-3 h-3" />
                            <span>{meeting.reminder}</span>
                          </div>
                        )}
                        {(!meeting.repeat || meeting.repeat === "None") &&
                          (!meeting.reminder || meeting.reminder === "None") && (
                            <span className="text-[11px] text-slate-400">No recurrence</span>
                          )}
                      </div>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${statusStyle.badge}`}
                      >
                        {meeting.status}
                      </span>
                    </td>

                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        {meeting.status === "Scheduled" && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setStatusModalMeeting(meeting);
                                setTargetStatus("Completed");
                                setOutcomeNotes("");
                              }}
                              title="Mark as Completed"
                              className="px-2 py-1 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-medium text-[11px] flex items-center gap-1 transition-colors"
                            >
                              <Check className="w-3 h-3" />
                              <span>Complete</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setStatusModalMeeting(meeting);
                                setTargetStatus("Cancelled");
                                setOutcomeNotes("");
                              }}
                              title="Cancel Meeting"
                              className="px-2 py-1 rounded bg-slate-100 text-slate-600 hover:bg-slate-200 font-medium text-[11px] flex items-center gap-1 transition-colors"
                            >
                              <X className="w-3 h-3" />
                              <span>Cancel</span>
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          onClick={() => handleDeleteMeeting(mId)}
                          title="Delete Meeting"
                          className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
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

      {/* Zoho Create Meeting Modal */}
      <ZohoCreateMeetingModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onMeetingCreated={() => {
          loadMeetings();
        }}
        prefillRelatedType={relatedType}
        prefillRelatedId={relatedId}
        prefillRelatedName={recordTitle}
      />

      {/* Status Update Modal (Complete / Cancel) */}
      {statusModalMeeting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-lg shadow-xl border border-slate-200 max-w-md w-full overflow-hidden p-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h4 className="text-[14px] font-semibold text-slate-800">
                Mark Meeting as {targetStatus}
              </h4>
              <button
                type="button"
                onClick={() => setStatusModalMeeting(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleStatusChangeSubmit} className="pt-4 space-y-3">
              <div>
                <p className="text-[12.5px] text-slate-600 mb-1">
                  Meeting: <span className="font-semibold text-slate-800">{statusModalMeeting.title}</span>
                </p>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-slate-600 mb-1">
                  {targetStatus === "Completed" ? "Meeting Outcome / Discussion Notes" : "Cancellation Reason"}
                </label>
                <textarea
                  rows={3}
                  value={outcomeNotes}
                  onChange={(e) => setOutcomeNotes(e.target.value)}
                  placeholder={
                    targetStatus === "Completed"
                      ? "Enter what was discussed, next steps, client feedback..."
                      : "Enter reason for cancellation..."
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded text-[12.5px] focus:outline-none focus:border-[#1976d2] resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStatusModalMeeting(null)}
                  className="px-4 py-1.5 border border-slate-300 rounded text-[12.5px] text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingStatus}
                  className={`px-4 py-1.5 rounded text-[12.5px] font-medium text-white flex items-center gap-1.5 ${
                    targetStatus === "Completed"
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-slate-700 hover:bg-slate-800"
                  }`}
                >
                  {isUpdatingStatus && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Confirm
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

