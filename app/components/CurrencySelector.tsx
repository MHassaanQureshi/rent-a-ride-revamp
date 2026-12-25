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
      <div className={`flex items-center justify-between gap-3 py-3 border-b border-[#E5E7EB] ${className}`}>
        <label
          htmlFor="mobile-currency-select"
          className="text-xs font-semibold uppercase tracking-[0.12em] text-[#64748B] flex items-center gap-2"
        >
          <Globe className="w-4 h-4 text-[#0F3D2E]" />
          Currency
        </label>
        <select
          id="mobile-currency-select"
          value={currency}
          onChange={handleChange}
          className="min-h-[40px] px-3 rounded-full border border-[#E5E7EB] bg-[#F6F5F2] text-[#14171A] text-sm font-semibold outline-none focus:ring-2 focus:ring-[#0F3D2E]/25 focus:border-[#0F3D2E]"
        >
          {currencies.map((c) => (
            <option key={c.code} value={c.code} className="bg-white text-[#14171A]">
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
        <Globe className="w-4 h-4 text-[#0F3D2E] shrink-0" />
        <label htmlFor="footer-currency-select" className="sr-only">
          Select currency
        </label>
        <select
          id="footer-currency-select"
          value={currency}
          onChange={handleChange}
          className="min-h-[40px] px-3.5 rounded-full border border-[#E5E7EB] bg-white text-[#14171A] text-xs font-semibold outline-none focus:ring-2 focus:ring-[#0F3D2E]/25 focus:border-[#0F3D2E] cursor-pointer"
        >
          {currencies.map((c) => (
            <option key={c.code} value={c.code} className="bg-white text-[#14171A]">
              {c.code} · {c.label}
            </option>
          ))}
        </select>
      </div>
    );
  }

  return (
    <div className={`relative inline-flex items-center ${className}`}>
      <Globe className="w-3.5 h-3.5 text-[#0F3D2E] absolute left-3 pointer-events-none" />
      <label htmlFor={variant === "light" ? "light-currency-select" : "header-currency-select"} className="sr-only">
        Select currency
      </label>
      <select
        id={variant === "light" ? "light-currency-select" : "header-currency-select"}
        value={currency}
        onChange={handleChange}
        title="Display currency (prices stored in PKR)"
        className="min-h-[38px] pl-8 pr-3 rounded-full border border-[#E5E7EB] hover:border-[#0F3D2E] bg-[#F6F5F2] text-[#14171A] text-xs font-semibold outline-none focus:ring-2 focus:ring-[#0F3D2E]/25 focus:border-[#0F3D2E] transition-colors cursor-pointer"
      >
        {currencies.map((c) => (
          <option key={c.code} value={c.code} className="bg-white text-[#14171A]">
            {c.code}
          </option>
        ))}
      </select>
    </div>
  );
}
