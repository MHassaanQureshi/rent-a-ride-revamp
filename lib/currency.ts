export type CurrencyCode =
  | "USD"
  | "PKR"
  | "EUR"
  | "GBP"
  | "AED"
  | "SAR"
  | "INR"
  | "CAD"
  | "AUD";

export interface CurrencyMeta {
  code: CurrencyCode;
  label: string;
  symbol: string;
  flag: string;
  locale: string;
  /** Approximate display conversion rate from 1 USD */
  rateFromUsd: number;
  decimals: number;
}

export const CURRENCIES: CurrencyMeta[] = [
  {
    code: "USD",
    label: "US Dollar",
    symbol: "$",
    flag: "US",
    locale: "en-US",
    rateFromUsd: 1,
    decimals: 2,
  },
  {
    code: "PKR",
    label: "Pakistani Rupee",
    symbol: "Rs",
    flag: "PK",
    locale: "en-PK",
    rateFromUsd: 278,
    decimals: 0,
  },
  {
    code: "AED",
    label: "UAE Dirham",
    symbol: "AED",
    flag: "AE",
    locale: "en-AE",
    rateFromUsd: 3.67,
    decimals: 0,
  },
  {
    code: "SAR",
    label: "Saudi Riyal",
    symbol: "SAR",
    flag: "SA",
    locale: "en-SA",
    rateFromUsd: 3.75,
    decimals: 0,
  },
  {
    code: "INR",
    label: "Indian Rupee",
    symbol: "₹",
    flag: "IN",
    locale: "en-IN",
    rateFromUsd: 84,
    decimals: 0,
  },
  {
    code: "EUR",
    label: "Euro",
    symbol: "€",
    flag: "EU",
    locale: "de-DE",
    rateFromUsd: 0.92,
    decimals: 2,
  },
  {
    code: "GBP",
    label: "British Pound",
    symbol: "£",
    flag: "GB",
    locale: "en-GB",
    rateFromUsd: 0.79,
    decimals: 2,
  },
  {
    code: "CAD",
    label: "Canadian Dollar",
    symbol: "CA$",
    flag: "CA",
    locale: "en-CA",
    rateFromUsd: 1.38,
    decimals: 2,
  },
  {
    code: "AUD",
    label: "Australian Dollar",
    symbol: "A$",
    flag: "AU",
    locale: "en-AU",
    rateFromUsd: 1.52,
    decimals: 2,
  },
];

export const CURRENCY_MAP: Record<CurrencyCode, CurrencyMeta> = CURRENCIES.reduce(
  (acc, item) => {
    acc[item.code] = item;
    return acc;
  },
  {} as Record<CurrencyCode, CurrencyMeta>
);

export function isValidCurrency(value: unknown): value is CurrencyCode {
  return typeof value === "string" && value in CURRENCY_MAP;
}

export function getCurrencyMeta(code: CurrencyCode): CurrencyMeta {
  return CURRENCY_MAP[code] || CURRENCY_MAP.USD;
}

export function convertFromUsd(amountUsd: number, code: CurrencyCode): number {
  const num = Number(amountUsd);
  if (!Number.isFinite(num)) return 0;
  const meta = getCurrencyMeta(code);
  return num * meta.rateFromUsd;
}

export function convertToUsd(amountLocal: number, code: CurrencyCode): number {
  const num = Number(amountLocal);
  if (!Number.isFinite(num)) return 0;
  const meta = getCurrencyMeta(code);
  return num / meta.rateFromUsd;
}

export function formatMoney(
  amountUsd: number | string,
  code: CurrencyCode = "USD",
  options?: { compact?: boolean; forceDecimals?: boolean }
): string {
  const num = Number(amountUsd);
  if (!Number.isFinite(num)) return `${getCurrencyMeta(code).symbol}0`;

  const meta = getCurrencyMeta(code);
  const converted = num * meta.rateFromUsd;

  const isWhole = Math.abs(converted - Math.round(converted)) < 0.005;
  const maxDigits = options?.forceDecimals
    ? meta.decimals
    : meta.decimals === 0
    ? 0
    : isWhole && options?.compact
    ? 0
    : meta.decimals;

  const minDigits = options?.forceDecimals ? meta.decimals : maxDigits === 0 ? 0 : 2;

  const formattedNumber = new Intl.NumberFormat(meta.locale, {
    minimumFractionDigits: minDigits,
    maximumFractionDigits: maxDigits,
  }).format(meta.decimals === 0 ? Math.round(converted) : converted);

  // Prefix cleanly with readable symbols (Rs / AED / SAR spaced, $, €, £, ₹ tight)
  const needsSpace = meta.symbol.length > 1 && /^[A-Z]/.test(meta.symbol);
  return needsSpace ? `${meta.symbol} ${formattedNumber}` : `${meta.symbol}${formattedNumber}`;
}

export function detectRegionCurrency(): CurrencyCode {
  if (typeof window === "undefined") return "USD";
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    const lang = (navigator.language || "").toLowerCase();

    if (tz === "Asia/Karachi" || lang.endsWith("-pk") || lang.startsWith("ur")) return "PKR";
    if (tz === "Asia/Dubai" || tz === "Asia/Muscat" || lang.endsWith("-ae")) return "AED";
    if (tz === "Asia/Riyadh" || lang.endsWith("-sa")) return "SAR";
    if (tz === "Asia/Kolkata" || tz === "Asia/Calcutta" || lang.endsWith("-in")) return "INR";
    if (tz === "Europe/London" || lang.endsWith("-gb")) return "GBP";
    if (tz.startsWith("Europe/")) return "EUR";
    if (tz.includes("Toronto") || tz.includes("Vancouver") || tz.includes("Montreal") || lang.endsWith("-ca")) {
      return "CAD";
    }
    if (tz.startsWith("Australia/") || lang.endsWith("-au")) return "AUD";
  } catch {
    // Fallback to USD
  }
  return "USD";
}
