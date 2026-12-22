"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

type ToastVariant = "success" | "error" | "info";

interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  toast: (message: string, variant?: ToastVariant) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback((message: string, variant: ToastVariant = "info") => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setItems((prev) => [...prev.slice(-3), { id, message, variant }]);
    setTimeout(() => {
      setItems((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const value: ToastContextValue = {
    toast,
    success: (m) => toast(m, "success"),
    error: (m) => toast(m, "error"),
    info: (m) => toast(m, "info"),
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      {/* Top on mobile (below top bar), bottom-right on desktop */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed top-16 left-4 right-4 md:top-auto md:left-auto md:bottom-6 md:right-6 z-[110] flex flex-col gap-2 md:w-80 pointer-events-none"
      >
        <AnimatePresence mode="popLayout">
          {items.map((item) => {
            const borderClass =
              item.variant === "success"
                ? "border-l-[#059669]"
                : item.variant === "error"
                ? "border-l-[#DC2626]"
                : "border-l-[#D97706]";
            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: [0.2, 0.7, 0.2, 1] }}
                className={`pointer-events-auto flex items-start gap-3 bg-white text-[#14171A] border border-[#E5E7EB] border-l-4 ${borderClass} rounded-[16px] px-4 py-3 shadow-[0_12px_30px_rgba(20,23,26,0.12)]`}
                role="status"
              >
                {item.variant === "success" && (
                  <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                )}
                {item.variant === "error" && (
                  <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                )}
                {item.variant === "info" && (
                  <Info className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                )}
                <p className="text-sm font-medium leading-snug flex-1">{item.message}</p>
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  aria-label="Dismiss message"
                  className="text-[#64748B] hover:text-[#14171A] p-0.5 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      toast: () => {},
      success: () => {},
      error: () => {},
      info: () => {},
    };
  }
  return ctx;
}
