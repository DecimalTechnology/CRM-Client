"use client";

import React, { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import Sidebar from "./Sidebar";
import Header from "./Header";
import TaskNotificationPopup from "./TaskNotificationPopup";
import ProfileSidebar from "./ProfileSidebar";
import { ShellProvider } from "./ShellContext";
import { getCurrentToken } from "../app/utils/auth";

export default function AppLayoutClient({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const isAuthPage = pathname === "/login";

  useEffect(() => {
    if (!isAuthPage) {
      const token = getCurrentToken();
      if (!token) {
        router.push("/login");
      }
    }

    const handleOpenProfile = () => setProfileOpen(true);
    window.addEventListener("open-profile-sidebar", handleOpenProfile);
    return () => window.removeEventListener("open-profile-sidebar", handleOpenProfile);
  }, [isAuthPage, router]);

  if (isAuthPage) {
    return <>{children}</>;
  }

  return (
    <ShellProvider>
      <div className="min-h-screen bg-[#f4f5f8] flex font-sans text-slate-800">
        {/* Persistent Zoho CRM Dark Navy Sidebar - NEVER unmounts during navigation */}
        <Sidebar
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          onOpenProfile={() => setProfileOpen(true)}
        />

        {/* Main layout container */}
        <div className="flex-1 flex flex-col min-w-0">
          <TaskNotificationPopup />
          <ProfileSidebar
            isOpen={profileOpen}
            onClose={() => setProfileOpen(false)}
          />
          {/* Persistent Clean Top Header */}
          <Header
            onOpenMobileMenu={() => setMobileOpen(true)}
            onOpenProfile={() => setProfileOpen(true)}
          />

          {/* Page Content: Only this section updates when navigating */}
          <main className="flex-1 p-2.5 sm:p-4 md:p-6 overflow-y-auto min-w-0">
            {children}
          </main>
        </div>
      </div>
    </ShellProvider>
  );
}
