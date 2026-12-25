import { getServerSession } from "next-auth";
import { authOptions } from "./auth";
import { apiError, isValidObjectId } from "./api";
import { connectDataBase } from "./db";
import User from "@/models/user";

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: "user" | "provider" | "admin" | "superadmin";
}

type AccountRecord = {
  name?: string;
  email: string;
  role?: string;
  suspended?: boolean;
  passwordChangedAt?: Date;
};

/**
 * Checks the signed session against the live account, so a deleted or suspended user, a
 * changed role or a changed password takes effect at once instead of when the token expires.
 */
async function resolveSession(): Promise<{ user: AuthenticatedUser | null; suspended: boolean }> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !isValidObjectId(session.user.id)) return { user: null, suspended: false };
  await connectDataBase();
  const account = await User.findById(session.user.id)
    .select("name email role suspended passwordChangedAt")
    .lean<AccountRecord | null>();
  if (!account) return { user: null, suspended: false };
  if (account.passwordChangedAt && (session.authAt || 0) < new Date(account.passwordChangedAt).getTime()) {
    return { user: null, suspended: false };
  }
  if (account.suspended) return { user: null, suspended: true };
  const role = account.role === "provider" || account.role === "admin" || account.role === "superadmin"
    ? account.role
    : "user";
  return {
    user: { id: session.user.id, name: account.name || "", email: account.email, role },
    suspended: false,
  };
}

export async function getSessionUser(): Promise<AuthenticatedUser | null> {
  return (await resolveSession()).user;
}

export async function requireSession() {
  const { user, suspended } = await resolveSession();
  if (suspended) {
    return {
      user: null,
      response: apiError("ACCOUNT_SUSPENDED", "This account has been suspended.", 403),
    };
  }
  if (!user) {
    return {
      user: null,
      response: apiError("UNAUTHORIZED", "Please sign in to continue.", 401),
    };
  }
  return { user, response: null };
}

export async function requireProvider() {
  const { user, response } = await requireSession();
  if (response || !user) return { user: null, response };
  if (user.role !== "provider") {
    return {
      user: null,
      response: apiError("FORBIDDEN", "Only providers can perform this action.", 403),
    };
  }
  await connectDataBase();
  const provider = await User.findById(user.id)
    .select("providerApprovalStatus")
    .lean<{ providerApprovalStatus?: "unapproved" | "pending" | "approved" | "rejected" } | null>();
  const approvalStatus = provider?.providerApprovalStatus;
  if (approvalStatus === "pending" || approvalStatus === "rejected" || approvalStatus === "unapproved") {
    const message =
      approvalStatus === "rejected"
        ? "Your provider application was rejected. Please contact the Super Admin."
        : "Your provider account is waiting for Super Admin approval.";
    return {
      user: null,
      response: apiError("PROVIDER_NOT_APPROVED", message, 403),
    };
  }
  return { user, response: null };
}

export function isAdminEmail(email: string) {
  const admins = [
    process.env.SUPERADMIN_EMAIL || "",
    process.env.ADMIN_EMAILS || "",
  ].join(",")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return Boolean(email) && admins.includes(email.trim().toLowerCase());
}

export async function requireAdmin() {
  const { user, response } = await requireSession();
  if (response || !user) return { user: null, response };
  if (!isAdminEmail(user.email)) {
    return {
      user: null,
      response: apiError("FORBIDDEN", "Only admins can perform this action.", 403),
    };
  }
  return { user, response: null };
}

export function isSuperAdminEmail(email: string) {
  const configured =
    process.env.SUPERADMIN_EMAIL ||
    (process.env.ADMIN_EMAILS || "").split(",")[0] ||
    "";
  return Boolean(configured) &&
    email.trim().toLowerCase() === configured.trim().toLowerCase();
}

export async function requireSuperAdmin() {
  const { user, response } = await requireAdmin();
  if (response || !user) return { user: null, response };
  if (!isSuperAdminEmail(user.email)) {
    return {
      user: null,
      response: apiError("FORBIDDEN", "Only the Super Admin can perform this action.", 403),
    };
  }
  return { user, response: null };
}
