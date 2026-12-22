"use client";

import React, { useEffect } from "react";
import { MotionConfig } from "motion/react";

export default function MotionProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    document.documentElement.classList.add("motion-ready");
  }, []);

  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
