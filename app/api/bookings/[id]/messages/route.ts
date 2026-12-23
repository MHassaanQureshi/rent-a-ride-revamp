import { NextRequest, NextResponse } from "next/server";
import { apiError, checkRateLimit, getClientKey, formatZodErrors, handleApiError } from "@/lib/api";
import { requireSession } from "@/lib/authz";
import { loadBookingWithAccess } from "@/lib/queries";
import { bookingMessageSchema } from "@/lib/validation";
import Message from "@/models/message";
import { createNotification } from "@/lib/notify";
import { connectDataBase } from "@/lib/db";
import { normalizeBookingStatus, BOOKING_STATUSES } from "@/lib/constants";

function maskPrivateContact(text: string) {
  return text
    .replace(/[A-Z0-Z._%+-]+@[A-Z0-Z.-]+\.[A-Z]{2,}/gi, "[email hidden]")
    .replace(/(?:\+92|92|0)?[3][0-9]{9}/g, "[phone hidden]");
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { user, response } = await requireSession();
    if (response || !user) return response!;
    const { id } = await params;
    const { doc, isRenter, isProviderOwner, response: accessResponse } = await loadBookingWithAccess(id, user);
    if (accessResponse || !doc) return accessResponse!;
    if (!isRenter && !isProviderOwner) return apiError("FORBIDDEN", "You cannot read this booking chat.", 403);
    await connectDataBase();
    const messages = await Message.find({ booking_id: doc._id }).sort({ createdAt: 1 }).lean();
    const confirmed = normalizeBookingStatus(doc.Delivery_status) !== BOOKING_STATUSES.WAITING_CONFIRMATION;
    await Message.updateMany({ booking_id: doc._id, readBy: { $ne: user.id } }, { $addToSet: { readBy: user.id } });
    return NextResponse.json(messages.map((message: any) => ({
      _id: message._id.toString(),
      sender_id: message.sender_id.toString(),
      text: confirmed ? message.text : maskPrivateContact(message.text),
      createdAt: message.createdAt,
      mine: message.sender_id.toString() === user.id,
    })));
  } catch (error) {
    return handleApiError(error, "GET /api/bookings/[id]/messages");
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    if (!checkRateLimit(getClientKey(request, "booking_chat"), 30, 60_000)) {
      return apiError("RATE_LIMITED", "Please wait before sending another message.", 429);
    }
    const { user, response } = await requireSession();
    if (response || !user) return response!;
    const { id } = await params;
    const { doc, isRenter, isProviderOwner, response: accessResponse } = await loadBookingWithAccess(id, user);
    if (accessResponse || !doc) return accessResponse!;
    if (!isRenter && !isProviderOwner) return apiError("FORBIDDEN", "You cannot message this booking.", 403);
    const parsed = bookingMessageSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return apiError("VALIDATION_ERROR", "Please enter a valid message.", 400, formatZodErrors(parsed.error.issues));
    await connectDataBase();
    const confirmed = normalizeBookingStatus(doc.Delivery_status) !== BOOKING_STATUSES.WAITING_CONFIRMATION;
    const safeText = confirmed ? parsed.data.text : maskPrivateContact(parsed.data.text);
    const message = await Message.create({ booking_id: doc._id, sender_id: user.id, text: safeText, readBy: [user.id] });
    const recipientId = isRenter ? doc.provider_id.toString() : doc.user_id.toString();
    await createNotification(recipientId, "new_message", "New booking message", "You received a new message.", `/dashboard/${isRenter ? "provider" : "user"}`, doc._id.toString());
    return NextResponse.json({ message: "Sent", data: { _id: message._id.toString(), sender_id: user.id, text: safeText, mine: true, createdAt: message.createdAt } }, { status: 201 });
  } catch (error) {
    return handleApiError(error, "POST /api/bookings/[id]/messages");
  }
}
