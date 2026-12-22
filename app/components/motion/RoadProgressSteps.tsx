"use client";

import React, { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";

const STEPS = [
  {
    number: "1",
    title: "Choose Your Vehicle",
    description: "Browse our wide selection of cars, bikes, and pickups",
    threshold: 0.05,
  },
  {
    number: "2",
    title: "Book Instantly",
    description: "Select your dates and complete the booking in minutes",
    threshold: 0.5,
  },
  {
    number: "3",
    title: "Hit the Road",
    description: "Pick up your vehicle and start your adventure",
    threshold: 0.95,
  },
] as const;

export default function RoadProgressSteps() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 82%", "end 58%"],
  });

  const lineScale = useTransform(scrollYProgress, [0.15, 0.85], [0, 1]);

  const circleBg0 = useTransform(lineScale, [0, 0.05, 0.08], ["#161A1F", "#F5C518", "#F5C518"]);
  const circleBg1 = useTransform(lineScale, [0.42, 0.5, 0.55], ["#161A1F", "#F5C518", "#F5C518"]);
  const circleBg2 = useTransform(lineScale, [0.85, 0.95, 1], ["#161A1F", "#F5C518", "#F5C518"]);

  const circleText0 = useTransform(lineScale, [0, 0.05, 0.08], ["#F4F1EA", "#0D0F12", "#0D0F12"]);
  const circleText1 = useTransform(lineScale, [0.42, 0.5, 0.55], ["#F4F1EA", "#0D0F12", "#0D0F12"]);
  const circleText2 = useTransform(lineScale, [0.85, 0.95, 1], ["#F4F1EA", "#0D0F12", "#0D0F12"]);

  const circleBorder0 = useTransform(lineScale, [0, 0.05], ["#434A54", "#F5C518"]);
  const circleBorder1 = useTransform(lineScale, [0.42, 0.5], ["#434A54", "#F5C518"]);
  const circleBorder2 = useTransform(lineScale, [0.85, 0.95], ["#434A54", "#F5C518"]);

  const circleBgs = [circleBg0, circleBg1, circleBg2];
  const circleTexts = [circleText0, circleText1, circleText2];
  const circleBorders = [circleBorder0, circleBorder1, circleBorder2];

  return (
    <div ref={containerRef} className="relative">
      {/* DESKTOP horizontal dashed road line behind the circles (z-0), never over text */}
      <div
        aria-hidden="true"
        className="hidden md:block pointer-events-none absolute z-0 top-7 left-[calc(16.666%)] right-[calc(16.666%)] h-[3px] -translate-y-1/2"
      >
        {/* Subtle asphalt track */}
        <div
          className="absolute inset-0 opacity-35"
          style={{
            backgroundImage:
              "repeating-linear-gradient(to right, #434A54 0, #434A54 14px, transparent 14px, transparent 26px)",
          }}
        />
        {/* Scroll-linked yellow dashed road line */}
        <motion.div
          className="absolute inset-0 origin-left"
          style={{
            scaleX: prefersReduced ? 1 : lineScale,
            backgroundImage:
              "repeating-linear-gradient(to right, #F5C518 0, #F5C518 14px, transparent 14px, transparent 26px)",
          }}
        />
      </div>

      {/* MOBILE vertical dashed road line behind the circles (z-0), never over text */}
      <div
        aria-hidden="true"
        className="md:hidden pointer-events-none absolute z-0 left-7 top-7 bottom-7 w-[3px] -translate-x-1/2"
      >
        <div
          className="absolute inset-0 opacity-35"
          style={{
            backgroundImage:
              "repeating-linear-gradient(to bottom, #434A54 0, #434A54 12px, transparent 12px, transparent 22px)",
          }}
        />
        <motion.div
          className="absolute inset-0 origin-top"
          style={{
            scaleY: prefersReduced ? 1 : lineScale,
            backgroundImage:
              "repeating-linear-gradient(to bottom, #F5C518 0, #F5C518 12px, transparent 12px, transparent 22px)",
          }}
        />
      </div>

      {/* 3 Equal Columns Side by Side on Desktop */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-10">
        {STEPS.map((step, i) => (
          <div
            key={step.number}
            className="flex flex-row md:flex-col items-start md:items-center gap-5 md:gap-0 md:text-center"
          >
            {/* Circle (z-10, sits directly over the road line) */}
            <motion.div
              style={
                prefersReduced
                  ? {
                      backgroundColor: "#F5C518",
                      color: "#0D0F12",
                      borderColor: "#F5C518",
                    }
                  : {
                      backgroundColor: circleBgs[i],
                      color: circleTexts[i],
                      borderColor: circleBorders[i],
                    }
              }
              className="relative z-10 w-14 h-14 shrink-0 rounded-full border-2 flex items-center justify-center font-display text-2xl shadow-[0_0_0_8px_#0D0F12]"
            >
              {step.number}
            </motion.div>

            {/* Step Copy (below circle on desktop, right of circle on mobile) */}
            <div className="pt-1 md:pt-7 md:px-2">
              <p className="poster-kicker text-[#A7ADB6] mb-1.5">Step 0{step.number}</p>
              <h3 className="poster-h3 text-[#F4F1EA] mb-2.5">{step.title}</h3>
              <p className="text-[#A7ADB6] text-base leading-relaxed max-w-xs md:mx-auto">
                {step.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
