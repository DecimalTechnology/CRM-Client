import { Metadata } from "next";
import { getSubAdmins } from "../api/server/admin";
import SubAdminsClient from "@/components/SubAdminsClient";

export const metadata: Metadata = {
  title: "User Admins - Sales & Growth CRM",
  description: "Manage sub-admin credentials, status, and permissions.",
};

// Force dynamic server-side rendering
export const dynamic = "force-dynamic";

export default async function SubAdminsPage() {
  // Server-side fetch for sub-admins to enable SSR and instant loading
  const res = await getSubAdmins();
  const initialSubAdmins = Array.isArray(res)
    ? res
    : res?.subAdmins || res?.data || res?.users || [];

  return <SubAdminsClient initialSubAdmins={initialSubAdmins} />;
}
