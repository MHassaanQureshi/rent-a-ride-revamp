"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  CURRENCIES,
  CurrencyCode,
  CurrencyMeta,
  convertFromUsd,
  convertToUsd,
  detectRegionCurrency,
  formatMoney,
  getCurrencyMeta,
  isValidCurrency,
} from "@/lib/currency";

const STORAGE_KEY = "rar_currency";

interface CurrencyContextValue {
  currency: CurrencyCode;
  meta: CurrencyMeta;
  currencies: CurrencyMeta[];
  setCurrency: (code: CurrencyCode) => void;
  formatPrice: (amountUsd: number | string, opts?: { compact?: boolean; forceDecimals?: boolean }) => string;
  toLocal: (amountUsd: number) => number;
  toUsd: (amountLocal: number) => number;
  ready: boolean;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>("USD");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (isValidCurrency(saved)) {
        setCurrencyState(saved);
      } else {
        setCurrencyState(detectRegionCurrency());
      }
    } catch {
      setCurrencyState("USD");
    } finally {
      setReady(true);
    }
  }, []);

  const setCurrency = useCallback((code: CurrencyCode) => {
    setCurrencyState(code);
    try {
      window.localStorage.setItem(STORAGE_KEY, code);
      document.cookie = `${STORAGE_KEY}=${code}; path=/; max-age=31536000; SameSite=Lax`;
    } catch {
      // Ignore storage errors
    }
  }, []);

  const formatPrice = useCallback(
    (amountUsd: number | string, opts?: { compact?: boolean; forceDecimals?: boolean }) =>
      formatMoney(amountUsd, currency, opts),
    [currency]
  );

  const toLocal = useCallback(
    (amountUsd: number) => convertFromUsd(amountUsd, currency),
    [currency]
  );

  const toUsd = useCallback(
    (amountLocal: number) => convertToUsd(amountLocal, currency),
    [currency]
  );

  const value = useMemo<CurrencyContextValue>(
    () => ({
      currency,
      meta: getCurrencyMeta(currency),
      currencies: CURRENCIES,
      setCurrency,
      formatPrice,
      toLocal,
      toUsd,
      ready,
    }),
    [currency, setCurrency, formatPrice, toLocal, toUsd, ready]
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    return {
      currency: "USD",
      meta: getCurrencyMeta("USD"),
      currencies: CURRENCIES,
      setCurrency: () => {},
      formatPrice: (amountUsd, opts) => formatMoney(amountUsd, "USD", opts),
      toLocal: (amountUsd) => amountUsd,
      toUsd: (amountLocal) => amountLocal,
      ready: false,
    };
  }
  return ctx;
}
