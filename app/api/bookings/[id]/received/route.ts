import { NextRequest, NextResponse } from "next/server";
import { apiError, handleApiError } from "@/lib/api";
import { requireSession } from "@/lib/authz";
import { BOOKING_STATUSES, getReturnDueAt, normalizeBookingStatus } from "@/lib/constants";
import { loadBookingWithAccess } from "@/lib/queries";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user: sessionUser, response: authRes } = await requireSession();
    if (authRes || !sessionUser) return authRes!;

    const { id } = await params;
    const { doc, isRenter, response } = await loadBookingWithAccess(id, sessionUser);
    if (response || !doc) return response!;

    if (!isRenter) {
      return apiError("FORBIDDEN", "Only the renter can mark this vehicle as received.", 403);
    }

    const current = normalizeBookingStatus(doc.Delivery_status);
    if (
      current !== BOOKING_STATUSES.ACCEPTED_WAITING_DELIVERY &&
      current !== BOOKING_STATUSES.DELIVERED
    ) {
      return apiError(
        "INVALID_TRANSITION",
        `Cannot mark Received from status "${current}".`,
        409
      );
    }

    const now = new Date();
    doc.receivedAt = now;
    doc.returnDueAt = getReturnDueAt(doc.endDate);
    doc.remainingBalanceStatus = doc.remainingBalanceStatus || "due";
    doc.Delivery_status = BOOKING_STATUSES.ACTIVE;
    doc.statusHistory = [
      ...(doc.statusHistory || []),
      { status: BOOKING_STATUSES.RECEIVED, at: now, by: "renter", note: "Vehicle marked received." },
      { status: BOOKING_STATUSES.ACTIVE, at: now, by: "system", note: "Rental is now Active / In Use." },
    ];
    await doc.save();

    return NextResponse.json({
      message: "Booking is now Active / In Use.",
      updatedBooking: doc,
    });
  } catch (err) {
    return handleApiError(err, "POST /api/bookings/[id]/received");
  }
}
