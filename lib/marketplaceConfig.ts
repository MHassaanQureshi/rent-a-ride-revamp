function optionalNumber(value: string | undefined) {
  if (!value?.trim()) return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

function optionalPercent(value: string | undefined) {
  const number = optionalNumber(value);
  if (number === null) return null;
  return number <= 100 ? number : null;
}

export const MARKETPLACE_CONFIG = {
  // The platform earns from both sides: added to the renter's bill, taken from the provider's payout.
  platformFeePercent: optionalPercent(process.env.PLATFORM_FEE_PERCENT) ?? 20,
  providerFeePercent: optionalPercent(process.env.PROVIDER_FEE_PERCENT) ?? 20,
  defaultSecurityDeposit: optionalNumber(process.env.DEFAULT_SECURITY_DEPOSIT),
  lateFeeRule: process.env.LATE_FEE_RULE?.trim() || null,
  lateFeePerDay: optionalNumber(process.env.LATE_FEE_PER_DAY),
  lateGraceHours: optionalNumber(process.env.LATE_GRACE_HOURS),
  approvalWindowHours: optionalNumber(process.env.APPROVAL_WINDOW_HOURS) ?? 24,
  // Share of the rental and renter fee returned when the renter cancels. The deposit always is.
  cancellationPolicies: {
    flexible: optionalPercent(process.env.CANCELLATION_REFUND_FLEXIBLE) ?? 100,
    moderate: optionalPercent(process.env.CANCELLATION_REFUND_MODERATE) ?? 50,
    strict: optionalPercent(process.env.CANCELLATION_REFUND_STRICT) ?? 0,
  },
};

/** The rates a provider needs to see while pricing a vehicle. */
export const PROVIDER_TERMS = {
  feePercent: MARKETPLACE_CONFIG.providerFeePercent,
  refunds: MARKETPLACE_CONFIG.cancellationPolicies,
};
export type ProviderTerms = typeof PROVIDER_TERMS;
