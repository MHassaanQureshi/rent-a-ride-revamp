import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/authz";
import { connectDataBase } from "@/lib/db";
import Notification from "@/models/notification";
import { apiError, handleApiError, isValidObjectId, readJson } from "@/lib/api";

export async function POST(request: NextRequest) {
  try {
    const { user, response } = await requireSession();
    if (response || !user) return response!;
    const raw = await readJson(request) as { id?: string } | null;
    await connectDataBase();
    if (raw?.id && (typeof raw.id !== "string" || !isValidObjectId(raw.id))) {
      return apiError("INVALID_ID", "Invalid notification ID.", 400);
    }
    if (raw?.id) {
      await Notification.updateOne({ _id: raw.id, user_id: user.id }, { $set: { read: true } });
    } else {
      await Notification.updateMany({ user_id: user.id, read: false }, { $set: { read: true } });
    }
    return NextResponse.json({ message: "Notifications updated." });
  } catch (error) {
    return handleApiError(error, "POST /api/notifications/read");
  }
}
