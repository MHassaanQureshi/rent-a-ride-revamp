"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { Bike, Car, ChevronDown, Package, Sparkles } from "lucide-react";
import ScrollReveal from "./motion/ScrollReveal";
import { useCurrency } from "./CurrencyProvider";
import VerifiedBadge from "./VerifiedBadge";

export interface HomeVehicle {
  _id: string;
  name: string;
  model: string;
  fuel_type: string;
  Vehicletype: string;
  city?: string;
  price: number;
  image: string[];
  docVerificationStatus?: string;
}

const tripOptions = [
  { id: "bike", title: "City Commute", line: "Bikes for daily rides around the city.", type: "bike", icon: Bike },
  { id: "car", title: "Family Road Trip", line: "Cars with room for family and luggage.", type: "car", icon: Car },
  { id: "pickup", title: "Heavy & Adventure", line: "Pickups for loads and rough roads.", type: "pickup", icon: Package },
] as const;

export default function HomeSections({ vehicles, isSignedIn }: { vehicles: HomeVehicle[]; isSignedIn: boolean }) {
  const { formatPrice } = useCurrency();
  const prefersReduced = useReducedMotion();
  const [trip, setTrip] = useState<string>("bike");
  const [guideTab, setGuideTab] = useState<"renter" | "owner">("renter");
  const [openGuide, setOpenGuide] = useState<number>(0);

  const matching = useMemo(
    () => vehicles.filter((vehicle) => vehicle.Vehicletype?.toLowerCase() === trip).slice(0, 3),
    [trip, vehicles]
  );

  const featured = vehicles.slice(0, 3);
  const cities = ["Karachi", "Lahore", "Islamabad"].map((city) => ({
    city,
    count: vehicles.filter((vehicle) => vehicle.city?.toLowerCase() === city.toLowerCase()).length,
    vehicle: vehicles.find((vehicle) => vehicle.city?.toLowerCase() === city.toLowerCase()),
  })).filter((item) => item.vehicle);

  const renterGuides = [
    ["Before You Drive Off", "Check the booking is \"Accepted Waiting for Delivery\". At pickup, look over the vehicle with the owner. Tap \"I Received the Vehicle\" and keep your booking details handy in Trips."],
    ["How to Return Smoothly", "Return the vehicle to the owner. Tap \"Mark Trip Complete / Returned\". Wait for the owner to confirm and check it. If the owner reports damage, you will see the damage report on your booking."],
  ];
  const ownerGuides = [
    ["Owner Handover & Damage Check Guide", "Accept the booking and confirm after the payment slip. Hand over the vehicle. When the customer marks it returned, tap \"Yes, I Received It Back\". Check the vehicle and choose \"No Damage — Clear Booking\" or \"Report Damage\" with a description and optional photos. Later tap \"Resolved & Closed\" when settled."],
  ];

  return (
    <div className="bg-[#F6F5F2]">
      {/* Browse by type */}
      <section className="py-14 md:py-20 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <ScrollReveal variant="mask" className="mb-8">
          <h2 className="showroom-h2 text-[#14171A]">Browse by Type</h2>
        </ScrollReveal>
        <div className="grid grid-cols-12 gap-4 md:gap-5">
          {[
            { title: "Cars", type: "car", span: "col-span-12 md:col-span-7", height: "h-[230px] md:h-[420px]", fallback: "/demo/car-civic.jpg" },
            { title: "Bikes", type: "bike", span: "col-span-12 sm:col-span-6 md:col-span-5", height: "h-[200px] md:h-[200px]", fallback: "/demo/bike-street.jpg" },
            { title: "Pickups", type: "pickup", span: "col-span-12 sm:col-span-6 md:col-span-5", height: "h-[200px] md:h-[200px]", fallback: "/demo/pickup-hilux.jpg" },
          ].map((card, index) => {
            const real = vehicles.find((vehicle) => vehicle.Vehicletype?.toLowerCase() === card.type);
            return (
              <ScrollReveal key={card.type} delay={index * 0.08} className={`${card.span} ${card.height}`}>
                <motion.div whileHover={prefersReduced ? undefined : { y: -6 }} className="group h-full overflow-hidden relative rounded-[24px] border border-[#E5E7EB] bg-white">
                  <motion.img
                    src={real?.image?.[0] || card.fallback}
                    alt={card.title}
                    whileHover={prefersReduced ? undefined : { scale: 1.05 }}
                    transition={{ duration: 0.45 }}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B2E22]/90 via-[#0B2E22]/10 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-5 md:p-6 text-white">
                    <span className="mb-2 block h-1 w-10 rounded-full bg-[#F97316]" />
                    <div className="flex items-end justify-between">
                      <h3 className="font-display text-3xl">{card.title}</h3>
                      <Link href={`/listing?vehicletype=${card.type}`} className="min-h-[44px] inline-flex items-center rounded-full bg-white/90 px-4 text-sm font-bold text-[#0F3D2E]">
                        Explore →
                      </Link>
                    </div>
                  </div>
                </motion.div>
              </ScrollReveal>
            );
          })}
        </div>
      </section>

      {/* Trip picker */}
      <section className="pb-14 md:pb-20 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="bg-white border border-[#E5E7EB] rounded-[28px] p-5 md:p-8">
          <ScrollReveal variant="mask">
            <h2 className="showroom-h2 text-[#14171A]">Which Ride Fits Your Trip?</h2>
          </ScrollReveal>
          <ScrollReveal delay={0.06}>
            <p className="mt-2 text-base text-[#64748B]">Choose your trip to see matching vehicles.</p>
          </ScrollReveal>
          <div className="mt-6 flex md:grid md:grid-cols-3 gap-3 overflow-x-auto no-scrollbar md:overflow-visible">
            {tripOptions.map((option) => {
              const Icon = option.icon;
              const active = trip === option.type;
              return (
                <motion.button
                  key={option.id}
                  type="button"
                  onClick={() => setTrip(option.type)}
                  whileTap={prefersReduced ? undefined : { scale: 0.98 }}
                  className={`relative min-w-[82%] md:min-w-0 min-h-[120px] rounded-[20px] border p-4 text-left ${
                    active ? "border-[#0F3D2E] bg-[#ECFDF5]" : "border-[#E5E7EB] bg-white"
                  }`}
                >
                  {active && <motion.span layoutId="trip-active" className="absolute right-4 top-4 h-2.5 w-2.5 rounded-full bg-[#10B981] shadow-[0_0_0_5px_rgba(16,185,129,.15)]" />}
                  <Icon className="h-6 w-6 text-[#F97316] mb-3" />
                  <span className="block font-display text-xl text-[#14171A]">{option.title}</span>
                  <span className="mt-1 block text-sm leading-relaxed text-[#64748B]">{option.line}</span>
                </motion.button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            <motion.div key={trip} initial={prefersReduced ? false : { opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="mt-5">
              {matching.length ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {matching.map((vehicle) => (
                    <Link key={vehicle._id} href={`/listing/${vehicle._id}`} className="flex items-center gap-3 rounded-[18px] border border-[#E5E7EB] p-3 hover:border-[#0F3D2E]">
                      <img src={vehicle.image?.[0] || "/a2be3940-e748-45e5-bd83-c9a4e304224c.png"} alt={vehicle.name} className="h-16 w-20 rounded-[12px] object-cover" />
                      <span className="min-w-0">
                        <span className="block truncate font-display text-lg text-[#14171A]">{vehicle.name}</span>
                        <span className="mt-1 block text-xs text-[#64748B]">{vehicle.city || "City not listed"}</span>
                        <span className="mt-1 block text-sm font-bold text-[#0F3D2E]">{formatPrice(vehicle.price, { compact: true })} / day</span>
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="rounded-[18px] border border-[#E5E7EB] bg-[#F6F5F2] p-5 text-sm text-[#64748B]">No vehicles found.</div>
              )}
              <Link href={`/listing?vehicletype=${trip}`} className="mt-4 inline-flex min-h-[44px] items-center text-sm font-bold text-[#0F3D2E]">See all →</Link>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* Featured fleet */}
      <section className="pb-14 md:pb-20 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="flex items-end justify-between mb-7">
          <ScrollReveal variant="mask"><h2 className="showroom-h2 text-[#14171A]">Explore Our Fleet</h2></ScrollReveal>
          <Link href="/listing" className="hidden sm:inline-flex min-h-[44px] items-center text-sm font-bold text-[#0F3D2E]">View all vehicles →</Link>
        </div>
        {featured.length ? (
          <div className="flex md:grid md:grid-cols-3 gap-4 overflow-x-auto no-scrollbar md:overflow-visible snap-x snap-mandatory">
            {featured.map((vehicle, index) => (
              <ScrollReveal key={vehicle._id} delay={index * 0.08} className="min-w-[82%] md:min-w-0 snap-center">
                <Link href={`/listing/${vehicle._id}`} className="group block h-[360px] md:h-[420px] overflow-hidden rounded-[24px] border border-[#E5E7EB] bg-white relative">
                  <motion.img src={vehicle.image?.[0] || "/a2be3940-e748-45e5-bd83-c9a4e304224c.png"} alt={vehicle.name} whileHover={prefersReduced ? undefined : { scale: 1.04 }} className="absolute inset-0 h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#14171A]/75 via-transparent to-transparent" />
                  {index === 0 && <span className="absolute left-4 top-4 rounded-full bg-[#F97316] px-3 py-1.5 text-xs font-bold text-white">Featured</span>}
                  <span className="absolute left-4 top-4 rounded-full bg-[#ECFDF5] px-3 py-1.5 text-xs font-bold text-[#059669]">Available</span>
                  {index === 0 && <style>{`.featured-none{}`}</style>}
                  <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                    <p className="text-xs font-bold uppercase tracking-wider text-white/75">{vehicle.city || "City not listed"}</p>
                    <h3 className="mt-1 font-display text-2xl">{vehicle.name}</h3>
                    <div className="mt-2"><VerifiedBadge status={vehicle.docVerificationStatus} /></div>
                    <span className="mt-3 inline-flex rounded-full bg-[#0F3D2E] px-4 py-2 text-sm font-bold">{formatPrice(vehicle.price, { compact: true })} / day</span>
                  </div>
                </Link>
              </ScrollReveal>
            ))}
          </div>
        ) : (
          <div className="rounded-[24px] border border-[#E5E7EB] bg-white p-8 text-[#64748B]">No vehicles found.</div>
        )}
        <Link href="/listing" className="mt-5 sm:hidden min-h-[48px] rounded-full border border-[#0F3D2E] text-[#0F3D2E] flex items-center justify-center text-sm font-bold">View all vehicles →</Link>
      </section>

      {/* Booking and return guide */}
      <BookingReturnGuide />

      {/* Quick guides */}
      <section className="py-14 md:py-20 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <ScrollReveal variant="mask"><h2 className="showroom-h2 text-[#14171A]">Quick Guides</h2></ScrollReveal>
        <div className="mt-7">
          <div className="relative inline-grid grid-cols-2 rounded-full bg-white border border-[#E5E7EB] p-1">
            {(["renter", "owner"] as const).map((tab) => (
              <button key={tab} type="button" onClick={() => { setGuideTab(tab); setOpenGuide(0); }} className={`relative min-h-[44px] px-5 rounded-full text-sm font-bold ${guideTab === tab ? "text-white" : "text-[#64748B]"}`}>
                {guideTab === tab && <motion.span layoutId="guide-tab" className="absolute inset-0 rounded-full bg-[#0F3D2E]" />}
                <span className="relative z-10">{tab === "renter" ? "For Renters" : "For Owners"}</span>
              </button>
            ))}
          </div>
          <div className="mt-4 grid md:grid-cols-2 gap-3">
            {(guideTab === "renter" ? renterGuides : ownerGuides).map((guide, index) => (
              <div key={guide[0]} className="rounded-[20px] border border-[#E5E7EB] bg-white overflow-hidden">
                <button type="button" onClick={() => setOpenGuide(openGuide === index ? -1 : index)} className="w-full min-h-[64px] px-5 flex items-center justify-between text-left">
                  <span className="font-display text-lg text-[#0F3D2E]">{guide[0]}</span>
                  <ChevronDown className={`h-5 w-5 text-[#F97316] transition-transform ${openGuide === index ? "rotate-180" : ""}`} />
                </button>
                <AnimatePresence initial={false}>
                  {openGuide === index && (
                    <motion.div initial={prefersReduced ? false : { height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
                      <p className="px-5 pb-5 text-sm leading-relaxed text-[#64748B] border-l-4 border-[#10B981]">{guide[1]}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="pb-14 md:pb-20 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="rounded-[28px] border border-[#E5E7EB] bg-white p-5 md:p-10">
          <ScrollReveal variant="mask"><h2 className="showroom-h2 text-[#14171A]">Why Choose Us?</h2></ScrollReveal>
          <p className="mt-2 text-base text-[#64748B]">We provide the best car rental experience with unmatched service quality</p>
          <div className="mt-8 divide-y divide-[#E5E7EB]">
            {[
              ["01", "Instant Booking", "Book your vehicle in seconds with our streamlined process"],
              ["02", "Secure & Safe", "All vehicles are insured and thoroughly maintained"],
              ["03", "24/7 Support", "Round-the-clock customer support for your convenience"],
              ["04", "Best Prices", "Competitive rates with no hidden fees"],
            ].map((item, index) => (
              <ScrollReveal key={item[0]} delay={index * 0.08}>
                <div className="showroom-feature-row grid sm:grid-cols-12 gap-3 px-2 py-6">
                  <span className="showroom-feature-num sm:col-span-2 font-display text-3xl text-[#0F3D2E]/55">{item[0]}</span>
                  <h3 className="sm:col-span-4 font-display text-xl">{item[1]}</h3>
                  <p className="sm:col-span-6 text-base text-[#64748B]">{item[2]}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* City spotlight */}
      {cities.length > 0 && (
        <section className="pb-14 md:pb-20 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <ScrollReveal variant="mask"><h2 className="showroom-h2 text-[#14171A]">City Spotlight</h2></ScrollReveal>
          <div className="mt-7 flex md:grid md:grid-cols-3 gap-4 overflow-x-auto no-scrollbar md:overflow-visible">
            {cities.map((item) => (
              <Link key={item.city} href={`/listing?city=${item.city.toLowerCase()}`} className="relative min-w-[82%] md:min-w-0 h-[260px] rounded-[24px] overflow-hidden border border-[#E5E7EB]">
                <img src={item.vehicle?.image?.[0] || "/a2be3940-e748-45e5-bd83-c9a4e304224c.png"} alt={item.city} className="absolute inset-0 h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B2E22]/85 to-transparent" />
                <div className="absolute bottom-0 left-0 p-5 text-white">
                  <h3 className="font-display text-3xl">{item.city}</h3>
                  <p className="mt-1 text-sm text-white/80">{item.count} listed vehicle{item.count === 1 ? "" : "s"}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Owner banner */}
      <section className="pb-14 md:pb-20 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid md:grid-cols-12 overflow-hidden rounded-[28px] border border-[#E5E7EB] bg-white">
          <div className="md:col-span-7 p-6 md:p-10">
            <ScrollReveal variant="mask"><h2 className="showroom-h2 text-[#14171A]">Ready to Start Your Journey?</h2></ScrollReveal>
            <p className="mt-3 text-base text-[#64748B]">Find a vehicle or start listing yours today.</p>
            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <Link href="/listing" className="min-h-[50px] rounded-full bg-[#0F3D2E] text-white px-6 flex items-center justify-center text-sm font-bold">Browse Vehicles</Link>
              <Link href={isSignedIn ? "/add-vehicles" : "/auth/register"} className="min-h-[50px] rounded-full border border-[#0F3D2E] text-[#0F3D2E] px-6 flex items-center justify-center text-sm font-bold">Become a Provider</Link>
            </div>
          </div>
          <div className="md:col-span-5 bg-[linear-gradient(135deg,#0B2E22,#115E59)] p-6 md:p-10 text-white flex flex-col justify-center">
            <span className="text-[#F97316] text-xs font-bold uppercase tracking-[0.14em]">List Your Vehicle</span>
            <h3 className="mt-2 font-display text-3xl">Start earning today</h3>
            <p className="mt-2 text-sm text-white/80">List your vehicle and start earning today</p>
          </div>
        </div>
      </section>
    </div>
  );
}

function BookingReturnGuide() {
  const guideRef = React.useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: guideRef, offset: ["start 82%", "end 58%"] });
  const lineScale = useTransform(scrollYProgress, [0.15, 0.85], [0, 1]);
  const [openTip, setOpenTip] = useState<number | null>(null);
  const steps = [
    ["01", "Search & Book", "Pick a vehicle and dates, send the booking, then upload the 50% slip, ID and licence.", "Check the vehicle and booking details before pickup."],
    ["02", "Customer Received", "After pickup, the customer taps I Received the Vehicle.", "Check the vehicle with the owner at pickup."],
    ["03", "Customer Complete", "On return, the customer taps Mark Trip Complete / Returned.", "Mark the trip complete when you return it."],
    ["04", "Owner Received Back", "The owner confirms receipt, then clears or reports damage.", "Take photos if you find damage."],
  ];

  return (
    <section ref={guideRef} className="pb-14 md:pb-20 px-3 md:px-6">
      <div className="max-w-[1380px] mx-auto rounded-[28px] bg-[linear-gradient(135deg,#0B2E22,#0F3D2E,#115E59)] px-5 md:px-10 py-12 md:py-16 text-white">
        <ScrollReveal variant="mask"><h2 className="showroom-h2">How Booking &amp; Return Works</h2></ScrollReveal>
        <p className="mt-3 text-white/80">From search to return, here is every step.</p>
        <div className="mt-8 grid md:grid-cols-3 gap-3">
          {[
            ["01", "Choose Your Vehicle", "Browse our wide selection of cars, bikes, and pickups"],
            ["02", "Book Instantly", "Select your dates and complete the booking in minutes"],
            ["03", "Hit the Road", "Pick up your vehicle and start your adventure"],
          ].map((step, index) => (
            <ScrollReveal key={step[0]} delay={index * 0.1}>
              <div className="min-h-[170px] rounded-[20px] border border-white/20 bg-white/8 p-5">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#F97316] text-sm font-bold">{step[0]}</span>
                <h3 className="mt-5 font-display text-xl">{step[1]}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/75">{step[2]}</p>
              </div>
            </ScrollReveal>
          ))}
        </div>
        <div className="relative mt-10">
          <div className="absolute left-5 md:left-[8.333%] md:right-[8.333%] top-5 bottom-5 md:bottom-auto md:top-5 md:h-[2px] w-[2px] md:w-auto bg-white/20 overflow-hidden">
            <motion.div className="absolute left-0 top-0 h-full md:h-[2px] w-full md:w-full bg-[#10B981]" style={{ scaleY: prefersReduced ? 1 : lineScale, scaleX: prefersReduced ? 1 : lineScale, originY: 0, originX: 0 }} />
          </div>
          <div className="grid md:grid-cols-4 gap-5 relative z-10">
            {steps.map((step, index) => (
              <div key={step[0]} className="flex md:flex-col gap-4">
                <button type="button" onClick={() => setOpenTip(openTip === index ? null : index)} className="h-10 w-10 shrink-0 rounded-full bg-[#F97316] text-white text-sm font-bold border-4 border-white/10">{step[0]}</button>
                <div className="pt-1 md:pt-2">
                  <h3 className="font-display text-lg">{step[1]}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/75">{step[2]}</p>
                  <button type="button" onClick={() => setOpenTip(openTip === index ? null : index)} className="mt-3 text-xs font-bold text-[#10B981]">Tip +</button>
                  <AnimatePresence>
                    {openTip === index && <motion.p initial={prefersReduced ? false : { height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="mt-2 overflow-hidden text-xs leading-relaxed text-white/90">{step[3]}</motion.p>}
                  </AnimatePresence>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
