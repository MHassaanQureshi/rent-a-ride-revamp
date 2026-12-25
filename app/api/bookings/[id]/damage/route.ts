import { NextRequest, NextResponse } from "next/server";
import { apiError, formatZodErrors, handleApiError, readJson, MAX_UPLOAD_BYTES } from "@/lib/api";
import { requireSession } from "@/lib/authz";
import { BOOKING_STATUSES, normalizeBookingStatus } from "@/lib/constants";
import { loadBookingWithAccess } from "@/lib/queries";
import { damageReportSchema } from "@/lib/validation";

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
      return apiError("FORBIDDEN", "Only the vehicle owner can report damage.", 403);
    }

    const current = normalizeBookingStatus(doc.Delivery_status);
    if (current !== BOOKING_STATUSES.RETURNED) {
      return apiError(
        "INVALID_TRANSITION",
        `Cannot report damage from status "${current}".`,
        409
      );
    }

    if (!doc.providerReceivedBackAt) {
      return apiError(
        "RECEIVED_BACK_REQUIRED",
        'Please confirm "Yes, I Received It Back" before reporting damage.',
        409
      );
    }

    const raw = await readJson(req, MAX_UPLOAD_BYTES);
    const parsed = damageReportSchema.safeParse(raw);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Please describe what is damaged.",
        400,
        formatZodErrors(parsed.error.issues)
      );
    }

    const now = new Date();
    doc.damageCheck = "damage";
    doc.damageReport = {
      description: parsed.data.description,
      photos: parsed.data.photos || [],
      repairNote: parsed.data.repairNote || "",
      reportedAt: now,
    };
    doc.Delivery_status = BOOKING_STATUSES.DAMAGED;
    doc.statusHistory = [
      ...(doc.statusHistory || []),
      {
        status: BOOKING_STATUSES.DAMAGED,
        at: now,
        by: "provider",
        note: parsed.data.description,
      },
    ];
    await doc.save();

    return NextResponse.json({
      message: "Damage report sent. Booking is now Damaged / Under Review.",
      updatedBooking: { _id: doc._id, Delivery_status: doc.Delivery_status },
    });
  } catch (err) {
    return handleApiError(err, "POST /api/bookings/[id]/damage");
  }
}
