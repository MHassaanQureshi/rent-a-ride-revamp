"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion, PanInfo } from "motion/react";
import { X } from "lucide-react";

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  kicker?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export default function BottomSheet({
  open,
  onClose,
  title,
  kicker,
  children,
  maxWidthClass = "md:max-w-lg",
}: BottomSheetProps) {
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 90 || info.velocity.y > 500) {
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[90] flex items-end md:items-center justify-center md:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={title || "Dialog"}
        >
          {/* Backdrop */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#14171A]/40 backdrop-blur-[2px]"
          />

          {/* Mobile Sheet / Desktop Centred Dialog */}
          <motion.div
            initial={
              prefersReduced
                ? false
                : { y: "100%", opacity: 0.9 }
            }
            animate={{ y: 0, opacity: 1 }}
            exit={
              prefersReduced
                ? { opacity: 0 }
                : { y: "100%", opacity: 0.85 }
            }
            transition={
              prefersReduced
                ? { duration: 0.01 }
                : { type: "spring", damping: 32, stiffness: 320 }
            }
            drag={prefersReduced ? false : "y"}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.45 }}
            onDragEnd={handleDragEnd}
            className={`relative z-10 w-full ${maxWidthClass} max-h-[90svh] overflow-y-auto bg-white text-[#14171A] rounded-t-[28px] md:rounded-[24px] border border-[#E5E7EB] shadow-[0_18px_50px_rgba(20,23,26,0.18)] px-5 sm:px-6 pt-3 pb-[calc(24px+env(safe-area-inset-bottom))] md:py-6`}
          >
            {/* Mobile Drag Handle */}
            <div className="md:hidden flex justify-center pb-3">
              <span aria-hidden="true" className="w-10 h-1.5 rounded-full bg-[#E5E7EB]" />
            </div>

            {(title || kicker) && (
              <div className="flex items-start justify-between gap-3 mb-4 pb-3 border-b border-[#E5E7EB]">
                <div>
                  {kicker && <p className="showroom-kicker mb-1">{kicker}</p>}
                  {title && <h3 className="showroom-h3 text-[#14171A]">{title}</h3>}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close"
                  className="w-10 h-10 shrink-0 rounded-full bg-[#F6F5F2] hover:bg-[#E5E7EB] text-[#14171A] flex items-center justify-center transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
