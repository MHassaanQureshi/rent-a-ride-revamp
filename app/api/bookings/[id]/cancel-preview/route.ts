import { NextRequest, NextResponse } from "next/server";
import { apiError, handleApiError } from "@/lib/api";
import { requireSession } from "@/lib/authz";
import { loadBookingWithAccess } from "@/lib/queries";
import Vehicle from "@/models/vehicle";
import { MARKETPLACE_CONFIG } from "@/lib/marketplaceConfig";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { user, response } = await requireSession();
    if (response || !user) return response!;
    const { id } = await params;
    const { doc, isRenter, response: accessResponse } = await loadBookingWithAccess(id, user);
    if (accessResponse || !doc) return accessResponse!;
    if (!isRenter) return apiError("FORBIDDEN", "Only the renter can preview cancellation.", 403);
    const vehicle = await Vehicle.findById(doc.Vehicle_id).select("cancellationPolicy").lean<{ cancellationPolicy?: "flexible" | "moderate" | "strict" } | null>();
    const policy = (doc.cancellationPolicySnapshot ||
      vehicle?.cancellationPolicy ||
      "moderate") as "flexible" | "moderate" | "strict";
    const refundPercent = MARKETPLACE_CONFIG.cancellationPolicies[policy];
    const refundAmount = refundPercent === null
      ? null
      : Math.round(Number(doc.totalprice || 0) * refundPercent / 100 * 100) / 100;
    return NextResponse.json({
      policy,
      refundPercent,
      refundAmount,
      totalToPay: doc.priceBreakdown?.totalToPay ?? Number(doc.totalprice || 0),
      configured: refundPercent !== null,
    });
  } catch (error) {
    return handleApiError(error, "GET /api/bookings/[id]/cancel-preview");
  }
}
