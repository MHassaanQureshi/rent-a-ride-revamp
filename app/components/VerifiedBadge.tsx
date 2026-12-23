"use client";

import React from "react";
import { motion, useReducedMotion } from "motion/react";
import { Check } from "lucide-react";

export default function VerifiedBadge({
  status,
  compact = false,
}: {
  status?: string;
  compact?: boolean;
}) {
  const reduced = useReducedMotion();
  if (status !== "verified") return null;
  return (
    <motion.span
      initial={reduced ? false : { opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`inline-flex items-center gap-1 rounded-full border border-[#10B981]/25 bg-[#ECFDF5] text-[#065F46] font-bold ${
        compact ? "px-2 py-1 text-[10px]" : "px-2.5 py-1.5 text-xs"
      }`}
    >
      <Check className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} />
      Verified
    </motion.span>
  );
}
