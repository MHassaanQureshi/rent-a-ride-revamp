import Notification from "@/models/notification";
import { connectDataBase } from "@/lib/db";

export async function createNotification(
  userId: string,
  type: string,
  title: string,
  body = "",
  link = "",
  bookingId?: string
) {
  await connectDataBase();
  await Notification.create({
    user_id: userId,
    type,
    title,
    body,
    link,
    ...(bookingId ? { booking_id: bookingId } : {}),
  });

  const webhook = process.env.NOTIFY_WEBHOOK_URL;
  if (webhook) {
    try {
      await fetch(webhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, type, title, body, link, bookingId }),
        signal: AbortSignal.timeout(5000),
      });
    } catch {
      // In-app notification remains authoritative if an optional webhook fails.
    }
  }
}
