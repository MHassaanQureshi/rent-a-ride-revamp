import { NextRequest, NextResponse } from "next/server";
import { apiError, handleApiError } from "@/lib/api";
import { requireSession } from "@/lib/authz";
import { BOOKING_STATUSES, computeOverdueDays, normalizeBookingStatus } from "@/lib/constants";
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
      return apiError(
        "FORBIDDEN",
        "Only the customer of this booking can mark the trip complete / returned.",
        403
      );
    }

    const current = normalizeBookingStatus(doc.Delivery_status);
    if (current !== BOOKING_STATUSES.ACTIVE && current !== BOOKING_STATUSES.OVERDUE) {
      return apiError(
        "INVALID_TRANSITION",
        `Cannot mark returned from status "${current}".`,
        409
      );
    }

    const now = new Date();
    doc.returnedAt = now;
    doc.Delivery_status = BOOKING_STATUSES.RETURNED;
    doc.statusHistory = [
      ...(doc.statusHistory || []),
      {
        status: BOOKING_STATUSES.RETURNED,
        at: now,
        by: "customer",
        note: "Customer marked trip complete / returned.",
      },
    ];
    await doc.save();

    const overdueDays = doc.overdueAt || doc.overdueFlaggedAt
      ? computeOverdueDays(doc.returnDueAt, doc.returnedAt, now)
      : 0;

    return NextResponse.json({
      message: "Trip marked returned — waiting for owner confirmation.",
      updatedBooking: { ...doc.toObject(), overdueDays },
    });
  } catch (err) {
    return handleApiError(err, "POST /api/bookings/[id]/returned");
  }
}
