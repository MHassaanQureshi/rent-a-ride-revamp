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
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 max-w-[calc(100vw-2.5rem)] w-80 pointer-events-none"
      >
        <AnimatePresence mode="popLayout">
          {items.map((item) => {
            const borderClass =
              item.variant === "success"
                ? "border-l-[#1F7A4D]"
                : item.variant === "error"
                ? "border-l-[#C2412D]"
                : "border-l-[#F5C518]";
            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                transition={{ duration: 0.22, ease: [0.2, 0.7, 0.2, 1] }}
                className={`pointer-events-auto flex items-start gap-3 bg-[#0D0F12] text-[#F4F1EA] border border-[#2C323A] border-l-4 ${borderClass} rounded-[6px] px-4 py-3 shadow-lg`}
                role="status"
              >
                {item.variant === "success" && (
                  <CheckCircle2 className="w-4 h-4 text-[#7DE2AC] shrink-0 mt-0.5" />
                )}
                {item.variant === "error" && (
                  <AlertCircle className="w-4 h-4 text-[#FFABA0] shrink-0 mt-0.5" />
                )}
                {item.variant === "info" && (
                  <Info className="w-4 h-4 text-[#F5C518] shrink-0 mt-0.5" />
                )}
                <p className="text-sm leading-snug flex-1">{item.message}</p>
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  aria-label="Dismiss message"
                  className="text-[#A7ADB6] hover:text-[#F4F1EA] p-0.5 transition-colors"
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
