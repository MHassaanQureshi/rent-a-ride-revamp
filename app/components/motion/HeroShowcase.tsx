"use client";

import React, { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Car } from "lucide-react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import CountUpStat from "./CountUpStat";

interface HeroShowcaseProps {
  isSignedIn: boolean;
}

const EASE: [number, number, number, number] = [0.2, 0.7, 0.2, 1];

export default function HeroShowcase({ isSignedIn }: HeroShowcaseProps) {
  const heroRef = useRef<HTMLElement | null>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });

  const photoY = useTransform(scrollYProgress, [0, 1], [0, prefersReduced ? 0 : 60]);
  const titleY = useTransform(scrollYProgress, [0, 1], [0, prefersReduced ? 0 : -80]);
  const titleOpacity = useTransform(
    scrollYProgress,
    [0, 0.75],
    [1, prefersReduced ? 1 : 0.25]
  );

  return (
    <section
      ref={heroRef}
      className="relative bg-[#0D0F12] text-[#F4F1EA] pt-[68px] sm:pt-[72px] pb-3 md:pb-4 px-2.5 sm:px-5 md:px-6 min-h-[100svh] flex flex-col justify-between overflow-x-clip"
    >
      {/* Inner Showroom Window Frame */}
      <div className="relative flex-1 flex flex-col justify-between max-w-[1440px] w-full mx-auto px-3 sm:px-6 md:px-8 pt-4 sm:pt-5 pb-3 md:pb-4">
        {/* Animated Hairline Frame Border */}
        <motion.div
          aria-hidden="true"
          initial={prefersReduced ? false : { opacity: 0, scale: 0.985 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, ease: EASE }}
          className="pointer-events-none absolute inset-0 border border-[#2C323A] rounded-[4px]"
        />

        {/* 4 Lane-Yellow L-Shaped Corner Markers */}
        <motion.span
          aria-hidden="true"
          initial={prefersReduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.08 }}
          className="pointer-events-none absolute -top-[1px] -left-[1px] w-5 h-5 border-t-2 border-l-2 border-[#F5C518]"
        />
        <motion.span
          aria-hidden="true"
          initial={prefersReduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.08 }}
          className="pointer-events-none absolute -top-[1px] -right-[1px] w-5 h-5 border-t-2 border-r-2 border-[#F5C518]"
        />
        <motion.span
          aria-hidden="true"
          initial={prefersReduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.08 }}
          className="pointer-events-none absolute -bottom-[1px] -left-[1px] w-5 h-5 border-b-2 border-l-2 border-[#F5C518]"
        />
        <motion.span
          aria-hidden="true"
          initial={prefersReduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.08 }}
          className="pointer-events-none absolute -bottom-[1px] -right-[1px] w-5 h-5 border-b-2 border-r-2 border-[#F5C518]"
        />

        {/* Top Kicker Row + Title (moves faster on scroll) */}
        <motion.div
          style={{ y: titleY, opacity: titleOpacity }}
          className="relative z-10 text-center"
        >
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.25, ease: EASE }}
            className="flex items-center justify-between gap-2 text-[#A7ADB6] poster-kicker mb-2 sm:mb-3"
          >
            <span className="hidden sm:inline">01 / Rent A Ride</span>
            <span className="mx-auto sm:mx-0">Cars · Bikes · Pickups</span>
          </motion.div>

          {/* Masked Headline Rise */}
          <div className="overflow-hidden">
            <motion.h1
              initial={prefersReduced ? false : { y: "110%" }}
              animate={{ y: "0%" }}
              transition={{ duration: 0.6, delay: 0.2, ease: EASE }}
              className="poster-h1 text-[#F4F1EA] tracking-[0.02em] leading-[0.95]"
            >
              <span className="inline sm:hidden block">Rent Your</span>
              <span className="inline sm:hidden block text-[#F5C518]">Dream Ride</span>
              <span className="hidden sm:inline">Rent Your Dream Ride</span>
            </motion.h1>
          </div>

          {/* Short Lane-Yellow Dash */}
          <motion.div
            aria-hidden="true"
            initial={prefersReduced ? false : { scaleX: 0, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ duration: 0.45, delay: 0.45, ease: EASE }}
            className="mx-auto mt-2.5 sm:mt-3 mb-2 sm:mb-3 h-[3px] w-14 bg-[#F5C518] origin-center"
          />

          <motion.p
            initial={prefersReduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.35, ease: EASE }}
            className="text-sm sm:text-[15px] md:text-base text-[#D4D8DF] max-w-2xl mx-auto leading-snug sm:leading-relaxed"
          >
            Experience the freedom of the open road with our premium fleet of vehicles.
            From economy to luxury, we&apos;ve got you covered.
          </motion.p>
        </motion.div>

        {/* Centered Bright Photo Window (never crops head or wheels!) */}
        <motion.div
          style={{ y: photoY }}
          className="relative z-10 my-3 sm:my-4 flex-1 flex items-center justify-center min-h-0"
        >
          <motion.div
            initial={
              prefersReduced
                ? false
                : { clipPath: "inset(0 50% 0 50%)", opacity: 0.85 }
            }
            animate={{ clipPath: "inset(0 0% 0 0%)", opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.5, ease: EASE }}
            className="relative w-full max-w-[920px] h-[clamp(190px,36vh,360px)] sm:h-[clamp(220px,40vh,410px)] lg:h-[clamp(230px,42vh,410px)] bg-white border border-[#2C323A] rounded-[8px] overflow-hidden shadow-[0_18px_50px_rgba(0,0,0,0.45)]"
          >
            <motion.div
              initial={prefersReduced ? false : { scale: 1.05 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.9, delay: 0.5, ease: EASE }}
              className="relative w-full h-full"
            >
              <Image
                src="/a2be3940-e748-45e5-bd83-c9a4e304224c.png"
                alt="Premium vehicle collection"
                fill
                priority
                sizes="(max-width: 768px) 95vw, (max-width: 1200px) 85vw, 920px"
                className="object-contain object-center bg-white p-1 sm:p-2"
              />
            </motion.div>
          </motion.div>
        </motion.div>

        {/* Bottom Frame Rail */}
        <div className="relative z-10 border-t border-[#2C323A] pt-3 sm:pt-3.5 pb-0.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          {/* Buttons Left */}
          <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 lg:w-auto w-full">
            <motion.div
              initial={prefersReduced ? false : { y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.45, delay: 0.9, ease: EASE }}
              className="w-full sm:w-auto"
            >
              <Link
                href="/listing"
                className="group w-full sm:w-auto min-h-[46px] px-6 py-2.5 bg-[#F5C518] hover:bg-[#FFD84A] text-[#0D0F12] rounded-[6px] font-bold text-sm sm:text-base transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
              >
                Explore Vehicles
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </motion.div>

            {!isSignedIn && (
              <motion.div
                initial={prefersReduced ? false : { y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.45, delay: 0.98, ease: EASE }}
                className="w-full sm:w-auto"
              >
                <Link
                  href="/auth/register"
                  className="w-full sm:w-auto min-h-[46px] px-6 py-2.5 bg-transparent hover:bg-[#161A1F] text-[#F4F1EA] border border-[#434A54] hover:border-[#F5C518] rounded-[6px] font-semibold text-sm sm:text-base transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  List Your Vehicle
                  <Car className="w-4 h-4" />
                </Link>
              </motion.div>
            )}
          </div>

          {/* 3 Stats Right */}
          <div className="grid grid-cols-3 divide-x divide-[#2C323A] lg:w-auto w-full">
            <motion.div
              initial={prefersReduced ? false : { y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.45, delay: 1.06, ease: EASE }}
              className="pr-3 sm:pr-6 lg:px-6 text-center lg:text-left"
            >
              <div className="font-display text-2xl sm:text-3xl text-[#F5C518] leading-none">
                <CountUpStat value={500} suffix="+" />
              </div>
              <div className="text-[11px] sm:text-xs text-[#A7ADB6] uppercase tracking-wider mt-1">
                Vehicles
              </div>
            </motion.div>

            <motion.div
              initial={prefersReduced ? false : { y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.45, delay: 1.14, ease: EASE }}
              className="px-3 sm:px-6 text-center lg:text-left"
            >
              <div className="font-display text-2xl sm:text-3xl text-[#F5C518] leading-none">
                <CountUpStat value={10} suffix="K+" />
              </div>
              <div className="text-[11px] sm:text-xs text-[#A7ADB6] uppercase tracking-wider mt-1">
                Happy Clients
              </div>
            </motion.div>

            <motion.div
              initial={prefersReduced ? false : { y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.45, delay: 1.22, ease: EASE }}
              className="pl-3 sm:pl-6 lg:pr-0 text-center lg:text-left"
            >
              <div className="font-display text-2xl sm:text-3xl text-[#F5C518] leading-none">
                <CountUpStat value={4.9} decimals={1} suffix="★" />
              </div>
              <div className="text-[11px] sm:text-xs text-[#A7ADB6] uppercase tracking-wider mt-1">
                Rating
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
