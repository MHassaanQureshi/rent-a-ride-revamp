"use client";

import React from "react";
import { motion, useReducedMotion } from "motion/react";

type RevealVariant = "rise" | "mask" | "clip" | "pop";

interface ScrollRevealProps {
  children: React.ReactNode;
  variant?: RevealVariant;
  delay?: number;
  duration?: number;
  className?: string;
  amount?: "some" | number;
}

const EASE: [number, number, number, number] = [0.2, 0.7, 0.2, 1];

export default function ScrollReveal({
  children,
  variant = "rise",
  delay = 0,
  duration = 0.55,
  className = "",
  amount = "some",
}: ScrollRevealProps) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  if (variant === "mask") {
    return (
      <div className={`overflow-hidden ${className}`}>
        <motion.div
          initial={{ y: "105%", opacity: 0 }}
          whileInView={{ y: "0%", opacity: 1 }}
          viewport={{ once: true, amount }}
          transition={{ duration: duration + 0.05, delay, ease: EASE }}
        >
          {children}
        </motion.div>
      </div>
    );
  }

  if (variant === "clip") {
    return (
      <motion.div
        className={className}
        initial={{ clipPath: "inset(0 0 100% 0)", opacity: 0.45 }}
        whileInView={{ clipPath: "inset(0 0 0% 0)", opacity: 1 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: duration + 0.15, delay, ease: EASE }}
      >
        {children}
      </motion.div>
    );
  }

  if (variant === "pop") {
    return (
      <motion.div
        className={className}
        initial={{ scale: 0.96, y: 12, opacity: 0 }}
        whileInView={{ scale: 1, y: 0, opacity: 1 }}
        viewport={{ once: true, amount }}
        transition={{ duration: 0.42, delay, ease: EASE }}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      className={className}
      initial={{ y: 24, opacity: 0 }}
      whileInView={{ y: 0, opacity: 1 }}
      viewport={{ once: true, amount }}
      transition={{ duration, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}
