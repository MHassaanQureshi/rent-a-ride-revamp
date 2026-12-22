"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, PanInfo, useReducedMotion, useScroll, useTransform } from "motion/react";
import { CalendarDays, ChevronRight, Search, Sparkles } from "lucide-react";
import { useCurrency } from "../CurrencyProvider";
import BottomSheet from "./BottomSheet";

export interface FeaturedVehicle {
  _id: string;
  name: string;
  model: string;
  fuel_type: string;
  Vehicletype: string;
  city?: string;
  price: number;
  image: string[];
  availability?: string;
}

const EASE: [number, number, number, number] = [0.2, 0.7, 0.2, 1];

export default function HeroShowcase({
  featuredVehicles,
  onOpenAgent,
  agentEnabled = true,
}: {
  isSignedIn?: boolean;
  featuredVehicles: FeaturedVehicle[];
  onOpenAgent?: () => void;
  agentEnabled?: boolean;
}) {
  const heroRef = useRef<HTMLElement | null>(null);
  const prefersReduced = useReducedMotion();
  const { formatPrice } = useCurrency();
  const [active, setActive] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [city, setCity] = useState("");
  const [type, setType] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const openAgent = () => {
    if (onOpenAgent) onOpenAgent();
    else window.dispatchEvent(new CustomEvent("openRideConcierge"));
  };

  const items = featuredVehicles.length
    ? featuredVehicles.slice(0, 3)
    : [{
        _id: "",
        name: "Explore Our Fleet",
        model: "Premium Vehicles",
        fuel_type: "Petrol / Diesel",
        Vehicletype: "car",
        city: "",
        price: 15000,
        image: ["/a2be3940-e748-45e5-bd83-c9a4e304224c.png"],
      }];

  const current = items[active % items.length];
  const img = current.image?.[0] || "/a2be3940-e748-45e5-bd83-c9a4e304224c.png";

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const photoY = useTransform(scrollYProgress, [0, 1], [0, prefersReduced ? 0 : 24]);

  const paginate = (dir: number) => {
    if (items.length < 2) return;
    setActive((value) => (value + dir + items.length) % items.length);
  };

  const onDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x < -55 || info.velocity.x < -400) paginate(1);
    if (info.offset.x > 55 || info.velocity.x > 400) paginate(-1);
  };

  const searchHref = () => {
    const params = new URLSearchParams();
    if (city) params.set("city", city);
    if (type) params.set("vehicletype", type);
    if (startDate) params.set("from", startDate);
    if (endDate) params.set("to", endDate);
    return `/listing${params.size ? `?${params}` : ""}`;
  };

  return (
    <>
      <section ref={heroRef} className="px-3 md:px-6 pt-16 md:pt-[88px] pb-10 md:pb-14 bg-[#F6F5F2]">
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: EASE }}
          className="relative mx-auto max-w-[1380px] h-[520px] md:h-[calc(100vh-104px)] md:min-h-[540px] md:max-h-[680px] overflow-hidden rounded-[24px] md:rounded-[28px] bg-[#0B2E22]"
        >
          <AnimatePresence initial={false} mode="sync">
            <motion.img
              key={current._id || active}
              src={img}
              alt={current.name}
              drag={items.length > 1 && !prefersReduced ? "x" : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.16}
              onDragEnd={onDragEnd}
              initial={prefersReduced ? { opacity: 1 } : { opacity: 0, scale: 1.06, x: 12 }}
              animate={{ opacity: 1, scale: prefersReduced ? 1 : 1.035, x: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 1, x: -12 }}
              transition={{ duration: prefersReduced ? 0.01 : 0.65, ease: EASE }}
              style={{ y: photoY }}
              className="absolute inset-0 h-full w-full object-cover cursor-grab active:cursor-grabbing"
              draggable={false}
            />
          </AnimatePresence>

          <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(11,46,34,.78)_0%,rgba(11,46,34,.28)_58%,rgba(17,94,89,.18)_100%)]" />
          <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-[rgba(11,46,34,.82)] to-transparent" />

          <div className="absolute inset-0 p-5 md:p-10 flex flex-col">
            <div className="max-w-[620px]">
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15, duration: 0.45 }}
                className="inline-flex items-center gap-2 rounded-full bg-white/20 border border-white/30 px-3 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-white backdrop-blur-md"
              >
                <span className="h-2 w-2 rounded-full bg-[#10B981] shadow-[0_0_0_5px_rgba(16,185,129,.18)]" />
                Karachi · Lahore · Islamabad
              </motion.div>

              <div className="overflow-hidden mt-4">
                <motion.h1
                  initial={prefersReduced ? false : { y: "110%" }}
                  animate={{ y: "0%" }}
                  transition={{ delay: 0.2, duration: 0.6, ease: EASE }}
                  className="font-display text-[34px] md:text-[56px] lg:text-[64px] leading-[1.02] text-white"
                >
                  Rent Your Dream Ride
                </motion.h1>
              </div>

              <motion.p
                initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.32, duration: 0.45 }}
                className="mt-3 max-w-xl text-sm md:text-base leading-relaxed text-white/85"
              >
                Experience the freedom of the open road with our premium fleet of vehicles.
              </motion.p>

              {agentEnabled && (
                <motion.button
                  type="button"
                  onClick={openAgent}
                  initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.48, duration: 0.4 }}
                  className="mt-4 min-h-[44px] inline-flex items-center gap-2 rounded-full bg-white/18 border border-white/30 px-4 text-sm font-semibold text-white backdrop-blur-md"
                >
                  <Sparkles className="h-4 w-4 text-[#10B981]" />
                  Or ask AI to book for you
                </motion.button>
              )}
            </div>

            {/* Desktop featured switcher */}
            <div className="hidden md:flex absolute right-10 top-10 w-[250px] flex-col gap-2.5">
              {items.map((vehicle, index) => (
                <motion.button
                  key={vehicle._id || index}
                  type="button"
                  onClick={() => setActive(index)}
                  initial={prefersReduced ? false : { opacity: 0, x: 32 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.42 + index * 0.08, duration: 0.45 }}
                  className={`relative flex h-[76px] items-center gap-3 rounded-[18px] border p-2 text-left backdrop-blur-md transition-colors ${
                    index === active ? "border-white bg-white/22" : "border-white/20 bg-white/10"
                  }`}
                >
                  {index === active && (
                    <motion.span layoutId="hero-active" className="absolute inset-0 rounded-[18px] border border-white/60" />
                  )}
                  <img src={vehicle.image?.[0] || img} alt="" className="relative h-14 w-[68px] rounded-[12px] object-cover" />
                  <span className="relative min-w-0">
                    <span className="block truncate text-sm font-bold text-white">{vehicle.name}</span>
                    <span className="mt-1 block text-xs font-semibold text-white/80">
                      {formatPrice(vehicle.price, { compact: true })} / day
                    </span>
                  </span>
                </motion.button>
              ))}
            </div>

            {/* Active vehicle / mobile dots */}
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.58, duration: 0.45 }}
              className="mt-auto mb-[118px] md:mb-[104px] md:mr-[270px]"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="max-w-[280px] truncate font-display text-xl md:text-2xl text-white">
                  {current.name}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-3 py-1.5 text-xs font-bold text-[#059669]">
                  <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                  Available · {formatPrice(current.price, { compact: true })} / day
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between md:justify-start">
                <Link
                  href={current._id ? `/listing/${current._id}` : "/listing"}
                  className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-white px-5 text-sm font-bold text-[#0F3D2E]"
                >
                  View car <ChevronRight className="h-4 w-4" />
                </Link>
                <div className="flex items-center gap-1.5 md:hidden">
                  {items.map((vehicle, index) => (
                    <button
                      type="button"
                      key={vehicle._id || index}
                      onClick={() => setActive(index)}
                      aria-label={`Show featured vehicle ${index + 1}`}
                      className={`h-2 rounded-full transition-all ${index === active ? "w-7 bg-white" : "w-2 bg-white/50"}`}
                    />
                  ))}
                  <span className="ml-1 text-xs font-bold text-white">{active + 1} / {items.length}</span>
                </div>
              </div>
            </motion.div>

            {/* Desktop search dock */}
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.65, duration: 0.5, ease: EASE }}
              className="hidden md:grid absolute inset-x-10 bottom-5 grid-cols-[1fr_1fr_1fr_1fr_auto] items-end gap-2 rounded-[24px] border border-white/30 bg-white/88 p-3 shadow-[0_12px_30px_rgba(20,23,26,.16)] backdrop-blur-md"
            >
              {[
                { label: "City", value: city, set: setCity, options: ["", "Karachi", "Lahore", "Islamabad"] },
                { label: "Type", value: type, set: setType, options: ["", "car", "bike", "pickup"] },
              ].map((field) => (
                <label key={field.label} className="px-2 text-xs font-bold uppercase tracking-wider text-[#64748B]">
                  {field.label}
                  <select
                    value={field.value}
                    onChange={(event) => field.set(event.target.value)}
                    className="mt-1 h-11 w-full rounded-[12px] border border-[#E5E7EB] bg-white px-3 text-sm font-semibold normal-case tracking-normal text-[#14171A]"
                  >
                    {field.options.map((option) => (
                      <option key={option} value={option}>{option ? (option === "car" ? "Cars" : option === "bike" ? "Bikes" : option === "pickup" ? "Pickups" : option) : "All"}</option>
                    ))}
                  </select>
                </label>
              ))}
              <label className="px-2 text-xs font-bold uppercase tracking-wider text-[#64748B]">
                Pick-up
                <input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} className="mt-1 h-11 w-full rounded-[12px] border border-[#E5E7EB] bg-white px-3 text-sm font-semibold normal-case tracking-normal" />
              </label>
              <label className="px-2 text-xs font-bold uppercase tracking-wider text-[#64748B]">
                Return
                <input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} className="mt-1 h-11 w-full rounded-[12px] border border-[#E5E7EB] bg-white px-3 text-sm font-semibold normal-case tracking-normal" />
              </label>
              <Link href={searchHref()} className="h-11 px-5 rounded-[12px] bg-[linear-gradient(135deg,#0F3D2E,#115E59)] text-white inline-flex items-center justify-center gap-2 text-sm font-bold whitespace-nowrap">
                Search Fleet <ChevronRight className="h-4 w-4" />
              </Link>
            </motion.div>

            {/* Mobile search pill */}
            <motion.button
              type="button"
              onClick={() => setSearchOpen(true)}
              initial={prefersReduced ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.65, duration: 0.45 }}
              className="md:hidden absolute inset-x-5 bottom-[92px] h-[58px] rounded-full border border-white/30 bg-white/90 px-4 text-left text-sm font-semibold text-[#64748B] shadow-[0_12px_30px_rgba(20,23,26,.16)] backdrop-blur-md flex items-center justify-between"
            >
              <span className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-[#0F3D2E]" />Where &amp; when do you need a ride?</span>
              <span className="h-10 w-10 rounded-full bg-[#0F3D2E] text-white flex items-center justify-center"><Search className="h-4 w-4" /></span>
            </motion.button>
          </div>
        </motion.div>
      </section>

      <BottomSheet open={searchOpen} onClose={() => setSearchOpen(false)} title="Find a ride" kicker="Search Fleet">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
            City
            <select value={city} onChange={(event) => setCity(event.target.value)} className="mt-1 h-[52px] w-full rounded-[14px] border border-[#E5E7EB] px-3 text-sm normal-case text-[#14171A]">
              <option value="">All cities</option><option>Karachi</option><option>Lahore</option><option>Islamabad</option>
            </select>
          </label>
          <label className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
            Type
            <select value={type} onChange={(event) => setType(event.target.value)} className="mt-1 h-[52px] w-full rounded-[14px] border border-[#E5E7EB] px-3 text-sm normal-case text-[#14171A]">
              <option value="">All</option><option value="car">Cars</option><option value="bike">Bikes</option><option value="pickup">Pickups</option>
            </select>
          </label>
          <label className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
            Pick-up
            <input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} className="mt-1 h-[52px] w-full rounded-[14px] border border-[#E5E7EB] px-3 text-sm normal-case" />
          </label>
          <label className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
            Return
            <input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} className="mt-1 h-[52px] w-full rounded-[14px] border border-[#E5E7EB] px-3 text-sm normal-case" />
          </label>
        </div>
        <div className="mt-5 flex flex-col gap-3">
          <Link href={searchHref()} onClick={() => setSearchOpen(false)} className="min-h-[52px] rounded-full bg-[linear-gradient(135deg,#0F3D2E,#115E59)] text-white text-sm font-bold flex items-center justify-center gap-2">
            Search Fleet <ChevronRight className="h-4 w-4" />
          </Link>
          {agentEnabled && (
            <button type="button" onClick={() => { setSearchOpen(false); openAgent(); }} className="min-h-[52px] rounded-full border border-[#10B981] text-[#0F3D2E] text-sm font-bold flex items-center justify-center gap-2">
              <Sparkles className="h-4 w-4 text-[#10B981]" />Or ask AI to book for you
            </button>
          )}
        </div>
      </BottomSheet>
    </>
  );
}
