"use client";

import React, { useState, useEffect } from "react";
import {
  User,
  ChevronDown,
  Loader2,
  Trash2,
  Check,
  Send,
  MessageSquare,
  ArrowUpDown,
} from "lucide-react";
import {
  LeadNote,
  getLeadNotesClient,
  addLeadNoteClient,
  deleteLeadNoteClient,
} from "../app/api/client/leads";
import { getCurrentUser } from "../app/utils/auth";

interface LeadNotesSectionProps {
  leadId: string;
  leadName: string;
  initialNotes?: LeadNote[];
  onNotesUpdated?: (notes: LeadNote[]) => void;
  className?: string;
}

// Relative time formatting helper matching "18 hrs. ago"
function formatTimeAgo(dateInput: string | Date | undefined): string {
  if (!dateInput) return "Just now";
  const date = new Date(dateInput);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return "Just now";
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes} min${diffInMinutes > 1 ? "s" : ""}. ago`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours} hr${diffInHours > 1 ? "s" : ""}. ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 30) return `${diffInDays} day${diffInDays > 1 ? "s" : ""}. ago`;
  const diffInMonths = Math.floor(diffInDays / 30);
  if (diffInMonths < 12) return `${diffInMonths} mo${diffInMonths > 1 ? "s" : ""}. ago`;
  return `${Math.floor(diffInDays / 365)} yr${Math.floor(diffInDays / 365) > 1 ? "s" : ""}. ago`;
}

export default function LeadNotesSection({
  leadId,
  leadName,
  initialNotes,
  onNotesUpdated,
  className = "",
}: LeadNotesSectionProps) {
  const [notes, setNotes] = useState<LeadNote[]>(initialNotes || []);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [newNoteText, setNewNoteText] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [sortOrder, setSortOrder] = useState<"recent_last" | "recent_first">("recent_last");
  const [showSortMenu, setShowSortMenu] = useState(false);

  // Fetch notes on mount if not provided or when leadId changes
  useEffect(() => {
    if (leadId) {
      if (initialNotes && initialNotes.length > 0) {
        setNotes(initialNotes);
      } else {
        setLoading(true);
        getLeadNotesClient(leadId)
          .then((fetched) => {
            setNotes(fetched);
            if (onNotesUpdated) onNotesUpdated(fetched);
          })
          .catch((err) => console.error("Error loading lead notes:", err))
          .finally(() => setLoading(false));
      }
    }
  }, [leadId, initialNotes]);

  const handleAddNote = async () => {
    const text = newNoteText.trim();
    if (!text || !leadId || submitting) return;

    try {
      setSubmitting(true);
      const currentUser = getCurrentUser();
      const authorName = currentUser?.name || currentUser?.email || "Super Admin";

      const res = await addLeadNoteClient(leadId, text, authorName);
      let updated: LeadNote[];
      if (res.notes && res.notes.length > 0) {
        updated = res.notes;
      } else if (res.note) {
        updated = [...notes, res.note];
      } else {
        updated = [
          ...notes,
          {
            _id: String(Date.now()),
            content: text,
            authorName,
            createdAt: new Date().toISOString(),
          },
        ];
      }

      setNotes(updated);
      setNewNoteText("");
      setIsFocused(false);
      if (onNotesUpdated) onNotesUpdated(updated);
    } catch (err) {
      console.error("Failed to add note:", err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteNote = async (noteId?: string) => {
    if (!noteId || !leadId) return;
    try {
      await deleteLeadNoteClient(leadId, noteId);
      const updated = notes.filter((n) => (n._id || n.id) !== noteId);
      setNotes(updated);
      if (onNotesUpdated) onNotesUpdated(updated);
    } catch (err) {
      console.error("Failed to delete note:", err);
    }
  };

  // Sort notes based on selected sortOrder
  const sortedNotes = [...notes].sort((a, b) => {
    const timeA = new Date(a.createdAt || 0).getTime();
    const timeB = new Date(b.createdAt || 0).getTime();
    return sortOrder === "recent_last" ? timeA - timeB : timeB - timeA;
  });

  return (
    <div
      className={`bg-white border border-slate-200/90 rounded-lg shadow-2xs overflow-hidden ${className}`}
    >
      {/* Header: Notes title + Recent Last Dropdown */}
      <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
        <h3 className="text-[15px] font-semibold text-slate-800 tracking-tight">
          Notes
        </h3>

        {/* Sort dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowSortMenu(!showSortMenu)}
            className="px-2.5 py-1 bg-white hover:bg-slate-50 border border-slate-300 rounded text-slate-700 text-xs font-normal flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
          >
            <span>{sortOrder === "recent_last" ? "Recent Last" : "Recent First"}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
          </button>

          {showSortMenu && (
            <div
              className="absolute right-0 mt-1 w-36 bg-white border border-slate-200 rounded-md shadow-lg py-1 z-20 animate-scaleUp text-xs"
              onMouseLeave={() => setShowSortMenu(false)}
            >
              <button
                type="button"
                onClick={() => {
                  setSortOrder("recent_last");
                  setShowSortMenu(false);
                }}
                className={`w-full text-left px-3 py-1.5 hover:bg-slate-50 flex items-center justify-between cursor-pointer ${
                  sortOrder === "recent_last" ? "font-semibold text-[#1976d2] bg-blue-50/50" : "text-slate-700"
                }`}
              >
                <span>Recent Last</span>
                {sortOrder === "recent_last" && <Check className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSortOrder("recent_first");
                  setShowSortMenu(false);
                }}
                className={`w-full text-left px-3 py-1.5 hover:bg-slate-50 flex items-center justify-between cursor-pointer ${
                  sortOrder === "recent_first" ? "font-semibold text-[#1976d2] bg-blue-50/50" : "text-slate-700"
                }`}
              >
                <span>Recent First</span>
                {sortOrder === "recent_first" && <Check className="w-3.5 h-3.5" />}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Notes List & Add Note Container */}
      <div className="p-5 space-y-4">
        {loading ? (
          <div className="py-8 text-center text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#1976d2]" />
            <p className="text-xs">Loading notes...</p>
          </div>
        ) : sortedNotes.length === 0 ? (
          <div className="py-6 text-center text-slate-400">
            <MessageSquare className="w-6 h-6 mx-auto mb-1 text-slate-300 stroke-[1.5]" />
            <p className="text-xs text-slate-500">No notes yet for this lead.</p>
            <p className="text-[11px] text-slate-400">Add the first conversation or follow-up note below.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {sortedNotes.map((note) => {
              const noteKey = note._id || note.id || `${note.createdAt}-${note.content.slice(0, 10)}`;

              return (
                <div key={noteKey} className="group flex items-start gap-3">
                  {/* Avatar Icon */}
                  <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200/90 flex items-center justify-center text-slate-400 shrink-0 mt-0.5">
                    <User className="w-4 h-4 text-slate-400" />
                  </div>

                  {/* Note Content */}
                  <div className="flex-1 min-w-0">
                    {/* Header line matching exact screenshot */}
                    <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-slate-500 font-normal">
                      <span className="font-semibold text-slate-800">
                        {note.authorName || "Team Member"}
                      </span>
                      <span className="text-slate-300">•</span>
                      <span className="text-slate-500">
                        Lead -{" "}
                        <span className="text-[#1976d2] font-medium hover:underline cursor-pointer">
                          {leadName}
                        </span>
                      </span>
                      <span className="text-slate-300">•</span>
                      <span className="text-slate-500">Add Note</span>
                      <span className="text-slate-300">•</span>
                      <span className="text-slate-400">
                        {formatTimeAgo(note.createdAt)}
                      </span>

                      {/* Delete button on hover */}
                      <button
                        type="button"
                        onClick={() => handleDeleteNote(note._id || note.id)}
                        title="Delete note"
                        className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-600 transition-opacity p-0.5 ml-auto cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Note Bubble Card matching exact screenshot */}
                    <div className="mt-1.5 px-4 py-2.5 rounded-xl border border-slate-200/90 bg-white text-slate-800 text-[13px] leading-relaxed shadow-2xs whitespace-pre-wrap">
                      {note.content}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Input Row: Avatar + Add a note input */}
        <div className="pt-2 flex items-start gap-3">
          {/* Avatar Icon */}
          <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200/90 flex items-center justify-center text-slate-400 shrink-0 mt-0.5">
            <User className="w-4 h-4 text-slate-400" />
          </div>

          {/* Interactive input box matching screenshot */}
          <div className="flex-1 min-w-0">
            <div
              className={`relative bg-white border rounded-lg transition-all shadow-2xs ${
                isFocused || newNoteText.trim().length > 0
                  ? "border-[#1976d2] ring-2 ring-blue-500/10"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <textarea
                rows={isFocused || newNoteText.trim().length > 0 ? 3 : 1}
                placeholder="Add a note"
                value={newNoteText}
                onChange={(e) => setNewNoteText(e.target.value)}
                onFocus={() => setIsFocused(true)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && newNoteText.trim().length > 0) {
                    e.preventDefault();
                    handleAddNote();
                  }
                }}
                className="w-full px-3.5 py-2 text-[13px] text-slate-800 placeholder:text-slate-400 bg-transparent focus:outline-none resize-none leading-relaxed"
              />

              {/* Action Buttons when focused or text is typed */}
              {(isFocused || newNoteText.trim().length > 0) && (
                <div className="px-3 pb-2.5 pt-1 flex items-center justify-between border-t border-slate-100">
                  <span className="text-[11px] text-slate-400">
                    Press <kbd className="px-1 py-0.5 bg-slate-100 border border-slate-200 rounded text-[10px]">Enter</kbd> to save, <kbd className="px-1 py-0.5 bg-slate-100 border border-slate-200 rounded text-[10px]">Shift+Enter</kbd> for newline
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setNewNoteText("");
                        setIsFocused(false);
                      }}
                      disabled={submitting}
                      className="px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-100 rounded transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleAddNote}
                      disabled={!newNoteText.trim() || submitting}
                      className="px-3.5 py-1 bg-[#1976d2] hover:bg-[#1565c0] text-white rounded text-xs font-medium transition-colors shadow-2xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin" />
                          <span>Saving...</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-3 h-3" />
                          <span>Save Note</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
