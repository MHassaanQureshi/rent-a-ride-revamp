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

export async function getSessionUser(): Promise<AuthenticatedUser | null> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !isValidObjectId(session.user.id)) {
    return null;
  }
  const role = session.user.role === "provider" ||
    session.user.role === "admin" ||
    session.user.role === "superadmin"
    ? session.user.role
    : "user";
  return {
    id: session.user.id,
    name: session.user.name || "",
    email: session.user.email || "",
    role,
  };
}

export async function requireSession() {
  const user = await getSessionUser();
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
