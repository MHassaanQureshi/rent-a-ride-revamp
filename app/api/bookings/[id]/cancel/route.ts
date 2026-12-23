import { NextRequest, NextResponse } from "next/server";
import { apiError, handleApiError } from "@/lib/api";
import { requireSession } from "@/lib/authz";
import { loadBookingWithAccess } from "@/lib/queries";
import Vehicle from "@/models/vehicle";
import EscrowPayment from "@/models/escrowpayment";
import { MARKETPLACE_CONFIG } from "@/lib/marketplaceConfig";
import { BOOKING_STATUSES } from "@/lib/constants";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { user, response } = await requireSession();
    if (response || !user) return response!;
    const { id } = await params;
    const { doc, isRenter, response: accessResponse } = await loadBookingWithAccess(id, user);
    if (accessResponse || !doc) return accessResponse!;
    if (!isRenter) return apiError("FORBIDDEN", "Only the renter can cancel this booking.", 403);
    const raw = await request.json().catch(() => null) as { confirmed?: boolean } | null;
    if (raw?.confirmed !== true) return apiError("CONFIRMATION_REQUIRED", "Confirm the cancellation preview before cancelling.", 400);

    const vehicle = await Vehicle.findById(doc.Vehicle_id).select("cancellationPolicy").lean<{ cancellationPolicy?: "flexible" | "moderate" | "strict" } | null>();
    const policy = (doc.cancellationPolicySnapshot ||
      vehicle?.cancellationPolicy ||
      "moderate") as "flexible" | "moderate" | "strict";
    const refundPercent = MARKETPLACE_CONFIG.cancellationPolicies[policy];
    const refundAmount = refundPercent === null ? null : Math.round(Number(doc.totalprice || 0) * refundPercent / 100 * 100) / 100;
    doc.cancellationPolicySnapshot = policy;
    doc.Delivery_status = BOOKING_STATUSES.CANCELLED;
    doc.cancelledBy = "customer";
    doc.statusHistory = [...(doc.statusHistory || []), { status: BOOKING_STATUSES.CANCELLED, at: new Date(), by: "customer", note: "Renter cancelled the booking." }];
    doc.paymentState = refundAmount === null ? "unpaid" : "refunded";
    await doc.save();
    await EscrowPayment.findOneAndUpdate(
      { booking_id: doc._id },
      {
        $set: { state: doc.paymentState },
        $push: { history: { state: doc.paymentState, at: new Date(), note: refundAmount === null ? "Cancellation recorded." : `Refund amount: PKR ${refundAmount}` } },
      }
    );
    return NextResponse.json({ message: "Booking cancelled.", refundPercent, refundAmount, paymentState: doc.paymentState });
  } catch (error) {
    return handleApiError(error, "POST /api/bookings/[id]/cancel");
  }
}
