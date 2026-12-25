import { NextRequest, NextResponse } from "next/server";
import { apiError, formatZodErrors, handleApiError, readJson } from "@/lib/api";
import { requireSession } from "@/lib/authz";
import { BOOKING_STATUSES, normalizeBookingStatus } from "@/lib/constants";
import { loadBookingWithAccess } from "@/lib/queries";
import { completeBookingSchema } from "@/lib/validation";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user: sessionUser, response: authRes } = await requireSession();
    if (authRes || !sessionUser) return authRes!;

    const { id } = await params;
    const { doc, isProviderOwner, response } = await loadBookingWithAccess(id, sessionUser);
    if (response || !doc) return response!;

    if (!isProviderOwner) {
      return apiError("FORBIDDEN", "Only the vehicle provider can clear and complete this booking.", 403);
    }

    const current = normalizeBookingStatus(doc.Delivery_status);
    if (current !== BOOKING_STATUSES.RETURNED) {
      return apiError(
        "INVALID_TRANSITION",
        `Cannot clear and complete from status "${current}".`,
        409
      );
    }

    const raw = (await readJson(req)) ?? {};
    const parsed = completeBookingSchema.safeParse(raw);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid clearance details.", 400, formatZodErrors(parsed.error.issues));
    }

    const now = new Date();
    doc.completedAt = now;
    if (parsed.data.conditionNote) {
      doc.conditionNote = parsed.data.conditionNote;
    }
    doc.finalPaymentConfirmed = Boolean(parsed.data.finalPaymentConfirmed);
    if (parsed.data.finalPaymentConfirmed) {
      doc.remainingBalanceStatus = "paid";
    }
    doc.Delivery_status = BOOKING_STATUSES.COMPLETED;
    doc.statusHistory = [
      ...(doc.statusHistory || []),
      {
        status: BOOKING_STATUSES.COMPLETED,
        at: now,
        by: "provider",
        note: parsed.data.conditionNote || "Owner cleared and completed booking.",
      },
    ];
    await doc.save();

    return NextResponse.json({
      message: "Booking cleared and completed. Vehicle is now available.",
      updatedBooking: { _id: doc._id, Delivery_status: doc.Delivery_status },
    });
  } catch (err) {
    return handleApiError(err, "POST /api/bookings/[id]/complete");
  }
}
