"use client";

import React, { useEffect, useState } from "react";
import {
  Menu,
  Search,
  Plus,
  LogOut,
  User,
} from "lucide-react";
import {
  getCurrentUser,
  isGlobalAdmin,
  clearAuthSession,
  AuthUser,
} from "../app/utils/auth";
import { useRouter } from "next/navigation";
import { useShell } from "./ShellContext";

interface HeaderProps {
  onOpenMobileMenu?: () => void;
  onOpenProfile?: () => void;
  title?: string;
  subtitle?: string;
}

export default function Header({
  onOpenMobileMenu,
  onOpenProfile,
  title,
}: HeaderProps) {
  const router = useRouter();
  const { title: shellTitle } = useShell();
  const [user, setUser] = useState<AuthUser | null>(() => getCurrentUser());

  const displayTitle = title || shellTitle || "Action Desk";

  useEffect(() => {
    setUser(getCurrentUser());
  }, []);

  const isAdmin = isGlobalAdmin(user);

  const handleLogout = () => {
    clearAuthSession();
    router.push("/login");
  };

  return (
    <header className="h-12 w-full bg-white border-b border-slate-200 px-3 sm:px-6 flex items-center justify-between sticky top-0 z-20 font-sans select-none">
      
      {/* Left: Module Title & Mobile Toggle */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        {onOpenMobileMenu && (
          <button
            onClick={onOpenMobileMenu}
            aria-label="Open Navigation Menu"
            className="lg:hidden p-1.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <h1 className="text-[15px] sm:text-[17px] font-semibold text-slate-900 tracking-tight truncate">
          {displayTitle}
        </h1>
      </div>

      {/* Right: Search box + Quick Add + User Profile */}
      <div className="flex items-center gap-3">
        {/* Search records box */}
        <div className="relative w-56 sm:w-64 hidden sm:block">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search records"
            className="w-full bg-[#f1f3f6] hover:bg-[#ebedf1] focus:bg-white border border-transparent focus:border-blue-500 rounded text-[12.5px] text-slate-800 placeholder:text-slate-400 pl-8 pr-2.5 py-1 focus:outline-none transition-colors"
          />
        </div>

        {/* Quick Add "+" Button */}
        <button
          onClick={() => router.push("/leads/create")}
          title="Create Lead"
          className="w-6.5 h-6.5 rounded bg-[#ebf3ff] hover:bg-[#dbe9fe] text-[#1976d2] border border-[#cbe0ff] flex items-center justify-center font-bold transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
        </button>

        {/* User Profile Avatar & Sign Out */}
        <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200">
          <button
            onClick={onOpenProfile}
            type="button"
            title={`${user?.name || user?.email} - Profile`}
            className="w-7 h-7 rounded-full bg-[#1976d2] hover:bg-blue-700 text-white font-semibold text-[11px] flex items-center justify-center uppercase cursor-pointer select-none transition-all hover:scale-105 shadow-xs"
          >
            {user?.name ? user.name.slice(0, 2) : <User className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={handleLogout}
            title="Sign Out"
            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>

      </div>

    </header>
  );
}
