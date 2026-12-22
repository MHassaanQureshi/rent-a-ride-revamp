"use client";

import React, { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";

const STEPS = [
  {
    number: "1",
    title: "Choose Your Vehicle",
    description: "Browse our wide selection of cars, bikes, and pickups",
  },
  {
    number: "2",
    title: "Book Instantly",
    description: "Select your dates and complete the booking in minutes",
  },
  {
    number: "3",
    title: "Hit the Road",
    description: "Pick up your vehicle and start your adventure",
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

  const circleBg0 = useTransform(lineScale, [0, 0.05, 0.08], ["#FFFFFF", "#0F3D2E", "#0F3D2E"]);
  const circleBg1 = useTransform(lineScale, [0.42, 0.5, 0.55], ["#FFFFFF", "#0F3D2E", "#0F3D2E"]);
  const circleBg2 = useTransform(lineScale, [0.85, 0.95, 1], ["#FFFFFF", "#0F3D2E", "#0F3D2E"]);

  const circleText0 = useTransform(lineScale, [0, 0.05, 0.08], ["#0F3D2E", "#FFFFFF", "#FFFFFF"]);
  const circleText1 = useTransform(lineScale, [0.42, 0.5, 0.55], ["#0F3D2E", "#FFFFFF", "#FFFFFF"]);
  const circleText2 = useTransform(lineScale, [0.85, 0.95, 1], ["#0F3D2E", "#FFFFFF", "#FFFFFF"]);

  const circleBorder0 = useTransform(lineScale, [0, 0.05], ["#E5E7EB", "#0F3D2E"]);
  const circleBorder1 = useTransform(lineScale, [0.42, 0.5], ["#E5E7EB", "#0F3D2E"]);
  const circleBorder2 = useTransform(lineScale, [0.85, 0.95], ["#E5E7EB", "#0F3D2E"]);

  const circleBgs = [circleBg0, circleBg1, circleBg2];
  const circleTexts = [circleText0, circleText1, circleText2];
  const circleBorders = [circleBorder0, circleBorder1, circleBorder2];

  return (
    <div ref={containerRef} className="relative">
      {/* Desktop horizontal emerald line behind circles (z-0), never across text */}
      <div
        aria-hidden="true"
        className="hidden md:block pointer-events-none absolute z-0 top-7 left-[calc(16.666%)] right-[calc(16.666%)] h-[2px] -translate-y-1/2 bg-[#E5E7EB] rounded-full overflow-hidden"
      >
        <motion.div
          className="absolute inset-0 bg-[#0F3D2E] origin-left rounded-full"
          style={{ scaleX: prefersReduced ? 1 : lineScale }}
        />
      </div>

      {/* Mobile vertical emerald line behind circles (z-0), never across text */}
      <div
        aria-hidden="true"
        className="md:hidden pointer-events-none absolute z-0 left-7 top-7 bottom-7 w-[2px] -translate-x-1/2 bg-[#E5E7EB] rounded-full overflow-hidden"
      >
        <motion.div
          className="absolute inset-0 bg-[#0F3D2E] origin-top rounded-full"
          style={{ scaleY: prefersReduced ? 1 : lineScale }}
        />
      </div>

      <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-10">
        {STEPS.map((step, i) => (
          <div
            key={step.number}
            className="flex flex-row md:flex-col items-start md:items-center gap-5 md:gap-0 md:text-center"
          >
            <motion.div
              style={
                prefersReduced
                  ? { backgroundColor: "#0F3D2E", color: "#FFFFFF", borderColor: "#0F3D2E" }
                  : {
                      backgroundColor: circleBgs[i],
                      color: circleTexts[i],
                      borderColor: circleBorders[i],
                    }
              }
              className="relative z-10 w-14 h-14 shrink-0 rounded-full border-2 flex items-center justify-center font-display text-xl shadow-[0_0_0_6px_#F6F5F2]"
            >
              {step.number}
            </motion.div>

            <div className="pt-1 md:pt-6 md:px-2">
              <p className="showroom-kicker mb-1.5">Step 0{step.number}</p>
              <h3 className="showroom-h3 text-[#14171A] mb-2">{step.title}</h3>
              <p className="text-[#64748B] text-base leading-relaxed max-w-xs md:mx-auto">
                {step.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
