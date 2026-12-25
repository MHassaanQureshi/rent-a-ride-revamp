import { NextRequest, NextResponse } from "next/server";
import { apiError, handleApiError, isValidObjectId, readJson } from "@/lib/api";
import { requireSession } from "@/lib/authz";
import { connectDataBase } from "@/lib/db";
import bookings from "@/models/booking";
import EscrowPayment from "@/models/escrowpayment";
import { PAYABLE_STATUSES, isDemoPaymentEnabled, WITHOUT_PHOTOS } from "@/lib/bookingRules";
import { normalizeBookingStatus } from "@/lib/constants";
import { demoAdapter, jazzcashAdapter, easypaisaAdapter, stripeAdapter } from "@/lib/payments";

export async function POST(request: NextRequest) {
  try {
    const { user, response } = await requireSession();
    if (response || !user) return response!;
    const raw = await readJson(request) as
      | { bookingId?: string; provider?: "demo" | "jazzcash" | "easypaisa" | "stripe" }
      | null;
    const bookingId = raw?.bookingId || "";
    if (!isValidObjectId(bookingId)) return apiError("INVALID_ID", "Invalid booking ID.", 400);
    await connectDataBase();
    const booking = await bookings.findById(bookingId).select(WITHOUT_PHOTOS);
    if (!booking) return apiError("NOT_FOUND", "Booking not found.", 404);
    if (booking.user_id.toString() !== user.id) {
      return apiError("FORBIDDEN", "Only the renter can pay for this booking.", 403);
    }
    if (booking.paymentState === "held_in_escrow") {
      return NextResponse.json({ paymentState: "held_in_escrow", message: "Payment is already held safely." });
    }
    const provider = raw?.provider || "demo";
    const adapters = { demo: demoAdapter, jazzcash: jazzcashAdapter, easypaisa: easypaisaAdapter, stripe: stripeAdapter };
    if (!Object.hasOwn(adapters, provider)) {
      return apiError("INVALID_PROVIDER", "Invalid payment provider.", 400);
    }
    const adapter = adapters[provider];
    if (provider === "demo" && !isDemoPaymentEnabled()) {
      return apiError("PROVIDER_NOT_CONFIGURED", "Online payment is not available yet. Please pay by bank transfer and upload your slip.", 503);
    }
    if (!PAYABLE_STATUSES.includes(normalizeBookingStatus(booking.Delivery_status))) {
      return apiError("INVALID_TRANSITION", "This booking cannot be paid for right now.", 409);
    }
    if ((booking.paymentState || "unpaid") !== "unpaid") {
      return apiError("ALREADY_PAID", "This booking's payment was already processed.", 409);
    }
    if (provider !== "demo") {
      const configured =
        provider === "jazzcash" ? Boolean(process.env.JAZZCASH_MERCHANT_ID) :
        provider === "easypaisa" ? Boolean(process.env.EASYPAISA_STORE_ID) :
        Boolean(process.env.STRIPE_SECRET_KEY);
      if (!configured) return apiError("PROVIDER_NOT_CONFIGURED", "This payment provider is coming soon.", 503);
    }
    // Charge what the renter agreed to when booking, not the vehicle's current settings.
    const agreed = booking.priceBreakdown;
    const amount =
      Number(agreed?.totalToPay) > 0
        ? Number(agreed.totalToPay)
        : Number(booking.totalprice || 0) + Number(agreed?.platformFee || 0) + Number(agreed?.securityDeposit || 0);
    const checkout = await adapter.createCheckout(amount, bookingId);
    // Claim the booking in one step, so a double click or a cancellation cannot race the payment.
    const claimed = await bookings.updateOne(
      { _id: booking._id, Delivery_status: booking.Delivery_status, paymentState: { $in: ["unpaid", null] } },
      { $set: { paymentState: "held_in_escrow" }, $inc: { __v: 1 } }
    );
    if (claimed.modifiedCount !== 1) {
      return apiError("CONFLICT", "This booking was just changed. Refresh and try again.", 409);
    }
    const escrow = await EscrowPayment.findOneAndUpdate(
      { booking_id: bookingId },
      {
        $set: {
          booking_id: bookingId,
          renter_id: booking.user_id,
          provider_id: booking.provider_id,
          provider,
          amount,
          currency: "PKR",
          state: "held_in_escrow",
          providerRef: checkout.providerRef,
        },
        $push: {
          history: { state: "held_in_escrow", at: new Date(), note: provider === "demo" ? "Demo payment held." : "Payment held." },
        },
      },
      { upsert: true, new: true }
    );
    return NextResponse.json({
      paymentState: "held_in_escrow",
      amount,
      provider,
      providerRef: escrow.providerRef,
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes("not configured")) {
      return apiError("PROVIDER_NOT_CONFIGURED", "This payment provider is coming soon.", 503);
    }
    return handleApiError(error, "POST /api/payments/checkout");
  }
}
