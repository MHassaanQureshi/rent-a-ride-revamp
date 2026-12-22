export type CurrencyCode =
  | "PKR"
  | "USD"
  | "AED"
  | "SAR"
  | "INR"
  | "EUR"
  | "GBP"
  | "CAD"
  | "AUD";

export interface CurrencyMeta {
  code: CurrencyCode;
  label: string;
  symbol: string;
  prefix: string;
  flag: string;
  locale: string;
  /** Conversion rate from 1 base PKR to this display currency */
  rateFromBase: number;
  decimals: number;
}

const PKR_PER_USD = 278;

export const CURRENCIES: CurrencyMeta[] = [
  {
    code: "PKR",
    label: "Pakistani Rupee",
    symbol: "PKR",
    prefix: "PKR ",
    flag: "PK",
    locale: "en-PK",
    rateFromBase: 1,
    decimals: 0,
  },
  {
    code: "USD",
    label: "US Dollar",
    symbol: "$",
    prefix: "$",
    flag: "US",
    locale: "en-US",
    rateFromBase: 1 / PKR_PER_USD,
    decimals: 2,
  },
  {
    code: "AED",
    label: "UAE Dirham",
    symbol: "AED",
    prefix: "AED ",
    flag: "AE",
    locale: "en-AE",
    rateFromBase: 3.67 / PKR_PER_USD,
    decimals: 0,
  },
  {
    code: "SAR",
    label: "Saudi Riyal",
    symbol: "SAR",
    prefix: "SAR ",
    flag: "SA",
    locale: "en-SA",
    rateFromBase: 3.75 / PKR_PER_USD,
    decimals: 0,
  },
  {
    code: "INR",
    label: "Indian Rupee",
    symbol: "₹",
    prefix: "₹",
    flag: "IN",
    locale: "en-IN",
    rateFromBase: 84 / PKR_PER_USD,
    decimals: 0,
  },
  {
    code: "EUR",
    label: "Euro",
    symbol: "€",
    prefix: "€",
    flag: "EU",
    locale: "de-DE",
    rateFromBase: 0.92 / PKR_PER_USD,
    decimals: 2,
  },
  {
    code: "GBP",
    label: "British Pound",
    symbol: "£",
    prefix: "£",
    flag: "GB",
    locale: "en-GB",
    rateFromBase: 0.79 / PKR_PER_USD,
    decimals: 2,
  },
  {
    code: "CAD",
    label: "Canadian Dollar",
    symbol: "CA$",
    prefix: "CA$",
    flag: "CA",
    locale: "en-CA",
    rateFromBase: 1.38 / PKR_PER_USD,
    decimals: 2,
  },
  {
    code: "AUD",
    label: "Australian Dollar",
    symbol: "A$",
    prefix: "A$",
    flag: "AU",
    locale: "en-AU",
    rateFromBase: 1.52 / PKR_PER_USD,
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
  return CURRENCY_MAP[code] || CURRENCY_MAP.PKR;
}

export function convertFromBase(amountBase: number, code: CurrencyCode): number {
  const num = Number(amountBase);
  if (!Number.isFinite(num)) return 0;
  const meta = getCurrencyMeta(code);
  return num * meta.rateFromBase;
}

export function convertToBase(amountLocal: number, code: CurrencyCode): number {
  const num = Number(amountLocal);
  if (!Number.isFinite(num)) return 0;
  const meta = getCurrencyMeta(code);
  return num / meta.rateFromBase;
}

// Keep legacy aliases pointing to PKR base helpers
export const convertFromUsd = convertFromBase;
export const convertToUsd = convertToBase;

export function formatMoney(
  amountBase: number | string,
  code: CurrencyCode = "PKR",
  options?: { compact?: boolean; forceDecimals?: boolean }
): string {
  const num = Number(amountBase);
  const meta = getCurrencyMeta(code);
  if (!Number.isFinite(num)) return `${meta.prefix}0`;

  const converted = num * meta.rateFromBase;
  const isWhole = Math.abs(converted - Math.round(converted)) < 0.005;

  const maxDigits = options?.forceDecimals
    ? meta.decimals
    : meta.decimals === 0
    ? 0
    : isWhole && options?.compact
    ? 0
    : meta.decimals;

  const minDigits = options?.forceDecimals ? meta.decimals : maxDigits === 0 ? 0 : 2;
  const valueToFormat = meta.decimals === 0 ? Math.round(converted) : converted;

  const formattedNumber = new Intl.NumberFormat(meta.locale, {
    minimumFractionDigits: minDigits,
    maximumFractionDigits: maxDigits,
  }).format(valueToFormat);

  return `${meta.prefix}${formattedNumber}`;
}

export function detectRegionCurrency(): CurrencyCode {
  if (typeof window === "undefined") return "PKR";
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
    // Fallback to PKR
  }
  return "PKR";
}
