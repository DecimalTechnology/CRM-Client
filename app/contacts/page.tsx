import React from "react";
import { cookies } from "next/headers";
import ContactsClient from "@/components/ContactsClient";
import { getContacts, ContactQueryParams } from "@/app/api/server/contacts";
import { isGlobalAdmin, isLeadOwnedByUser, AuthUser } from "@/app/utils/auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Contacts - Decimal CRM",
  description: "Manage business contacts, designations, lead conversions, and customer profiles.",
};

interface ContactsPageProps {
  searchParams: Promise<{
    page?: string;
    limit?: string;
    search?: string;
    contactType?: string;
    type?: string;
    contactOwner?: string;
    owner?: string;
    industry?: string;
    source?: string;
    leadSource?: string;
    company?: string;
    tab?: string;
    sortBy?: string;
    sortOrder?: string;
  }>;
}

export default async function ContactsPage({ searchParams }: ContactsPageProps) {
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

  // Determine owner filtering:
  // - Main Admin can see all contacts or filter by any owner
  // - Sub-Admins can ONLY see their assigned contacts
  const isSubAdminUser = !isSuperAdmin && currentUser;
  const subAdminOwnerIdentifier = currentUser?.name || currentUser?.id || "my-contacts";

  const effectiveOwner = isSubAdminUser
    ? subAdminOwnerIdentifier
    : (resolvedParams?.contactOwner || resolvedParams?.owner || "all");

  const queryParams: ContactQueryParams = {
    page: resolvedParams?.page || "1",
    limit: resolvedParams?.limit || "20",
    search: resolvedParams?.search || "",
    contactType: resolvedParams?.contactType || resolvedParams?.type || "all",
    contactOwner: effectiveOwner,
    industry: resolvedParams?.industry || "all",
    source: resolvedParams?.source || resolvedParams?.leadSource || "all",
    company: resolvedParams?.company || "",
    tab: resolvedParams?.tab || "all",
    sortBy: resolvedParams?.sortBy || "createdAt",
    sortOrder: resolvedParams?.sortOrder || "desc",
  };

  // Server-side call to Node.js server API
  const contactsResponse = await getContacts(queryParams);

  // Defense-in-depth security layer for sub-admins
  if (isSubAdminUser) {
    contactsResponse.contacts = contactsResponse.contacts.filter((c) =>
      isLeadOwnedByUser(
        { leadOwner: c.contactOwner, leadOwnerId: c.contactOwnerId },
        currentUser
      )
    );
    contactsResponse.totalRecords = contactsResponse.contacts.length;
    contactsResponse.totalPages = Math.max(
      1,
      Math.ceil(
        contactsResponse.totalRecords / parseInt(String(queryParams.limit || 20), 10)
      )
    );
  }

  return (
    <ContactsClient
      initialData={contactsResponse}
      initialFilters={queryParams}
    />
  );
}
