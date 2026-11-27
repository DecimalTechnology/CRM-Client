"use client";

import React, { useEffect } from "react";
import { useShell } from "./ShellContext";

interface DashboardShellProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  isLoading?: boolean;
}

export default function DashboardShell({
  children,
  title,
  subtitle,
  isLoading = false,
}: DashboardShellProps) {
  const { isInsideShell, setPageMeta } = useShell();

  useEffect(() => {
    if (isInsideShell && (title || subtitle)) {
      setPageMeta({ title, subtitle });
    }
  }, [isInsideShell, title, subtitle, setPageMeta]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return <>{children}</>;
}
