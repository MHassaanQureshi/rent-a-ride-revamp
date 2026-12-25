import { NextRequest, NextResponse } from "next/server";
import { apiError, handleApiError } from "@/lib/api";
import { requireSession } from "@/lib/authz";
import { loadBookingWithAccess } from "@/lib/queries";
import Vehicle from "@/models/vehicle";
import { MARKETPLACE_CONFIG } from "@/lib/marketplaceConfig";

import { HELD_PAYMENT_STATES, canRenterCancel, cancellationOutcome } from "@/lib/bookingRules";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { user, response } = await requireSession();
    if (response || !user) return response!;
    const { id } = await params;
    const { doc, isRenter, response: accessResponse } = await loadBookingWithAccess(id, user);
    if (accessResponse || !doc) return accessResponse!;
    if (!isRenter) return apiError("FORBIDDEN", "Only the renter can preview cancellation.", 403);
    if (!canRenterCancel(doc.Delivery_status)) {
      return apiError("INVALID_TRANSITION", "This booking can no longer be cancelled.", 409);
    }
    const vehicle = await Vehicle.findById(doc.Vehicle_id).select("cancellationPolicy").lean<{ cancellationPolicy?: "flexible" | "moderate" | "strict" } | null>();
    const policy = (doc.cancellationPolicySnapshot ||
      vehicle?.cancellationPolicy ||
      "moderate") as "flexible" | "moderate" | "strict";
    const refundPercent = MARKETPLACE_CONFIG.cancellationPolicies[policy];
    const outcome = cancellationOutcome(doc, refundPercent);
    return NextResponse.json({
      policy,
      refundPercent,
      refundAmount: outcome.refund,
      paid: HELD_PAYMENT_STATES.includes(doc.paymentState),
      totalToPay: doc.priceBreakdown?.totalToPay ?? Number(doc.totalprice || 0),
    });
  } catch (error) {
    return handleApiError(error, "GET /api/bookings/[id]/cancel-preview");
  }
}
