"use client";

import { usePathname } from "next/navigation";
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, ChevronRight, Send, Sparkles, X } from "lucide-react";
import BottomSheet from "./motion/BottomSheet";
import { useCurrency } from "./CurrencyProvider";

type DriveMode = "self_drive" | "with_driver";

interface VehicleItem {
  id: string;
  name: string;
  type: string;
  city: string;
  pricePerDay: number;
  days: number;
  total: number;
  image: string;
  detailUrl: string;
}

interface AgentReply {
  text: string;
  cards:
    | { type: "vehicles"; items: VehicleItem[]; driveMode?: DriveMode; startDate?: string; endDate?: string }
    | { type: "summary"; vehicle: VehicleItem; startDate: string; endDate: string; days: number; total: number; price?: { driveMode?: DriveMode; totalToPay: number; platformFee?: number; securityDeposit?: number }; city: string; contact?: { name?: string; phone?: string; address?: string } | null; confirmToken: string; needsSignIn: boolean }
    | { type: "confirmed"; bookingId: string; bookingNumber?: string; status: string; vehicleName: string; startDate: string; endDate: string; total: number }
    | null;
}

type ChatMessage = { role: "user" | "assistant"; content: string };

export default function AiAgent({ enabled = true }: { enabled?: boolean }) {
  const onDashboard = usePathname().startsWith("/dashboard");
  const { status } = useSession();
  const { formatPrice } = useCurrency();
  const prefersReduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [cards, setCards] = useState<AgentReply["cards"]>(null);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [payment, setPayment] = useState<"Bank Transfer" | "Online Transfer">("Bank Transfer");
  const [terms, setTerms] = useState(false);
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [error, setError] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const saved = window.sessionStorage.getItem("ride_concierge_messages");
    if (saved) {
      try { setMessages(JSON.parse(saved)); } catch {}
    }
  }, [open]);

  useEffect(() => {
    window.sessionStorage.setItem("ride_concierge_messages", JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: prefersReduced ? "auto" : "smooth" });
  }, [messages, cards, thinking, prefersReduced]);

  useEffect(() => {
    const openAgent = () => setOpen(true);
    window.addEventListener("openRideConcierge", openAgent);
    return () => window.removeEventListener("openRideConcierge", openAgent);
  }, []);

  useEffect(() => {
    if (cards?.type !== "summary") return;
    if (!phone && cards.contact?.phone) setPhone(cards.contact.phone);
    if (!address && cards.contact?.address) setAddress(cards.contact.address);
  }, [cards, phone, address]);

  if (!enabled) return null;

  const send = async (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setError("");
    setMessages((items) => [...items, { role: "user", content: clean }]);
    setInput("");
    setThinking(true);
    try {
      const response = await fetch("/api/ai/booking-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [...messages, { role: "user", content: clean }] }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error?.message || "AI booking is not available right now.");
        setCards(null);
      } else {
        setMessages((items) => [...items, { role: "assistant", content: data.text }]);
        setCards(data.cards || null);
      }
    } catch {
      setError("AI booking is not available right now.");
    } finally {
      setThinking(false);
    }
  };

  const prepare = async (vehicle: VehicleItem, startDate?: string, endDate?: string, driveMode?: DriveMode) => {
    if (!startDate || !endDate) {
      setError("Please provide start and end dates before preparing a booking.");
      return;
    }
    setThinking(true);
    setError("");
    try {
      const response = await fetch("/api/ai/booking-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages, pendingPick: { vehicleId: vehicle.id, startDate, endDate, driveMode } }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error?.message || "Could not prepare this booking.");
      } else {
        setCards(data.cards || null);
      }
    } catch {
      setError("Could not prepare this booking.");
    } finally {
      setThinking(false);
    }
  };

  const confirm = async (summary: Extract<NonNullable<AgentReply["cards"]>, { type: "summary" }>) => {
    if (phone.trim().length < 5) {
      setError("Please enter a valid phone number.");
      return;
    }
    if (address.trim().length < 5) {
      setError("Please enter your address.");
      return;
    }
    if (!terms) {
      setError("Please accept the terms.");
      return;
    }
    setThinking(true);
    setError("");
    try {
      const response = await fetch("/api/ai/booking-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confirmed: true,
          confirmToken: summary.confirmToken,
          paymentmethod: payment,
          termsAccepted: terms,
          phone: phone.trim(),
          address: address.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error?.message || "Could not create the booking.");
      } else {
        setCards(data.cards || null);
        setMessages((items) => [...items, { role: "assistant", content: "Your booking request was sent. The provider will confirm it." }]);
      }
    } catch {
      setError("Could not create the booking.");
    } finally {
      setThinking(false);
    }
  };

  useEffect(() => {
    if (status !== "authenticated") return;
    const saved = window.sessionStorage.getItem("ride_concierge_pending_pick");
    if (!saved) return;
    try {
      const pending = JSON.parse(saved) as {
        vehicle: VehicleItem;
        startDate: string;
        endDate: string;
        driveMode?: DriveMode;
      };
      if (!pending.vehicle?.id || !pending.startDate || !pending.endDate) {
        window.sessionStorage.removeItem("ride_concierge_pending_pick");
        return;
      }
      window.sessionStorage.removeItem("ride_concierge_pending_pick");
      setOpen(true);
      void prepare(pending.vehicle, pending.startDate, pending.endDate, pending.driveMode);
    } catch {
      window.sessionStorage.removeItem("ride_concierge_pending_pick");
      setError("Your saved booking could not be restored. Please search again.");
    }
  }, [status]);

  const Chat = (
    <div className="flex h-full min-h-0 flex-col">
      <div className="bg-[linear-gradient(135deg,#0B2E22,#115E59)] px-5 py-4 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="flex items-center gap-2 font-display text-xl"><Sparkles className="h-5 w-5 text-[#10B981]" />Ride Concierge</p>
            <p className="mt-1 text-xs text-white/75">Tell me what you need and I will find it.</p>
          </div>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close Ride Concierge" className="h-10 w-10 rounded-full bg-white/10 flex items-center justify-center"><X className="h-4 w-4" /></button>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {messages.length === 0 && (
          <div>
            <div className="max-w-[85%] rounded-[18px] rounded-bl-[6px] bg-[#F6F5F2] px-4 py-3 text-sm text-[#14171A]">
              Tell me the ride, city and dates you need.
            </div>
            <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar">
              {["Car in Karachi this weekend", "Bike in Lahore tomorrow", "Pickup in Islamabad", "SUV for a family trip"].map((chip) => (
                <button key={chip} type="button" onClick={() => send(chip)} className="shrink-0 min-h-[40px] rounded-full border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#0F3D2E]">{chip}</button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message, index) => (
          <motion.div key={`${message.role}-${index}`} initial={prefersReduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`max-w-[88%] rounded-[18px] px-4 py-3 text-sm leading-relaxed ${message.role === "user" ? "ml-auto rounded-br-[6px] bg-[#0F3D2E] text-white" : "rounded-bl-[6px] bg-[#F6F5F2] text-[#14171A]"}`}>
            {message.content}
          </motion.div>
        ))}

        {thinking && (
          <div className="flex gap-1.5 rounded-[18px] rounded-bl-[6px] bg-[#F6F5F2] px-4 py-3 w-16">
            {[0, 1, 2].map((dot) => <motion.span key={dot} animate={prefersReduced ? undefined : { opacity: [0.35, 1, 0.35] }} transition={{ duration: 1, repeat: Infinity, delay: dot * 0.15 }} className="h-2 w-2 rounded-full bg-[#64748B]" />)}
          </div>
        )}

        {cards?.type === "vehicles" && (
          <div className="space-y-3">
            {cards.items.map((vehicle) => (
              <motion.div key={vehicle.id} initial={prefersReduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="overflow-hidden rounded-[18px] border border-[#E5E7EB] bg-white">
                <div className="flex gap-3 p-3">
                  <img src={vehicle.image || "/a2be3940-e748-45e5-bd83-c9a4e304224c.png"} alt={vehicle.name} className="h-20 w-24 rounded-[12px] object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-lg text-[#14171A] truncate">{vehicle.name}</p>
                    <p className="mt-1 text-xs text-[#64748B]">{vehicle.city || "City not listed"}</p>
                    <p className="mt-1 text-sm font-bold text-[#0F3D2E]">{formatPrice(vehicle.pricePerDay, { compact: true })} / day</p>
                    {cards.startDate && cards.endDate && <p className="mt-1 text-xs text-[#64748B]">{vehicle.days} days · {formatPrice(vehicle.total)}</p>}
                  </div>
                </div>
                <button type="button" onClick={() => prepare(vehicle, cards.startDate, cards.endDate, cards.driveMode)} className="m-3 mt-0 min-h-[44px] w-[calc(100%-24px)] rounded-full bg-[#0F3D2E] text-sm font-bold text-white">Book This One</button>
              </motion.div>
            ))}
          </div>
        )}

        {cards?.type === "summary" && (
          <motion.div initial={prefersReduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-[20px] border border-[#E5E7EB] bg-white p-4">
            <p className="showroom-kicker mb-2">Booking summary</p>
            <p className="font-display text-xl">{cards.vehicle.name}</p>
            <p className="mt-2 text-sm text-[#64748B]">{cards.startDate} – {cards.endDate} · {cards.days} days</p>
            <p className="mt-2 text-lg font-bold text-[#0F3D2E]">{formatPrice(cards.total)}</p>
            {cards.price && cards.price.totalToPay > cards.total && (
              <p className="mt-1 text-xs text-[#64748B]">
                Total to pay {formatPrice(cards.price.totalToPay)}, including
                {cards.price.platformFee ? ` platform fee ${formatPrice(cards.price.platformFee)}` : ""}
                {cards.price.platformFee && cards.price.securityDeposit ? " and" : ""}
                {cards.price.securityDeposit ? ` refundable deposit ${formatPrice(cards.price.securityDeposit)}` : ""}.
              </p>
            )}
            {cards.needsSignIn ? (
              <Link
                href={`/auth/login?callbackUrl=${encodeURIComponent("/")}`}
                onClick={() => window.sessionStorage.setItem("ride_concierge_pending_pick", JSON.stringify({
                  vehicle: cards.vehicle,
                  startDate: cards.startDate,
                  endDate: cards.endDate,
                  driveMode: cards.price?.driveMode,
                }))}
                className="mt-4 min-h-[48px] rounded-full bg-[#0F3D2E] text-white text-sm font-bold flex items-center justify-center"
              >
                Sign in to finish booking
              </Link>
            ) : (
              <>
                <div className="mt-4 grid grid-cols-1 gap-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                    Phone number
                    <input
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      type="tel"
                      placeholder="03XX XXXXXXX"
                      className="mt-1 h-[52px] w-full rounded-[14px] border border-[#E5E7EB] px-3 text-sm normal-case tracking-normal text-[#14171A]"
                    />
                  </label>
                  <label className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                    Address
                    <textarea
                      value={address}
                      onChange={(event) => setAddress(event.target.value)}
                      rows={2}
                      placeholder="Your pickup address"
                      className="mt-1 w-full rounded-[14px] border border-[#E5E7EB] px-3 py-3 text-sm normal-case tracking-normal text-[#14171A] resize-none"
                    />
                  </label>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  {(["Bank Transfer", "Online Transfer"] as const).map((method) => (
                    <button key={method} type="button" onClick={() => setPayment(method)} className={`min-h-[48px] rounded-[14px] border px-2 text-xs font-bold ${payment === method ? "border-[#0F3D2E] bg-[#ECFDF5] text-[#0F3D2E]" : "border-[#E5E7EB] text-[#64748B]"}`}>{method}</button>
                  ))}
                </div>
                <label className="mt-3 flex gap-2 text-xs text-[#64748B]"><input type="checkbox" checked={terms} onChange={(event) => setTerms(event.target.checked)} className="mt-0.5 accent-[#0F3D2E]" />I confirm this booking request.</label>
                <button type="button" onClick={() => confirm(cards)} disabled={thinking} className="mt-4 min-h-[48px] w-full rounded-full bg-[#0F3D2E] text-sm font-bold text-white disabled:opacity-50">Confirm &amp; Book Now</button>
              </>
            )}
          </motion.div>
        )}

        {cards?.type === "confirmed" && (
          <motion.div initial={prefersReduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-[20px] border border-[#059669]/30 bg-[#ECFDF5] p-5">
            <div className="h-10 w-10 rounded-full bg-[#059669] text-white flex items-center justify-center"><Check className="h-5 w-5" /></div>
            <p className="mt-3 font-display text-xl text-[#14171A]">Booking Confirmed</p>
            <p className="mt-2 text-sm text-[#64748B]">{cards.vehicleName}<br />{cards.startDate} – {cards.endDate}<br />{formatPrice(cards.total)}</p>
            <p className="mt-3 text-xs font-bold text-[#065F46]">Ref: {cards.bookingNumber || cards.bookingId}</p>
            <p className="mt-2 text-xs text-[#64748B]">Please Go to Dashboard to upload the Paid receipt of 50% to confirm Booking</p>
            <Link href="/dashboard/user" className="mt-4 inline-flex min-h-[44px] items-center gap-1 text-sm font-bold text-[#0F3D2E]">View My Booking <ChevronRight className="h-4 w-4" /></Link>
          </motion.div>
        )}

        {error && (
          <div className="rounded-[14px] border-l-4 border-[#DC2626] bg-white px-4 py-3 text-sm text-[#991B1B]">
            {error}
            {error.includes("not available") && <Link href="/listing" className="mt-2 block font-bold text-[#0F3D2E]">Browse Vehicles</Link>}
          </div>
        )}
      </div>

      <form onSubmit={(event) => { event.preventDefault(); send(input); }} className="border-t border-[#E5E7EB] p-3">
        <div className="flex gap-2">
          <input value={input} onChange={(event) => setInput(event.target.value)} placeholder="Tell me the ride, city and dates…" className="h-[52px] min-w-0 flex-1 rounded-full border border-[#E5E7EB] px-4 text-sm outline-none focus:border-[#0F3D2E]" />
          <button type="submit" aria-label="Send message" className="h-[52px] w-[52px] shrink-0 rounded-full bg-[#0F3D2E] text-white flex items-center justify-center"><Send className="h-5 w-5" /></button>
        </div>
      </form>
    </div>
  );

  return (
    <>
      <motion.button
        type="button"
        onClick={() => setOpen(true)}
        animate={prefersReduced ? undefined : { boxShadow: ["0 0 0 0 rgba(16,185,129,.35)", "0 0 0 12px rgba(16,185,129,0)"] }}
        transition={{ duration: 2.4, repeat: Infinity }}
        aria-label="Book with AI"
        className={`fixed z-[70] ${onDashboard ? "bottom-[calc(72px+env(safe-area-inset-bottom))]" : "bottom-[calc(100px+env(safe-area-inset-bottom))]"} md:bottom-6 right-4 md:right-6 min-h-[48px] rounded-full bg-[linear-gradient(135deg,#0F3D2E,#10B981)] px-4 text-sm font-bold text-white shadow-[0_12px_30px_rgba(15,61,46,.20)] flex items-center gap-2`}
      >
        <Sparkles className="h-4 w-4" />
        {/* Icon only on phone dashboards, so it does not cover the cards. */}
        <span className={onDashboard ? "hidden md:inline" : ""}>Book with AI</span>
      </motion.button>

      <div className="hidden md:block">
        <AnimatePresence>
          {open && (
            <>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} className="fixed inset-0 z-[80] bg-[#14171A]/30 backdrop-blur-[2px]" />
              <motion.aside initial={prefersReduced ? false : { x: "100%" }} animate={{ x: 0 }} exit={prefersReduced ? { opacity: 0 } : { x: "100%" }} transition={prefersReduced ? { duration: 0 } : { type: "spring", damping: 34, stiffness: 320 }} className="fixed right-0 top-0 z-[81] h-svh w-[420px] max-w-[calc(100vw-24px)] overflow-hidden rounded-l-[24px] bg-white shadow-[0_18px_50px_rgba(20,23,26,.18)]">
                {Chat}
              </motion.aside>
            </>
          )}
        </AnimatePresence>
      </div>

      <div className="md:hidden">
        <BottomSheet open={open} onClose={() => setOpen(false)} title={undefined}>
          <div className="-mx-5 -mb-[24px] h-[78svh]">{Chat}</div>
        </BottomSheet>
      </div>
    </>
  );
}
