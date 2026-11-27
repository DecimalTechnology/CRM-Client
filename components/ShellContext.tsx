"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { usePathname } from "next/navigation";

interface ShellContextType {
  title: string;
  subtitle: string;
  setPageMeta: (meta: { title?: string; subtitle?: string }) => void;
  isInsideShell: boolean;
}

export function getTitleFromPathname(pathname: string): string {
  if (!pathname) return "Action Desk";
  if (pathname.startsWith("/smart-suggestions")) return "Action Desk";
  if (pathname.startsWith("/dashboard")) return "Dashboard";
  if (pathname.startsWith("/leads/create")) return "Create Lead";
  if (pathname.startsWith("/leads/")) return "Lead Details";
  if (pathname.startsWith("/leads")) return "Leads";
  if (pathname.startsWith("/contacts")) return "Contacts";
  if (pathname.startsWith("/tasks")) return "Tasks & Follow-ups";
  if (pathname.startsWith("/task-management")) return "Task Management (1-3-5)";
  if (pathname.startsWith("/meetings")) return "Meetings";
  if (pathname.startsWith("/calls")) return "Calls";
  if (pathname.startsWith("/sales-forecast")) return "Sales Target & Forecast";
  if (pathname.startsWith("/profit")) return "Profit Analytics";
  if (pathname.startsWith("/sub-admins")) return "Sub-Admins";
  return "Action Desk";
}

const ShellContext = createContext<ShellContextType>({
  title: "",
  subtitle: "",
  setPageMeta: () => {},
  isInsideShell: false,
});

export function useShell() {
  return useContext(ShellContext);
}

export function ShellProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [customTitle, setCustomTitle] = useState<string>("");
  const [customSubtitle, setCustomSubtitle] = useState<string>("");

  // When pathname changes, reset custom title so the default route title applies unless overridden
  useEffect(() => {
    setCustomTitle("");
    setCustomSubtitle("");
  }, [pathname]);

  const activeTitle = customTitle || getTitleFromPathname(pathname || "");
  const activeSubtitle = customSubtitle;

  const setPageMeta = ({ title, subtitle }: { title?: string; subtitle?: string }) => {
    if (title !== undefined) setCustomTitle(title);
    if (subtitle !== undefined) setCustomSubtitle(subtitle);
  };

  return (
    <ShellContext.Provider
      value={{
        title: activeTitle,
        subtitle: activeSubtitle,
        setPageMeta,
        isInsideShell: true,
      }}
    >
      {children}
    </ShellContext.Provider>
  );
}
