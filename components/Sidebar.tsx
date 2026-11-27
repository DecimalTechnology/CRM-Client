"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Compass,
  ShieldCheck,
  ChevronDown,
  LogOut,
  X,
  Sidebar as SidebarIcon,
  User,
  Users,
  TrendingUp,
  CheckSquare,
  CircleDollarSign,
  Video,
  PhoneCall,
  ListTodo,
  Sparkles,
} from "lucide-react";
import {
  getCurrentUser,
  isGlobalAdmin,
  clearAuthSession,
  AuthUser,
} from "../app/utils/auth";
import { getActionableTaskCount } from "../app/api/client/tasks";
import { getSmartSuggestionsCount } from "../app/api/client/smartSuggestions";

interface SidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  onOpenProfile?: () => void;
}

export default function Sidebar({
  mobileOpen = false,
  onCloseMobile,
  onOpenProfile,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(() => getCurrentUser());
  const [taskCount, setTaskCount] = useState<number>(0);
  const [smartSuggestionCount, setSmartSuggestionCount] = useState<number>(0);
  const [criticalSuggestionCount, setCriticalSuggestionCount] = useState<number>(0);

  useEffect(() => {
    setUser(getCurrentUser());

    const fetchTaskCount = async () => {
      try {
        const res = await getActionableTaskCount();
        setTaskCount(res.count || 0);
      } catch (err) {
        // Silently catch
      }
    };

    const fetchSmartSuggestionsCount = async () => {
      try {
        const res = await getSmartSuggestionsCount();
        setSmartSuggestionCount(res.count || 0);
        setCriticalSuggestionCount(res.criticalCount || 0);
      } catch (err) {
        // Silently catch
      }
    };

    fetchTaskCount();
    fetchSmartSuggestionsCount();

    const handleRefresh = () => fetchTaskCount();
    const handleSmartRefresh = () => fetchSmartSuggestionsCount();

    window.addEventListener("task-notification-refresh", handleRefresh);
    window.addEventListener("smart-suggestions-refresh", handleSmartRefresh);
    return () => {
      window.removeEventListener("task-notification-refresh", handleRefresh);
      window.removeEventListener("smart-suggestions-refresh", handleSmartRefresh);
    };
  }, []);

  const handleLogout = () => {
    clearAuthSession();
    router.push("/login");
  };

  const isAdmin = isGlobalAdmin(user);

  const navItems = [
    {
      name: "Action Desk",
      href: "/smart-suggestions",
      icon: Sparkles,
      show: true,
      badge: smartSuggestionCount > 0 ? String(smartSuggestionCount) : undefined,
      badgeClassName:
        criticalSuggestionCount > 0
          ? "bg-rose-900/70 text-rose-300 border border-rose-500/40 animate-pulse"
          : "bg-indigo-900/70 text-indigo-300 border border-indigo-500/30",
    },
    {
      name: "Dashboard",
      href: "/dashboard",
      icon: LayoutDashboard,
      show: true,
    },
    {
      name: "Leads",
      href: "/leads",
      icon: Compass,
      show: true,
    },
    {
      name: "Contacts",
      href: "/contacts",
      icon: Users,
      show: true,
    },
    {
      name: "Tasks & Follow-ups",
      href: "/tasks",
      icon: CheckSquare,
      show: true,
      badge: taskCount > 0 ? String(taskCount) : undefined,
      badgeClassName: isAdmin ? "bg-amber-900/60 text-amber-300" : "bg-blue-900/60 text-blue-300",
    },
    {
      name: "Task Management",
      href: "/task-management",
      icon: ListTodo,
      show: true,
      badge: "1-3-5",
      badgeClassName: "bg-emerald-900/70 text-emerald-300 border border-emerald-500/30",
    },
    {
      name: "Meetings",
      href: "/meetings",
      icon: Video,
      show: true,
    },
    {
      name: "Calls",
      href: "/calls",
      icon: PhoneCall,
      show: true,
    },
    {
      name: "Sales Target & Forecast",
      href: "/sales-forecast",
      icon: TrendingUp,
      show: true,
    },
    {
      name: "Profit Analytics",
      href: "/profit",
      icon: CircleDollarSign,
      show: true,
    },
    {
      name: "Sub-Admins",
      href: "/sub-admins",
      icon: ShieldCheck,
      show: isAdmin,
      badge: "Admin",
      badgeClassName: "bg-blue-900/60 text-blue-300",
    },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#141f36] text-[#b8c5db] w-[210px] select-none font-sans border-r border-[#1e2d4a]">
      
      {/* 1. Zoho CRM Brand Header */}
      <div className="h-11 px-3 flex items-center justify-between border-b border-[#1b2944] bg-[#111c2e]">
        <div className="flex items-center gap-2 cursor-pointer hover:text-white transition-colors">
          <div className="h-5.5 w-5.5 rounded bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-xs">
            <svg
              className="w-3.5 h-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
            </svg>
          </div>
          <span className="font-semibold text-[13px] tracking-tight text-white flex items-center gap-1">
            Decimal CRM <ChevronDown className="w-3 h-3 text-slate-400" />
          </span>
        </div>

        <div className="flex items-center gap-0.5">
          <button
            title="Collapse Sidebar"
            className="p-1 rounded text-slate-400 hover:text-slate-200 hover:bg-[#1a2842] transition-colors cursor-pointer"
          >
            <SidebarIcon className="w-3.5 h-3.5" />
          </button>
          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="lg:hidden p-1 rounded text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* 2. Modules List: Leads and Sub-Admins */}
      <div className="flex-1 px-2.5 py-3 space-y-1 overflow-y-auto">
        <div className="px-2 pb-1 text-[10.5px] font-semibold text-slate-400 uppercase tracking-wider">
          Modules
        </div>

        {navItems
          .filter((item) => item.show)
          .map((item) => {
            const isActive = pathname.startsWith(item.href);
            const Icon = item.icon;

            return (
              <Link
                key={item.name}
                href={item.href}
                prefetch={true}
                onClick={onCloseMobile}
                className={`flex items-center justify-between px-2.5 py-1.5 rounded-md text-[12.5px] transition-colors cursor-pointer group ${
                  isActive
                    ? "bg-[#1f2e4d] text-white font-medium shadow-2xs"
                    : "text-[#b0c0d8] hover:bg-[#1a2842] hover:text-white font-normal"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon
                    className={`w-4 h-4 ${
                      isActive ? "text-[#60a5fa]" : "text-slate-400 group-hover:text-slate-300"
                    }`}
                  />
                  <span>{item.name}</span>
                </div>
                {item.badge && (
                  <span
                    className={`text-[9px] px-1.5 py-0.2 rounded font-semibold uppercase tracking-wider ${
                      item.badgeClassName || "bg-blue-900/60 text-blue-300"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
      </div>

      {/* 3. User Account & Sign Out */}
      <div className="p-2 border-t border-[#1b2944] bg-[#0f1726]">
        <div
          onClick={onOpenProfile}
          title="Click to view profile sidebar"
          className="flex items-center justify-between p-1.5 rounded hover:bg-[#152238] transition-colors cursor-pointer group"
        >
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-6.5 h-6.5 rounded-full bg-[#1976d2] group-hover:bg-blue-600 text-white font-bold text-[10.5px] flex items-center justify-center uppercase flex-shrink-0 transition-colors">
              {user?.name ? user.name.slice(0, 2) : <User className="w-3.5 h-3.5" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-medium text-slate-200 group-hover:text-white truncate transition-colors">
                {user?.name || user?.email?.split("@")[0] || "Admin"}
              </p>
              <span className="text-[10px] text-blue-400 font-normal">
                {isAdmin ? "Global Admin" : "Sub-Admin"}
              </span>
            </div>
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              handleLogout();
            }}
            title="Sign Out"
            className="p-1.5 rounded text-slate-400 hover:text-rose-400 hover:bg-[#1c2c48] transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block h-screen sticky top-0 z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
          />
          <div className="fixed inset-y-0 left-0 w-[210px] bg-[#141f36] shadow-2xl z-50">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
