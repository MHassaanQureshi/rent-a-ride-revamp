import { NextRequest, NextResponse } from "next/server";
import { apiError, formatZodErrors, handleApiError, readJson } from "@/lib/api";
import { requireSession } from "@/lib/authz";
import { BOOKING_STATUSES, normalizeBookingStatus } from "@/lib/constants";
import { loadBookingWithAccess } from "@/lib/queries";
import { resolveIssueSchema } from "@/lib/validation";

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
      return apiError("FORBIDDEN", "Only the vehicle owner can resolve this booking.", 403);
    }

    const current = normalizeBookingStatus(doc.Delivery_status);
    if (current !== BOOKING_STATUSES.DAMAGED) {
      return apiError(
        "INVALID_TRANSITION",
        `Cannot resolve and close from status "${current}".`,
        409
      );
    }

    const raw = (await readJson(req)) ?? {};
    const parsed = resolveIssueSchema.safeParse(raw);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid resolution details.", 400, formatZodErrors(parsed.error.issues));
    }

    const now = new Date();
    if (doc.damageReport) {
      doc.damageReport.resolvedAt = now;
      doc.damageReport.resolutionNote = parsed.data.resolutionNote || "Resolved and closed by owner.";
    }
    if (doc.issueFlag?.active) {
      doc.issueFlag.active = false;
      doc.issueFlag.resolvedAt = now;
      doc.issueFlag.resolutionNote = parsed.data.resolutionNote || "Resolved and closed by owner.";
    }
    doc.finalPaymentConfirmed = Boolean(parsed.data.finalPaymentConfirmed);
    if (parsed.data.finalPaymentConfirmed) {
      doc.remainingBalanceStatus = "paid";
    }
    doc.completedAt = now;
    doc.Delivery_status = BOOKING_STATUSES.COMPLETED;
    doc.statusHistory = [
      ...(doc.statusHistory || []),
      {
        status: BOOKING_STATUSES.COMPLETED,
        at: now,
        by: "provider",
        note: parsed.data.resolutionNote || "Damage resolved & booking closed.",
      },
    ];
    await doc.save();

    return NextResponse.json({
      message: "Booking resolved and closed.",
      updatedBooking: { _id: doc._id, Delivery_status: doc.Delivery_status },
    });
  } catch (err) {
    return handleApiError(err, "POST /api/bookings/[id]/resolve");
  }
}
