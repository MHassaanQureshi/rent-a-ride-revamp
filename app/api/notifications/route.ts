import { NextResponse } from "next/server";
import { requireSession } from "@/lib/authz";
import { connectDataBase } from "@/lib/db";
import Notification from "@/models/notification";
import { handleApiError } from "@/lib/api";

export async function GET() {
  try {
    const { user, response } = await requireSession();
    if (response || !user) return response!;
    await connectDataBase();
    const notifications = await Notification.find({ user_id: user.id }).sort({ createdAt: -1 }).limit(50).lean();
    return NextResponse.json(notifications.map((item: any) => ({
      _id: item._id.toString(),
      type: item.type,
      title: item.title,
      body: item.body,
      link: item.link,
      booking_id: item.booking_id?.toString(),
      read: Boolean(item.read),
      createdAt: item.createdAt,
    })));
  } catch (error) {
    return handleApiError(error, "GET /api/notifications");
  }
}
