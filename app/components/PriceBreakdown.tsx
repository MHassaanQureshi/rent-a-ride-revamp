"use client";

import React from "react";
import { useCurrency } from "./CurrencyProvider";

export default function PriceBreakdown({
  rentalAmount,
  driverFeeTotal = 0,
  platformFee,
  securityDeposit,
  totalToPay,
  compact = false,
  policy,
  refundPercent,
}: {
  rentalAmount: number;
  driverFeeTotal?: number;
  platformFee?: number | null;
  securityDeposit?: number | null;
  totalToPay: number;
  compact?: boolean;
  policy?: "flexible" | "moderate" | "strict";
  refundPercent?: number;
}) {
  const { formatPrice } = useCurrency();
  return (
    <div className={compact ? "space-y-2 text-sm" : "space-y-3"}>
      <div className="flex justify-between gap-3">
        <span className="text-[#64748B]">Rental amount</span>
        <strong className="text-[#14171A]">{formatPrice(rentalAmount)}</strong>
      </div>
      {driverFeeTotal > 0 && (
        <div className="flex justify-between gap-3">
          <span className="text-[#64748B]">Driver fee</span>
          <strong className="text-[#14171A]">{formatPrice(driverFeeTotal)}</strong>
        </div>
      )}
      {typeof platformFee === "number" && (
        <div className="flex justify-between gap-3">
          <span className="text-[#64748B]">Platform fee</span>
          <strong className="text-[#14171A]">{formatPrice(platformFee)}</strong>
        </div>
      )}
      {typeof securityDeposit === "number" && (
        <div className="flex justify-between gap-3">
          <span className="text-[#64748B]">Refundable security deposit</span>
          <strong className="text-[#14171A]">{formatPrice(securityDeposit)}</strong>
        </div>
      )}
      <div className="flex justify-between gap-3 border-t border-[#E5E7EB] pt-3">
        <span className="font-bold text-[#14171A]">Total to pay</span>
        <strong className="font-display text-xl text-[#0F3D2E]">{formatPrice(totalToPay)}</strong>
      </div>
      {typeof securityDeposit === "number" && (
        <p className="text-xs leading-relaxed text-[#64748B]">
          Your security deposit is refunded after the owner clears the return, unless approved damage is found.
        </p>
      )}
      {policy && (
        <p className="text-xs text-[#64748B]">
          Cancellation policy: <span className="capitalize">{policy}</span>.
          {typeof refundPercent === "number" &&
            ` If you cancel before pickup, you get back ${refundPercent}% of the rental and platform fee${securityDeposit ? ", plus your full deposit" : ""}.`}
        </p>
      )}
    </div>
  );
}
