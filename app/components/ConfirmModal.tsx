"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onCancel}
            className="absolute inset-0 bg-[#0D0F12]/75"
          />
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.2, 0.7, 0.2, 1] }}
            className="relative z-10 w-full max-w-md bg-[#F4F1EA] text-[#111418] border border-[#D8D2C4] rounded-[6px] p-6 shadow-2xl"
          >
            <p className="poster-kicker text-[#5B616B] mb-2">Confirm action</p>
            <h3 id="confirm-modal-title" className="poster-h3 text-[#111418] mb-3">
              {title}
            </h3>
            <p className="text-sm text-[#5B616B] leading-relaxed mb-6">{description}</p>
            <div className="ticket-divider pt-4 flex flex-col-reverse sm:flex-row gap-3 sm:justify-end">
              <button
                type="button"
                onClick={onCancel}
                disabled={loading}
                className="min-h-[44px] px-5 rounded-[6px] border border-[#111418]/25 text-[#111418] text-sm font-semibold hover:bg-[#E9E4D8] transition-colors disabled:opacity-50"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={loading}
                className={`min-h-[44px] px-5 rounded-[6px] text-sm font-bold transition-colors disabled:opacity-50 ${
                  danger
                    ? "bg-[#C2412D] text-[#F4F1EA] hover:bg-[#A63523]"
                    : "bg-[#F5C518] text-[#0D0F12] hover:bg-[#FFD84A]"
                }`}
              >
                {loading ? "Working..." : confirmLabel}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
