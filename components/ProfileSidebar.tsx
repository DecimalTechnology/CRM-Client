"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  X,
  User,
  ShieldCheck,
  Mail,
  Calendar,
  CheckCircle2,
  Clock,
  Briefcase,
  Layers,
  LogOut,
  Edit2,
  KeyRound,
  Lock,
  ChevronRight,
  ExternalLink,
  Loader2,
  AlertCircle,
  Sparkles,
  Check,
  Shield,
  Activity,
} from "lucide-react";
import {
  getCurrentUser,
  isGlobalAdmin,
  clearAuthSession,
  saveAuthSession,
  getCurrentToken,
  AuthUser,
} from "../app/utils/auth";
import {
  getAdminProfileClient,
  updateAdminProfileClient,
  AdminProfileStats,
} from "../app/api/client/profile";

interface ProfileSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ProfileSidebar({ isOpen, onClose }: ProfileSidebarProps) {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => getCurrentUser());
  const isAdmin = isGlobalAdmin(currentUser);

  // Active View Tab inside Profile Drawer
  const [activeTab, setActiveTab] = useState<"overview" | "edit" | "security">("overview");

  // Live Stats & Profile
  const [stats, setStats] = useState<AdminProfileStats>({
    assignedLeadsCount: 0,
    openTasksCount: 0,
    completedTasksCount: 0,
    openDealsCount: 0,
    wonDealsCount: 0,
  });
  const [profileData, setProfileData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Edit Form State
  const [name, setName] = useState<string>("");
  const [currentPassword, setCurrentPassword] = useState<string>("");
  const [newPassword, setNewPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<{ message: string; type: "success" | "error" } | null>(null);

  // Fetch full live profile data when opened
  const loadProfile = useCallback(async () => {
    setIsLoading(true);
    setStatusMsg(null);
    try {
      const res = await getAdminProfileClient();
      if (res && res.admin) {
        setProfileData(res.admin);
        setName(res.admin.name || "");
        if (res.stats) {
          setStats(res.stats);
        }
      }
    } catch (err: any) {
      console.error("Failed to load profile:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      loadProfile();
      setCurrentUser(getCurrentUser());
    }
  }, [isOpen, loadProfile]);

  // Handle ESC key press to close sidebar
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleLogout = () => {
    clearAuthSession();
    onClose();
    router.push("/login");
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);

    if (newPassword && newPassword !== confirmPassword) {
      setStatusMsg({ message: "New passwords do not match", type: "error" });
      return;
    }

    if (newPassword && newPassword.length < 5) {
      setStatusMsg({ message: "Password must be at least 5 characters long", type: "error" });
      return;
    }

    setIsSaving(true);
    try {
      const res = await updateAdminProfileClient({
        name: name.trim(),
        currentPassword: currentPassword || undefined,
        newPassword: newPassword || undefined,
      });

      setStatusMsg({ message: res.message || "Profile updated successfully!", type: "success" });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      // Update current user in local session
      if (res.admin) {
        setProfileData(res.admin);
        const token = getCurrentToken();
        if (token) {
          saveAuthSession(token, {
            ...currentUser,
            name: res.admin.name,
            email: res.admin.email,
          });
        }
        setCurrentUser(getCurrentUser());
      }

      setTimeout(() => {
        setStatusMsg(null);
        setActiveTab("overview");
      }, 1500);
    } catch (err: any) {
      setStatusMsg({ message: err?.message || "Failed to update profile", type: "error" });
    } finally {
      setIsSaving(false);
    }
  };

  const displayName = profileData?.name || currentUser?.name || "Admin User";
  const displayEmail = profileData?.email || currentUser?.email || "admin@decimal.com";
  const initials = displayName
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const joinedDate = profileData?.createdAt
    ? new Date(profileData.createdAt).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Active Member";

  return (
    <div className="fixed inset-0 z-50 overflow-hidden select-none animate-in fade-in duration-200">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Slide-over Right Panel */}
      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl border-l border-slate-200 flex flex-col animate-in slide-in-from-right duration-200">
          
          {/* 1. Header */}
          <div className="h-14 px-5 bg-[#141f36] text-white flex items-center justify-between border-b border-[#1b2944] shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-blue-600/30 border border-blue-400/40 flex items-center justify-center text-blue-300">
                <User className="w-4 h-4" />
              </div>
              <h2 className="text-sm font-semibold tracking-tight text-white">
                Admin Profile & Account
              </h2>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              title="Close Profile"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 2. Scrollable Content Area */}
          <div className="flex-1 overflow-y-auto bg-slate-50/50">
            
            {/* User Hero Identity Card */}
            <div className="p-5 bg-gradient-to-b from-[#141f36] to-[#1c2b48] text-white shadow-xs">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 text-white font-bold text-lg flex items-center justify-center uppercase ring-4 ring-white/10 shadow-md shrink-0">
                  {initials || <User className="w-7 h-7" />}
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-bold text-white truncate">
                    {displayName}
                  </h3>
                  <p className="text-xs text-slate-300 truncate flex items-center gap-1.5 mt-0.5">
                    <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{displayEmail}</span>
                  </p>

                  <div className="flex items-center gap-2 mt-2.5 flex-wrap">
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
                        isAdmin
                          ? "bg-purple-900/70 text-purple-200 border border-purple-500/30"
                          : "bg-blue-900/70 text-blue-200 border border-blue-500/30"
                      }`}
                    >
                      {isAdmin ? (
                        <ShieldCheck className="w-3 h-3 text-purple-300" />
                      ) : (
                        <User className="w-3 h-3 text-blue-300" />
                      )}
                      <span>{isAdmin ? "Global Admin" : "Sub-Admin"}</span>
                    </span>

                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-950/80 text-emerald-300 border border-emerald-500/30 inline-flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      <span>Active</span>
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Metrics Cards */}
            <div className="p-4 grid grid-cols-2 gap-2.5 bg-white border-b border-slate-200">
              <Link
                href="/tasks?tab=all"
                onClick={onClose}
                className="p-3 rounded-lg border border-slate-200 hover:border-blue-400 hover:bg-blue-50/30 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between text-slate-500 text-xs">
                  <span>Open Tasks</span>
                  <Clock className="w-3.5 h-3.5 text-amber-500 group-hover:scale-110 transition-transform" />
                </div>
                <p className="text-lg font-bold text-slate-900 mt-1">
                  {stats.openTasksCount}
                </p>
                <span className="text-[10px] text-blue-600 font-medium flex items-center gap-0.5 mt-0.5">
                  View Tasks <ChevronRight className="w-2.5 h-2.5" />
                </span>
              </Link>

              <Link
                href="/tasks?tab=completed"
                onClick={onClose}
                className="p-3 rounded-lg border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/30 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between text-slate-500 text-xs">
                  <span>Completed</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 group-hover:scale-110 transition-transform" />
                </div>
                <p className="text-lg font-bold text-emerald-700 mt-1">
                  {stats.completedTasksCount}
                </p>
                <span className="text-[10px] text-emerald-600 font-medium flex items-center gap-0.5 mt-0.5">
                  View Completed <ChevronRight className="w-2.5 h-2.5" />
                </span>
              </Link>

              <Link
                href="/leads"
                onClick={onClose}
                className="p-3 rounded-lg border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/30 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between text-slate-500 text-xs">
                  <span>Assigned Leads</span>
                  <Layers className="w-3.5 h-3.5 text-indigo-500 group-hover:scale-110 transition-transform" />
                </div>
                <p className="text-lg font-bold text-slate-900 mt-1">
                  {stats.assignedLeadsCount}
                </p>
                <span className="text-[10px] text-indigo-600 font-medium flex items-center gap-0.5 mt-0.5">
                  Browse Leads <ChevronRight className="w-2.5 h-2.5" />
                </span>
              </Link>

              <Link
                href="/sales-forecast"
                onClick={onClose}
                className="p-3 rounded-lg border border-slate-200 hover:border-purple-400 hover:bg-purple-50/30 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between text-slate-500 text-xs">
                  <span>Won Deals</span>
                  <Briefcase className="w-3.5 h-3.5 text-purple-500 group-hover:scale-110 transition-transform" />
                </div>
                <p className="text-lg font-bold text-purple-700 mt-1">
                  {stats.wonDealsCount}
                </p>
                <span className="text-[10px] text-purple-600 font-medium flex items-center gap-0.5 mt-0.5">
                  Sales Forecast <ChevronRight className="w-2.5 h-2.5" />
                </span>
              </Link>
            </div>

            {/* Navigation Tabs inside Drawer */}
            <div className="px-4 pt-3 border-b border-slate-200 bg-white flex items-center gap-4 text-xs font-medium">
              <button
                onClick={() => {
                  setActiveTab("overview");
                  setStatusMsg(null);
                }}
                className={`pb-2.5 border-b-2 transition-colors cursor-pointer ${
                  activeTab === "overview"
                    ? "border-[#1976d2] text-[#1976d2] font-semibold"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                Overview
              </button>
              <button
                onClick={() => {
                  setActiveTab("edit");
                  setStatusMsg(null);
                }}
                className={`pb-2.5 border-b-2 transition-colors cursor-pointer ${
                  activeTab === "edit"
                    ? "border-[#1976d2] text-[#1976d2] font-semibold"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                Edit Profile
              </button>
              <button
                onClick={() => {
                  setActiveTab("security");
                  setStatusMsg(null);
                }}
                className={`pb-2.5 border-b-2 transition-colors cursor-pointer ${
                  activeTab === "security"
                    ? "border-[#1976d2] text-[#1976d2] font-semibold"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                Security & Password
              </button>
            </div>

            {/* Notification alert */}
            {statusMsg && (
              <div
                className={`m-4 p-3 rounded-lg text-xs flex items-center gap-2 ${
                  statusMsg.type === "success"
                    ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
                    : "bg-red-50 border border-red-200 text-red-800"
                }`}
              >
                {statusMsg.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                )}
                <span>{statusMsg.message}</span>
              </div>
            )}

            {/* TAB 1: OVERVIEW */}
            {activeTab === "overview" && (
              <div className="p-4 space-y-4">
                {/* Account Details Box */}
                <div className="bg-white p-3.5 rounded-lg border border-slate-200 space-y-2 text-xs">
                  <h4 className="font-semibold text-slate-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-blue-600" />
                    Account & Role Information
                  </h4>

                  <div className="divide-y divide-slate-100 pt-1">
                    <div className="py-2 flex items-center justify-between">
                      <span className="text-slate-500">Account Type</span>
                      <strong className="text-slate-800 font-medium">
                        {isAdmin ? "Global Administrator" : "Sub-Administrator"}
                      </strong>
                    </div>

                    <div className="py-2 flex items-center justify-between">
                      <span className="text-slate-500">System Role</span>
                      <span className="font-mono text-[11px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-700">
                        {profileData?.role || currentUser?.role || "sub_admin"}
                      </span>
                    </div>

                    <div className="py-2 flex items-center justify-between">
                      <span className="text-slate-500">Organization</span>
                      <span className="text-slate-800 font-medium">Decimal CRM</span>
                    </div>

                    <div className="py-2 flex items-center justify-between">
                      <span className="text-slate-500">Member Since</span>
                      <span className="text-slate-600 flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        {joinedDate}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Permissions Breakdown */}
                <div className="bg-white p-3.5 rounded-lg border border-slate-200 space-y-2 text-xs">
                  <h4 className="font-semibold text-slate-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-emerald-600" />
                    Active Permissions
                  </h4>

                  <div className="space-y-1.5 pt-1">
                    {isAdmin ? (
                      <>
                        <div className="flex items-center gap-2 text-slate-700">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>Full CRM System Administration</span>
                        </div>
                        <div className="flex items-center gap-2 text-slate-700">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>Sub-Admin Account Creation & Access Management</span>
                        </div>
                        <div className="flex items-center gap-2 text-slate-700">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>Company-Wide Sales Targets & Forecast Overview</span>
                        </div>
                        <div className="flex items-center gap-2 text-slate-700">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>Task Creation, Reassignment & Audit Trail</span>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex items-center gap-2 text-slate-700">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>Manage Assigned Leads & Contacts</span>
                        </div>
                        <div className="flex items-center gap-2 text-slate-700">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>Create & Update Opportunities (Deals)</span>
                        </div>
                        <div className="flex items-center gap-2 text-slate-700">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>Execute & Complete Assigned Tasks & Follow-ups</span>
                        </div>
                        <div className="flex items-center gap-2 text-slate-700">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>View Personal Sales Forecast & Performance</span>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Quick Navigation Shortcuts */}
                <div className="bg-white p-3.5 rounded-lg border border-slate-200 space-y-1 text-xs">
                  <h4 className="font-semibold text-slate-900 uppercase tracking-wider text-[11px] mb-2">
                    Quick Navigation
                  </h4>

                  <Link
                    href="/tasks"
                    onClick={onClose}
                    className="flex items-center justify-between p-2 rounded hover:bg-slate-50 text-slate-700 transition-colors"
                  >
                    <span>Tasks & Follow-ups</span>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                  </Link>

                  <Link
                    href="/leads"
                    onClick={onClose}
                    className="flex items-center justify-between p-2 rounded hover:bg-slate-50 text-slate-700 transition-colors"
                  >
                    <span>Leads Management</span>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                  </Link>

                  <Link
                    href="/sales-forecast"
                    onClick={onClose}
                    className="flex items-center justify-between p-2 rounded hover:bg-slate-50 text-slate-700 transition-colors"
                  >
                    <span>Sales Target & Forecast</span>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                  </Link>

                  <Link
                    href="/profit"
                    onClick={onClose}
                    className="flex items-center justify-between p-2 rounded hover:bg-slate-50 text-slate-700 transition-colors"
                  >
                    <span>Profit Analytics</span>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                  </Link>

                  {isAdmin && (
                    <Link
                      href="/sub-admins"
                      onClick={onClose}
                      className="flex items-center justify-between p-2 rounded hover:bg-slate-50 text-slate-700 transition-colors"
                    >
                      <span>Sub-Admins & Permissions</span>
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                    </Link>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: EDIT PROFILE */}
            {activeTab === "edit" && (
              <form onSubmit={handleSaveProfile} className="p-4 space-y-4 text-xs">
                <div className="bg-white p-4 rounded-lg border border-slate-200 space-y-3">
                  <h4 className="font-semibold text-slate-900 text-xs">
                    Update Profile Details
                  </h4>

                  <div>
                    <label className="block text-slate-700 font-medium mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. John Doe"
                      className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-medium mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      disabled
                      value={displayEmail}
                      className="w-full px-3 py-2 rounded-md border border-slate-200 bg-slate-100 text-slate-500 text-xs cursor-not-allowed"
                    />
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      Email address is managed by organization admin.
                    </span>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="px-4 py-2 rounded-md bg-[#1976d2] hover:bg-blue-700 text-white font-medium text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>Save Changes</span>
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* TAB 3: SECURITY & PASSWORD */}
            {activeTab === "security" && (
              <form onSubmit={handleSaveProfile} className="p-4 space-y-4 text-xs">
                <div className="bg-white p-4 rounded-lg border border-slate-200 space-y-3">
                  <h4 className="font-semibold text-slate-900 text-xs flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-blue-600" />
                    Change Account Password
                  </h4>

                  <div>
                    <label className="block text-slate-700 font-medium mb-1">
                      Current Password <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="password"
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Enter current password"
                      className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-medium mb-1">
                      New Password <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 5 characters"
                      className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-medium mb-1">
                      Confirm New Password <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat new password"
                      className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={isSaving || !currentPassword || !newPassword}
                      className="px-4 py-2 rounded-md bg-[#1976d2] hover:bg-blue-700 text-white font-medium text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>Update Password</span>
                    </button>
                  </div>
                </div>
              </form>
            )}

          </div>

          {/* 3. Footer: Sign Out & Version Info */}
          <div className="p-4 bg-white border-t border-slate-200 shrink-0 space-y-3">
            <button
              onClick={handleLogout}
              className="w-full py-2 px-3 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out of Decimal CRM</span>
            </button>

            <div className="text-center text-[10.5px] text-slate-400">
              Decimal CRM &bull; v1.0.0 &bull; Connected securely
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

