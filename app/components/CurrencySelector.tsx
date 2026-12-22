"use client";

import React from "react";
import { Globe } from "lucide-react";
import { CurrencyCode } from "@/lib/currency";
import { useCurrency } from "./CurrencyProvider";

interface CurrencySelectorProps {
  variant?: "header" | "mobile" | "footer" | "light";
  className?: string;
}

export default function CurrencySelector({
  variant = "header",
  className = "",
}: CurrencySelectorProps) {
  const { currency, currencies, setCurrency } = useCurrency();

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setCurrency(e.target.value as CurrencyCode);
  };

  if (variant === "mobile") {
    return (
      <div className={`flex items-center justify-between gap-3 py-3 border-b border-dashed border-[#2C323A] ${className}`}>
        <label
          htmlFor="mobile-currency-select"
          className="poster-kicker text-[#A7ADB6] flex items-center gap-2"
        >
          <Globe className="w-4 h-4 text-[#F5C518]" />
          Region / Currency
        </label>
        <select
          id="mobile-currency-select"
          value={currency}
          onChange={handleChange}
          className="min-h-[40px] px-3 rounded-[4px] border border-[#2C323A] bg-[#161A1F] text-[#F4F1EA] text-sm font-bold outline-none focus:border-[#F5C518]"
        >
          {currencies.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code} ({c.symbol})
            </option>
          ))}
        </select>
      </div>
    );
  }

  if (variant === "footer") {
    return (
      <div className={`inline-flex items-center gap-2 ${className}`}>
        <Globe className="w-4 h-4 text-[#F5C518] shrink-0" />
        <label htmlFor="footer-currency-select" className="sr-only">
          Select currency
        </label>
        <select
          id="footer-currency-select"
          value={currency}
          onChange={handleChange}
          className="min-h-[38px] px-3 rounded-[4px] border border-[#2C323A] bg-[#161A1F] text-[#F4F1EA] text-xs font-bold uppercase tracking-wider outline-none focus:border-[#F5C518] cursor-pointer"
        >
          {currencies.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code} · {c.label} ({c.symbol})
            </option>
          ))}
        </select>
      </div>
    );
  }

  if (variant === "light") {
    return (
      <div className={`inline-flex items-center gap-1.5 ${className}`}>
        <Globe className="w-3.5 h-3.5 text-[#5B616B] shrink-0" />
        <select
          aria-label="Select currency"
          value={currency}
          onChange={handleChange}
          className="min-h-[34px] px-2.5 rounded-[4px] border border-[#D8D2C4] bg-white text-[#111418] text-xs font-bold outline-none focus:border-[#0D0F12] cursor-pointer"
        >
          {currencies.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code} ({c.symbol})
            </option>
          ))}
        </select>
      </div>
    );
  }

  return (
    <div className={`relative inline-flex items-center ${className}`}>
      <Globe className="w-3.5 h-3.5 text-[#F5C518] absolute left-2.5 pointer-events-none" />
      <label htmlFor="header-currency-select" className="sr-only">
        Select currency
      </label>
      <select
        id="header-currency-select"
        value={currency}
        onChange={handleChange}
        title="Display currency (prices stored in USD)"
        className="min-h-[36px] pl-8 pr-2.5 rounded-[4px] border border-[#2C323A] hover:border-[#F5C518] bg-[#161A1F]/90 text-[#F4F1EA] text-xs font-bold uppercase tracking-wider outline-none focus:border-[#F5C518] transition-colors cursor-pointer"
      >
        {currencies.map((c) => (
          <option key={c.code} value={c.code} className="bg-[#0D0F12] text-[#F4F1EA]">
            {c.code} ({c.symbol})
          </option>
        ))}
      </select>
    </div>
  );
}
