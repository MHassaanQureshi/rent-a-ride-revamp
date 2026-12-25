import { apiError } from "@/lib/api";

/**
 * Payment webhooks are not implemented. They must verify the provider's signature before
 * trusting a request, so until then this answers with an error: a provider then retries and
 * reports the failure, instead of believing the payment was recorded.
 */
export async function POST() {
  return apiError("NOT_IMPLEMENTED", "Payment webhooks are not available.", 501);
}
