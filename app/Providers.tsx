"use client";

import React from "react";
import { SessionProvider } from "next-auth/react";
import MotionProvider from "./components/motion/MotionProvider";
import { ToastProvider } from "./components/ToastProvider";

export function Provider({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <MotionProvider>
        <ToastProvider>{children}</ToastProvider>
      </MotionProvider>
    </SessionProvider>
  );
}
