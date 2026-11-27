import React from "react";
import { cookies } from "next/headers";
import LeadsClient from "@/components/LeadsClient";
import { getLeads, LeadQueryParams } from "@/app/api/server/leads";
import { isGlobalAdmin, isLeadOwnedByUser, AuthUser } from "@/app/utils/auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Leads - Decimal CRM",
  description: "Manage leads, pipeline, server-side filtering, and lead assignment.",
};

interface LeadsPageProps {
  searchParams: Promise<{
    page?: string;
    limit?: string;
    search?: string;
    status?: string;
    leadStatus?: string;
    leadOwner?: string;
    owner?: string;
    leadSource?: string;
    source?: string;
    industry?: string;
    tab?: string;
    sortBy?: string;
    sortOrder?: string;
  }>;
}

export default async function LeadsPage({ searchParams }: LeadsPageProps) {
  // In Next.js 15+, searchParams must be awaited
  const resolvedParams = await searchParams;

  // Retrieve current user and role from session cookies
  let currentUser: AuthUser | null = null;
  let isSuperAdmin = false;

  try {
    const cookieStore = await cookies();
    const userCookie = cookieStore.get("user")?.value;
    const roleCookie = cookieStore.get("role")?.value;

    if (userCookie) {
      currentUser = JSON.parse(decodeURIComponent(userCookie));
    }

    if (roleCookie === "GLOBAL_ADMIN" || isGlobalAdmin(currentUser)) {
      isSuperAdmin = true;
    }
  } catch {
    // Continue with defaults if cookies are unavailable
  }

  // Determine leadOwner parameter:
  // - Main Admin can see all leads ("all") or pick any owner
  // - Sub-Admins can ONLY see their own assigned leads
  const isSubAdminUser = !isSuperAdmin && currentUser;
  const subAdminOwnerIdentifier = currentUser?.name || currentUser?.id || "my-leads";

  const effectiveLeadOwner = isSubAdminUser
    ? subAdminOwnerIdentifier
    : (resolvedParams?.leadOwner || resolvedParams?.owner || "all");

  const queryParams: LeadQueryParams = {
    page: resolvedParams?.page || "1",
    limit: resolvedParams?.limit || "20",
    search: resolvedParams?.search || "",
    status: resolvedParams?.status || resolvedParams?.leadStatus || "all",
    leadOwner: effectiveLeadOwner,
    leadSource: resolvedParams?.leadSource || resolvedParams?.source || "all",
    industry: resolvedParams?.industry || "all",
    tab: resolvedParams?.tab || "all",
    sortBy: resolvedParams?.sortBy || "createdAt",
    sortOrder: resolvedParams?.sortOrder || "desc",
  };

  // Server-side call to Node.js server API
  const leadsResponse = await getLeads(queryParams);

  // Additional defense-in-depth security layer:
  // For sub-admins, strictly filter records to only their assigned leads
  if (isSubAdminUser) {
    leadsResponse.leads = leadsResponse.leads.filter((lead) =>
      isLeadOwnedByUser(lead, currentUser)
    );
    leadsResponse.totalRecords = leadsResponse.leads.length;
    leadsResponse.totalPages = Math.max(
      1,
      Math.ceil(leadsResponse.totalRecords / parseInt(String(queryParams.limit || 20), 10))
    );
  }

  return (
    <LeadsClient
      initialData={leadsResponse}
      initialFilters={queryParams}
    />
  );
}
