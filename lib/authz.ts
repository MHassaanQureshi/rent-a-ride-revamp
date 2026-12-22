import { getServerSession } from "next-auth";
import { authOptions } from "./auth";
import { apiError, isValidObjectId } from "./api";

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: "user" | "provider";
}

export async function getSessionUser(): Promise<AuthenticatedUser | null> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !isValidObjectId(session.user.id)) {
    return null;
  }
  return {
    id: session.user.id,
    name: session.user.name || "",
    email: session.user.email || "",
    role: session.user.role === "provider" ? "provider" : "user",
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
  return { user, response: null };
}
