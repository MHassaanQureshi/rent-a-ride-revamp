"use client";

import React, { useEffect, useRef, useState } from "react";
import { animate, useInView, useReducedMotion } from "motion/react";

interface CountUpStatProps {
  value: number;
  suffix?: string;
  decimals?: number;
  duration?: number;
  className?: string;
}

export default function CountUpStat({
  value,
  suffix = "",
  decimals = 0,
  duration = 1.4,
  className = "",
}: CountUpStatProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState<string>(() =>
    decimals > 0 ? value.toFixed(decimals) : String(Math.round(value))
  );

  useEffect(() => {
    if (prefersReduced) {
      setDisplay(decimals > 0 ? value.toFixed(decimals) : String(Math.round(value)));
      return;
    }
    if (!inView) return;

    const controls = animate(0, value, {
      duration,
      ease: [0.2, 0.7, 0.2, 1],
      onUpdate: (latest) => {
        setDisplay(
          decimals > 0 ? latest.toFixed(decimals) : String(Math.round(latest))
        );
      },
    });

    return () => controls.stop();
  }, [inView, value, decimals, duration, prefersReduced]);

  return (
    <span ref={ref} className={className}>
      {display}
      {suffix}
    </span>
  );
}
