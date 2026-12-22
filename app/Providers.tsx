"use client";

import React from "react";
import { SessionProvider } from "next-auth/react";
import MotionProvider from "./components/motion/MotionProvider";
import { ToastProvider } from "./components/ToastProvider";
import { CurrencyProvider } from "./components/CurrencyProvider";

export function Provider({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <MotionProvider>
        <CurrencyProvider>
          <ToastProvider>{children}</ToastProvider>
        </CurrencyProvider>
      </MotionProvider>
    </SessionProvider>
  );
}
