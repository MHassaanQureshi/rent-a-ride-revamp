"use client";

import React from "react";
import { useCurrency } from "./CurrencyProvider";

interface PriceTagProps {
  amount: number | string;
  perDay?: boolean;
  size?: "sm" | "md" | "lg";
  variant?: "pill" | "plain" | "inverted";
  className?: string;
}

export default function PriceTag({
  amount,
  perDay = true,
  size = "md",
  variant = "pill",
  className = "",
}: PriceTagProps) {
  const { formatPrice } = useCurrency();
  const formatted = formatPrice(amount, { compact: true });

  if (variant === "plain") {
    return (
      <span className={`inline-flex items-baseline gap-1 ${className}`}>
        <span className="font-bold text-[#14171A]">{formatted}</span>
        {perDay && <span className="text-xs font-medium text-[#64748B]">/ day</span>}
      </span>
    );
  }

  if (variant === "inverted") {
    return (
      <span className={`inline-flex items-baseline gap-1 ${className}`}>
        <span className="font-display text-2xl sm:text-3xl text-[#0F3D2E] leading-none">
          {formatted}
        </span>
        {perDay && <span className="text-xs font-medium text-[#64748B]">/ day</span>}
      </span>
    );
  }

  const sizeClass =
    size === "sm"
      ? "px-3 py-1.5 text-xs"
      : size === "lg"
      ? "px-5 py-2.5 text-base"
      : "px-4 py-2 text-sm";

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-[#0F3D2E] text-white font-semibold whitespace-nowrap ${sizeClass} ${className}`}
    >
      <span className="font-bold">{formatted}</span>
      {perDay && <span className="font-normal text-white/85">/ day</span>}
    </span>
  );
}
