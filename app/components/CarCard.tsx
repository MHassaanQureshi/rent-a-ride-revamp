"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowLeft, Calendar as CalendarIcon, Edit3, Fuel, Heart, Share2 } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import PhotoGallery from "./motion/PhotoGallery";
import { formatShortDate, parseDateOnly } from "@/lib/constants";
import { useToast } from "./ToastProvider";
import VerifiedBadge from "./VerifiedBadge";
import { useCurrency } from "./CurrencyProvider";

interface BookedRange {
  startDate: string;
  endDate: string;
}

interface VehicleProp {
  vehicle: {
    _id: string;
    name: string;
    model: string;
    fuel_type: string;
    color: string;
    description: string;
    price: number;
    image: string[];
    city?: string;
    Vehicletype?: string;
    fromavailabilityDate: string;
    toavailabilityDate: string;
    availability: string;
    provider_id: string;
    docVerificationStatus?: string;
    cancellationPolicy?: "flexible" | "moderate" | "strict";
    featured?: boolean;
  };
  providername: string;
  providerVerificationStatus?: string;
  bookedRanges?: BookedRange[];
}

function getInitials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase())
      .join("") || "RR"
  );
}

export default function CarCard({
  vehicle,
  providername,
  providerVerificationStatus = "unverified",
  bookedRanges = [],
}: VehicleProp) {
  const { data: session } = useSession();
  const router = useRouter();
  const prefersReduced = useReducedMotion();
  const { success: toastSuccess, error: toastError } = useToast();
  const { currency, formatPrice } = useCurrency();
  const [saved, setSaved] = useState(false);
  const [rating, setRating] = useState<{ average: number; count: number } | null>(null);

  useEffect(() => {
    fetch(`/api/reviews?vehicleId=${vehicle._id}`)
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (data) setRating({ average: Number(data.average || 0), count: Number(data.count || 0) });
      })
      .catch(() => setRating(null));
  }, [vehicle._id]);

  const images = vehicle.image && vehicle.image.length > 0 ? vehicle.image : [];
  const isOwner = Boolean(session?.user?.id && session.user.id === vehicle.provider_id);
  const isPaused = vehicle.availability === "No";

  const fromDate = parseDateOnly(vehicle.fromavailabilityDate) || new Date();
  const toDate = parseDateOnly(vehicle.toavailabilityDate) || fromDate;

  const disabledMatchers = useMemo(
    () =>
      bookedRanges
        .map((r) => {
          const from = parseDateOnly(r.startDate);
          const to = parseDateOnly(r.endDate);
          return from && to ? { from, to } : null;
        })
        .filter((x): x is { from: Date; to: Date } => x !== null),
    [bookedRanges]
  );

  const handleBookNow = () => {
    if (isOwner) {
      toastError("Cannot book your own vehicle");
      return;
    }
    if (isPaused) {
      toastError("This vehicle is currently unavailable.");
      return;
    }
    router.push(`/bookings/${vehicle._id}`);
  };

  const handleShare = async () => {
    try {
      const url = window.location.href;
      if (navigator.share) {
        await navigator.share({ title: vehicle.name, url });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        toastSuccess("Link copied to clipboard.");
      }
    } catch {
      // User dismissed share sheet
    }
  };

  return (
    <div className="w-full min-h-screen bg-white text-[#14171A] pb-sticky-action">
      {/* Desktop Breadcrumb */}
      <div className="hidden md:block max-w-[1440px] mx-auto px-6 lg:px-10 pt-24 pb-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#64748B]">
          <Link href="/listing" className="hover:text-[#0F3D2E] inline-flex items-center gap-1 transition-colors">
            <ArrowLeft className="w-3.5 h-3.5" />
            Vehicles
          </Link>
          <span>/</span>
          <span className="text-[#14171A] truncate">{vehicle.name}</span>
        </div>
      </div>

      <div className="max-w-[1440px] mx-auto md:px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
          {/* Left (~64%): Full-width swipeable gallery + info */}
          <div className="lg:col-span-8 space-y-6">
            <PhotoGallery
              images={images}
              altBase={vehicle.name}
              overlayTopLeft={
                <button
                  type="button"
                  onClick={() => router.back()}
                  aria-label="Go back"
                  className="md:hidden w-11 h-11 rounded-full bg-white/95 text-[#14171A] shadow-md flex items-center justify-center active:scale-95 transition-transform"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
              }
              overlayTopRight={
                <>
                  <button
                    type="button"
                    onClick={handleShare}
                    aria-label="Share vehicle"
                    className="w-11 h-11 rounded-full bg-white/95 text-[#14171A] shadow-md flex items-center justify-center active:scale-95 transition-transform"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSaved((v) => !v);
                      toastSuccess(!saved ? "Saved to favourites." : "Removed from favourites.");
                    }}
                    aria-label={saved ? "Remove from saved" : "Save vehicle"}
                    className="w-11 h-11 rounded-full bg-white/95 text-[#14171A] shadow-md flex items-center justify-center active:scale-95 transition-transform"
                  >
                    <Heart className={`w-4 h-4 ${saved ? "fill-[#DC2626] text-[#DC2626]" : ""}`} />
                  </button>
                </>
              }
            />

            <div className="px-4 md:px-0 space-y-6">
              {/* Kicker + Availability + Title */}
              <div>
                <div className="flex flex-wrap items-center gap-2.5 mb-2">
                  <span className="showroom-kicker">
                    {vehicle.Vehicletype || "Vehicle"}
                    {vehicle.city ? ` · ${vehicle.city}` : ""}
                  </span>
                  {vehicle.featured && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F97316] text-white text-xs font-bold">
                      Featured
                    </span>
                  )}
                  {isPaused ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FEE2E2] text-[#DC2626] text-xs font-semibold">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]" />
                      Not available
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-xs font-semibold">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#059669]" />
                      Available
                    </span>
                  )}
                </div>
                <h1 className="font-display text-[28px] sm:text-[34px] lg:text-[42px] text-[#14171A] leading-tight capitalize">
                  {vehicle.name}
                  <span className="ml-2 align-middle">
                    <VerifiedBadge status={vehicle.docVerificationStatus} />
                  </span>
                </h1>
                <p className="text-sm sm:text-base text-[#64748B] mt-1">
                  Model: <span className="font-semibold text-[#14171A]">{vehicle.model}</span>
                </p>
                {vehicle.cancellationPolicy && (
                  <p className="mt-2 text-xs font-semibold capitalize text-[#64748B]">
                    Cancellation: {vehicle.cancellationPolicy}
                  </p>
                )}
                <p className="mt-2 text-sm font-semibold text-[#64748B]">
                  {rating && rating.count >= 1
                    ? `${rating.average.toFixed(1)} ★ · ${rating.count} real review${rating.count === 1 ? "" : "s"}`
                    : "New listing"}
                </p>
              </div>

              {/* 3 Soft Stone Spec Boxes */}
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
                <div className="bg-[#F6F5F2] border border-[#E5E7EB] rounded-[18px] p-4">
                  <p className="showroom-kicker text-[10px] sm:text-[11px] mb-1">Year / Model</p>
                  <p className="text-sm sm:text-base font-bold text-[#14171A] truncate">
                    {vehicle.model}
                  </p>
                </div>
                <div className="bg-[#F6F5F2] border border-[#E5E7EB] rounded-[18px] p-4">
                  <p className="showroom-kicker text-[10px] sm:text-[11px] mb-1 flex items-center gap-1">
                    <Fuel className="w-3 h-3" />
                    Fuel
                  </p>
                  <p className="text-sm sm:text-base font-bold text-[#14171A] capitalize truncate">
                    {vehicle.fuel_type}
                  </p>
                </div>
                <div className="bg-[#F6F5F2] border border-[#E5E7EB] rounded-[18px] p-4">
                  <p className="showroom-kicker text-[10px] sm:text-[11px] mb-1">Color</p>
                  <p className="text-sm sm:text-base font-bold text-[#14171A] capitalize flex items-center gap-2 truncate">
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-[#14171A]/20 shrink-0"
                      style={{ backgroundColor: vehicle.color }}
                    />
                    <span className="truncate">{vehicle.color}</span>
                  </p>
                </div>
              </div>

              {/* Owner Row */}
              <div className="bg-white border border-[#E5E7EB] rounded-[20px] p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-full bg-[#0F3D2E] text-white font-semibold text-sm flex items-center justify-center shrink-0">
                    {getInitials(providername)}
                  </div>
                  <div>
                    <p className="text-xs text-[#64748B]">Listed by</p>
                    <p className="text-sm sm:text-base font-bold text-[#14171A]">
                      {providername}
                      <span className="ml-2 inline-block align-middle">
                        <VerifiedBadge status={providerVerificationStatus} compact />
                      </span>
                    </p>
                  </div>
                </div>
                {vehicle.city && (
                  <span className="text-xs font-semibold text-[#64748B] bg-[#F6F5F2] px-3 py-1.5 rounded-full">
                    {vehicle.city}
                  </span>
                )}
              </div>

              {/* Description */}
              <div className="space-y-2">
                <p className="showroom-kicker">Description</p>
                <p className="text-base text-[#14171A]/90 leading-relaxed whitespace-pre-line">
                  {vehicle.description}
                </p>
              </div>

              {/* Mobile Availability Calendar */}
              <div className="lg:hidden bg-white border border-[#E5E7EB] rounded-[24px] p-5 space-y-3 shadow-[0_6px_18px_rgba(20,23,26,0.04)]">
                <div className="flex items-center justify-between">
                  <p className="showroom-kicker flex items-center gap-1.5">
                    <CalendarIcon className="w-3.5 h-3.5 text-[#0F3D2E]" />
                    Available Dates
                  </p>
                  <span className="text-xs text-[#64748B]">
                    {formatShortDate(vehicle.fromavailabilityDate)} –{" "}
                    {formatShortDate(vehicle.toavailabilityDate)}
                  </span>
                </div>
                <div className="flex justify-center overflow-x-auto">
                  <Calendar
                    mode="range"
                    selected={{ from: fromDate, to: toDate }}
                    onSelect={() => {}}
                    disabled={disabledMatchers}
                  />
                </div>
                {disabledMatchers.length > 0 && (
                  <p className="text-xs text-[#64748B]">
                    Crossed-out dates are already booked ({disabledMatchers.length}{" "}
                    {disabledMatchers.length === 1 ? "booking" : "bookings"}).
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Right (~36%): Desktop Sticky Booking Card */}
          <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-24">
            <div className="bg-white border border-[#E5E7EB] rounded-[24px] p-6 shadow-[0_8px_24px_rgba(20,23,26,0.06)] space-y-5">
              <div>
                <p className="showroom-kicker mb-1">Daily Rate</p>
                <div className="flex flex-wrap items-baseline gap-1.5">
                  <span className="font-display text-4xl text-[#0F3D2E] leading-none">
                    {formatPrice(vehicle.price, { compact: true })}
                  </span>
                  <span className="text-sm font-medium text-[#64748B]">/ day</span>
                </div>
                {currency !== "PKR" && (
                  <p className="text-xs text-[#64748B] mt-1">
                    Approx. display · Base PKR {Number(vehicle.price).toLocaleString("en-PK")} / day
                  </p>
                )}
              </div>

              <div className="py-3 border-y border-[#E5E7EB] space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Provider</span>
                  <span className="font-semibold text-[#14171A]">{providername}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#64748B]">Availability</span>
                  <span className="font-medium text-[#14171A] text-right">
                    {formatShortDate(vehicle.fromavailabilityDate)} –{" "}
                    {formatShortDate(vehicle.toavailabilityDate)}
                  </span>
                </div>
              </div>

              <div>
                <p className="showroom-kicker mb-2.5">Available Dates</p>
                <div className="flex justify-center border border-[#E5E7EB] rounded-[18px] bg-[#F6F5F2]/50 p-2 overflow-x-auto">
                  <Calendar
                    mode="range"
                    selected={{ from: fromDate, to: toDate }}
                    onSelect={() => {}}
                    disabled={disabledMatchers}
                  />
                </div>
                {disabledMatchers.length > 0 && (
                  <p className="text-xs text-[#64748B] mt-2">
                    Crossed-out dates are already booked ({disabledMatchers.length}).
                  </p>
                )}
              </div>

              {isOwner ? (
                <div className="space-y-2.5">
                  <p className="text-sm font-semibold text-[#0F3D2E] bg-[#ECFDF5] rounded-[14px] px-4 py-3 text-center">
                    This is your vehicle
                  </p>
                  <Link
                    href={`/editvehicle/${vehicle._id}`}
                    className="w-full min-h-[50px] bg-[#0F3D2E] hover:bg-[#0B2E22] text-white rounded-full font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    <Edit3 className="w-4 h-4" />
                    Edit Vehicle
                  </Link>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleBookNow}
                  disabled={isPaused}
                  className="w-full min-h-[52px] bg-[#0F3D2E] hover:bg-[#0B2E22] text-white rounded-full font-semibold text-base transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isPaused ? "Not Available" : "Book Now"}
                </button>
              )}
            </div>
          </aside>
        </div>
      </div>

      {/* Mobile Sticky Bottom Booking Bar (replaces BottomTabBar) */}
      <motion.div
        initial={prefersReduced ? false : { y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }}
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 frosted-bar border-t border-[#E5E7EB] px-4 pt-3 flex items-center justify-between gap-4 shadow-[0_-6px_20px_rgba(20,23,26,0.06)]"
        style={{ paddingBottom: "calc(12px + env(safe-area-inset-bottom))" }}
      >
        <div>
          <p className="text-[11px] font-semibold text-[#64748B]">Price per day</p>
          <p className="font-display text-2xl text-[#0F3D2E] leading-none mt-0.5">
            {formatPrice(vehicle.price, { compact: true })}
          </p>
        </div>

        {isOwner ? (
          <Link
            href={`/editvehicle/${vehicle._id}`}
            className="min-h-[48px] px-7 bg-[#0F3D2E] text-white rounded-full font-semibold text-sm inline-flex items-center justify-center"
          >
            Edit
          </Link>
        ) : (
          <button
            type="button"
            onClick={handleBookNow}
            disabled={isPaused}
            className="min-h-[48px] px-8 bg-[#0F3D2E] hover:bg-[#0B2E22] text-white rounded-full font-semibold text-sm disabled:opacity-50 transition-colors"
          >
            {isPaused ? "Unavailable" : "Book Now"}
          </button>
        )}
      </motion.div>
    </div>
  );
}
