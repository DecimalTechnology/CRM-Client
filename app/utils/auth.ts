export interface AuthUser {
  id?: string;
  _id?: string;
  name?: string;
  email?: string;
  role?: string;
  isSuperAdmin?: boolean;
  isGlobalAdmin?: boolean;
  permissions?: Record<string, boolean> | string[];
  [key: string]: any;
}

export function isGlobalAdmin(user: AuthUser | null | undefined): boolean {
  if (!user) return false;
  if (user.isSuperAdmin === true || user.isGlobalAdmin === true) return true;
  const role = String(user.role || "").toUpperCase().trim();
  return (
    role === "SUPER_ADMIN" ||
    role === "GLOBAL_ADMIN" ||
    role === "ADMIN" ||
    role === "SUPERADMIN"
  );
}

export function isSubAdmin(user: AuthUser | null | undefined): boolean {
  if (!user) return false;
  const role = String(user.role || "").toUpperCase().trim();
  return role === "SUB_ADMIN" || role === "SUBADMIN" || user.isSubAdmin === true;
}

export function isLeadOwnedByUser(
  lead: { leadOwner?: string; leadOwnerId?: string; leadOwnerEmail?: string } | null | undefined,
  user: AuthUser | null | undefined
): boolean {
  if (!lead || !user) return false;

  const userName = (user.name || "").trim().toLowerCase();
  const userEmail = (user.email || "").trim().toLowerCase();
  const userId = String(user.id || user._id || "").trim();

  const leadOwnerName = (lead.leadOwner || "").trim().toLowerCase();
  const leadOwnerId = String(lead.leadOwnerId || "").trim();
  const leadOwnerEmail = (lead.leadOwnerEmail || "").trim().toLowerCase();

  // Match by direct name
  if (userName && leadOwnerName === userName) return true;

  // Match by user ID / ObjectId
  if (userId && (leadOwnerId === userId || leadOwnerName === userId.toLowerCase())) return true;

  // Match by email
  if (userEmail && (leadOwnerEmail === userEmail || leadOwnerName === userEmail)) return true;

  // Match by partial name (e.g. "Monisha" in "Monisha Rahul")
  if (
    userName &&
    leadOwnerName &&
    (leadOwnerName.includes(userName) || userName.includes(leadOwnerName))
  ) {
    return true;
  }

  return false;
}

export function saveAuthSession(token: string, user: AuthUser) {
  if (typeof window === "undefined") return;

  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user));

  // Cookie expiration: 30 days
  const maxAge = 30 * 24 * 60 * 60;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  const roleStr = isGlobalAdmin(user) ? "GLOBAL_ADMIN" : "SUB_ADMIN";

  document.cookie = `token=${token}; path=/; max-age=${maxAge}; SameSite=Lax${secure}`;
  document.cookie = `role=${roleStr}; path=/; max-age=${maxAge}; SameSite=Lax${secure}`;
  document.cookie = `user=${encodeURIComponent(
    JSON.stringify(user)
  )}; path=/; max-age=${maxAge}; SameSite=Lax${secure}`;
}

export function clearAuthSession() {
  if (typeof window === "undefined") return;

  localStorage.removeItem("token");
  localStorage.removeItem("user");

  document.cookie = "token=; path=/; max-age=0; SameSite=Lax";
  document.cookie = "role=; path=/; max-age=0; SameSite=Lax";
  document.cookie = "user=; path=/; max-age=0; SameSite=Lax";
}

export function getCurrentUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = localStorage.getItem("user");
    if (stored) return JSON.parse(stored);

    // Fallback to cookie
    const userCookie = document.cookie
      .split("; ")
      .find((row) => row.startsWith("user="))
      ?.split("=")[1];

    if (userCookie) {
      return JSON.parse(decodeURIComponent(userCookie));
    }
  } catch (e) {
    console.error("Error reading auth session:", e);
  }
  return null;
}

export function getCurrentToken(): string | null {
  if (typeof window === "undefined") return null;
  return (
    localStorage.getItem("token") ||
    document.cookie
      .split("; ")
      .find((row) => row.startsWith("token="))
      ?.split("=")[1] ||
    null
  );
}
