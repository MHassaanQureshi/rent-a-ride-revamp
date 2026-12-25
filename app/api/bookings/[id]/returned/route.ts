import { NextRequest, NextResponse } from "next/server";
import { apiError, formatZodErrors, handleApiError, readJson, MAX_UPLOAD_BYTES } from "@/lib/api";
import { requireSession } from "@/lib/authz";
import { BOOKING_STATUSES, computeOverdueDays, normalizeBookingStatus } from "@/lib/constants";
import { loadBookingWithAccess } from "@/lib/queries";
import { proofSchema } from "@/lib/validation";

export async function POST(
  req: NextRequest,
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

    const parsed = proofSchema.safeParse(await readJson(req, MAX_UPLOAD_BYTES));
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Return photos, fuel level, and odometer are required.", 400, formatZodErrors(parsed.error.issues));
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
    doc.returnProof = {
      photos: parsed.data.photos,
      fuelLevel: parsed.data.fuelLevel,
      odometerKm: parsed.data.odometerKm,
      note: parsed.data.note,
      at: now,
      by: "renter",
    };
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
