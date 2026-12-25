import { NextRequest, NextResponse } from "next/server";
import { apiError, formatZodErrors, handleApiError, readJson } from "@/lib/api";
import { requireSession } from "@/lib/authz";
import { BOOKING_STATUSES, normalizeBookingStatus } from "@/lib/constants";
import { loadBookingWithAccess } from "@/lib/queries";
import { flagIssueSchema } from "@/lib/validation";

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
      return apiError("FORBIDDEN", "Only the vehicle provider can flag an issue.", 403);
    }

    const current = normalizeBookingStatus(doc.Delivery_status);
    if (current !== BOOKING_STATUSES.RETURNED) {
      return apiError(
        "INVALID_TRANSITION",
        `Cannot flag an issue from status "${current}".`,
        409
      );
    }

    const raw = await readJson(req);
    const parsed = flagIssueSchema.safeParse(raw);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Please provide a reason for flagging this booking.", 400, formatZodErrors(parsed.error.issues));
    }

    const now = new Date();
    doc.issueFlag = {
      active: true,
      reason: parsed.data.reason,
      flaggedAt: now,
    };
    doc.damageCheck = "damage";
    doc.damageReport = {
      description: parsed.data.reason,
      photos: [],
      repairNote: "",
      reportedAt: now,
    };
    doc.Delivery_status = BOOKING_STATUSES.DAMAGED;
    doc.statusHistory = [
      ...(doc.statusHistory || []),
      {
        status: BOOKING_STATUSES.FLAGGED_ISSUE,
        at: now,
        by: "provider",
        note: parsed.data.reason,
      },
    ];
    await doc.save();

    return NextResponse.json({
      message: "Booking flagged with issue and placed on hold.",
      updatedBooking: { _id: doc._id, Delivery_status: doc.Delivery_status },
    });
  } catch (err) {
    return handleApiError(err, "POST /api/bookings/[id]/flag-issue");
  }
}
