"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  CURRENCIES,
  CurrencyCode,
  CurrencyMeta,
  convertFromBase,
  convertToBase,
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
  formatPrice: (amountBase: number | string, opts?: { compact?: boolean; forceDecimals?: boolean }) => string;
  toLocal: (amountBase: number) => number;
  toBase: (amountLocal: number) => number;
  toUsd: (amountLocal: number) => number;
  ready: boolean;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>("PKR");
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
      setCurrencyState("PKR");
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
    (amountBase: number | string, opts?: { compact?: boolean; forceDecimals?: boolean }) =>
      formatMoney(amountBase, currency, opts),
    [currency]
  );

  const toLocal = useCallback(
    (amountBase: number) => convertFromBase(amountBase, currency),
    [currency]
  );

  const toBase = useCallback(
    (amountLocal: number) => convertToBase(amountLocal, currency),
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
      toBase,
      toUsd: toBase,
      ready,
    }),
    [currency, setCurrency, formatPrice, toLocal, toBase, ready]
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    return {
      currency: "PKR",
      meta: getCurrencyMeta("PKR"),
      currencies: CURRENCIES,
      setCurrency: () => {},
      formatPrice: (amountBase, opts) => formatMoney(amountBase, "PKR", opts),
      toLocal: (amountBase) => amountBase,
      toBase: (amountLocal) => amountLocal,
      toUsd: (amountLocal) => amountLocal,
      ready: false,
    };
  }
  return ctx;
}
