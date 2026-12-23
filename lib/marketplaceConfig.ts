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
  platformFeePercent: optionalPercent(process.env.PLATFORM_FEE_PERCENT),
  platformFeePaidBy: process.env.PLATFORM_FEE_PAID_BY?.trim() || null,
  defaultSecurityDeposit: optionalNumber(process.env.DEFAULT_SECURITY_DEPOSIT),
  lateFeeRule: process.env.LATE_FEE_RULE?.trim() || null,
  lateFeePerDay: optionalNumber(process.env.LATE_FEE_PER_DAY),
  lateGraceHours: optionalNumber(process.env.LATE_GRACE_HOURS),
  approvalWindowHours: optionalNumber(process.env.APPROVAL_WINDOW_HOURS) ?? 24,
  cancellationPolicies: {
    flexible: optionalPercent(process.env.CANCELLATION_REFUND_FLEXIBLE),
    moderate: optionalPercent(process.env.CANCELLATION_REFUND_MODERATE),
    strict: optionalPercent(process.env.CANCELLATION_REFUND_STRICT),
  },
};
