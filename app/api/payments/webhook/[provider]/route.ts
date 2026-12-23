import { NextRequest, NextResponse } from "next/server";
import { apiError, handleApiError } from "@/lib/api";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ provider: string }> }
) {
  try {
    const { provider } = await params;
    if (!["jazzcash", "easypaisa", "stripe"].includes(provider)) {
      return apiError("INVALID_PROVIDER", "Invalid payment provider.", 400);
    }
    if (provider === "jazzcash" && !process.env.JAZZCASH_INTEGRITY_SALT) {
      return apiError("PROVIDER_NOT_CONFIGURED", "JazzCash webhook is not configured.", 503);
    }
    if (provider === "easypaisa" && !process.env.EASYPAISA_HASH_KEY) {
      return apiError("PROVIDER_NOT_CONFIGURED", "Easypaisa webhook is not configured.", 503);
    }
    if (provider === "stripe" && !process.env.STRIPE_SECRET_KEY) {
      return apiError("PROVIDER_NOT_CONFIGURED", "Stripe webhook is not configured.", 503);
    }
    await request.text();
    return NextResponse.json({ received: true });
  } catch (error) {
    return handleApiError(error, "POST /api/payments/webhook/[provider]");
  }
}
