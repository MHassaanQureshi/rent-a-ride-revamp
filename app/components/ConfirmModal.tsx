"use client";

import React from "react";
import BottomSheet from "./motion/BottomSheet";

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
  return (
    <BottomSheet
      open={open}
      onClose={onCancel}
      kicker="Confirm"
      title={title}
      maxWidthClass="md:max-w-md"
    >
      <p className="text-sm text-[#64748B] leading-relaxed mb-6">{description}</p>
      <div className="flex flex-col-reverse sm:flex-row gap-2.5 sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="min-h-[46px] px-5 rounded-full border border-[#E5E7EB] text-[#14171A] hover:bg-[#F6F5F2] text-sm font-semibold transition-colors disabled:opacity-50"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className={`min-h-[46px] px-6 rounded-full text-sm font-semibold transition-colors disabled:opacity-50 ${
            danger
              ? "bg-[#DC2626] text-white hover:bg-[#B91C1C]"
              : "bg-[#0F3D2E] text-white hover:bg-[#0B2E22]"
          }`}
        >
          {loading ? "Working..." : confirmLabel}
        </button>
      </div>
    </BottomSheet>
  );
}
