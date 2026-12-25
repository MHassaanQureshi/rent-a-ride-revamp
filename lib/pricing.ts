import { MARKETPLACE_CONFIG } from "@/lib/marketplaceConfig";
import { convertFromBase, convertToBase, isValidCurrency, type CurrencyCode } from "@/lib/currency";

const round2 = (value: number) => Math.round(value * 100) / 100;

/** The single price calculation behind the quote, the booking and the AI summary. All amounts are PKR. */
export function priceBooking({
  days,
  vehicle,
  driveMode,
}: {
  days: number;
  vehicle: {
    price?: number;
    driverMode?: string;
    driverFeePerDay?: number;
    securityDeposit?: number;
  };
  driveMode?: string;
}) {
  const withDriver =
    vehicle.driverMode === "with_driver" ||
    (driveMode === "with_driver" && vehicle.driverMode === "both");
  const dailyRate = Number(vehicle.price || 0);
  const rentalAmount = round2(days * dailyRate);
  const driverFeeTotal = withDriver ? round2(days * Number(vehicle.driverFeePerDay || 0)) : 0;
  const totalprice = round2(rentalAmount + driverFeeTotal);
  const platformFee = round2((totalprice * MARKETPLACE_CONFIG.platformFeePercent) / 100);
  const providerFee = round2((totalprice * MARKETPLACE_CONFIG.providerFeePercent) / 100);
  const securityDeposit =
    typeof vehicle.securityDeposit === "number"
      ? vehicle.securityDeposit
      : MARKETPLACE_CONFIG.defaultSecurityDeposit ?? undefined;
  return {
    driveMode: (withDriver ? "with_driver" : "self_drive") as "with_driver" | "self_drive",
    dailyRate,
    rentalAmount,
    driverFeeTotal,
    totalprice,
    platformFee,
    providerFee,
    securityDeposit,
    totalToPay: round2(totalprice + platformFee + (securityDeposit || 0)),
  };
}

export const MAX_DAILY_PKR = 1_000_000;
export const MAX_DEPOSIT_PKR = 10_000_000;

type MoneyInput = { price?: number; driverFeePerDay?: number; securityDeposit?: number };

/**
 * Converts amounts a provider typed in their chosen currency to the PKR base, and keeps
 * what they typed so the edit form can show it back exactly.
 */
export function toBasePricing(input: MoneyInput, inputCurrency?: string) {
  const currency: CurrencyCode = isValidCurrency(inputCurrency) ? inputCurrency : "PKR";
  const base: MoneyInput = {};
  const entered: Record<string, number> = {};
  const errors: Record<string, string> = {};
  for (const key of ["price", "driverFeePerDay", "securityDeposit"] as const) {
    const amount = input[key];
    if (amount === undefined) continue;
    const converted = round2(convertToBase(amount, currency));
    const max = key === "securityDeposit" ? MAX_DEPOSIT_PKR : MAX_DAILY_PKR;
    if (converted > max) errors[key] = `Amount cannot be more than PKR ${max.toLocaleString("en-PK")}.`;
    if (key === "price" && converted < 1) errors[key] = "Daily rental price must be at least PKR 1.";
    base[key] = converted;
    entered[key] = amount;
  }
  return { currency, base, entered, errors };
}

export function toPriceInput({ currency, entered }: ReturnType<typeof toBasePricing>) {
  return Object.fromEntries(
    Object.entries(entered).map(([key, amount]) => [key, { amount, currency }])
  );
}

/** An amount as the provider typed it, and the currency they typed it in. */
export type TypedAmount = { value: string; currency: CurrencyCode };

/**
 * Shows an amount in another currency. It always converts from what was typed, never from
 * an already rounded figure, so switching currencies back and forth cannot change a price.
 */
export function showAmountIn(typed: TypedAmount, currency: CurrencyCode): string {
  if (typed.currency === currency || typed.value.trim() === "") return typed.value;
  return String(round2(convertFromBase(convertToBase(Number(typed.value), typed.currency), currency)));
}
