"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Calendar } from "@/components/ui/calendar";
import { ArrowLeft, Car, ChevronLeft, ChevronRight, Edit3, Fuel } from "lucide-react";
import { formatShortDate, parseDateOnly } from "@/lib/constants";
import { useToast } from "./ToastProvider";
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
    Vehicletype?: string;
    fromavailabilityDate: string;
    toavailabilityDate: string;
    availability: string;
    provider_id: string;
    bookedfromDate?: string;
    bookedtillDate?: string;
  };
  providername: string;
  bookedRanges?: BookedRange[];
}

export default function CarCard({ vehicle, providername, bookedRanges = [] }: VehicleProp) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const { data: session } = useSession();
  const router = useRouter();
  const { error: toastError } = useToast();
  const { currency, formatPrice } = useCurrency();

  const images = vehicle.image && vehicle.image.length > 0 ? vehicle.image : [];
  const isOwner = Boolean(session?.user?.id && session.user.id === vehicle.provider_id);
  const isPaused = vehicle.availability === "No";

  const fromDate = parseDateOnly(vehicle.fromavailabilityDate) || new Date();
  const toDate = parseDateOnly(vehicle.toavailabilityDate) || fromDate;

  const disabledMatchers = useMemo(() => {
    const ranges = bookedRanges
      .map((r) => {
        const from = parseDateOnly(r.startDate);
        const to = parseDateOnly(r.endDate);
        return from && to ? { from, to } : null;
      })
      .filter((x): x is { from: Date; to: Date } => x !== null);
    return ranges;
  }, [bookedRanges]);

  const prevImage = () => {
    if (images.length === 0) return;
    setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const nextImage = () => {
    if (images.length === 0) return;
    setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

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

  return (
    <div className="w-full min-h-screen bg-[#F4F1EA] text-[#111418] pb-24 lg:pb-16">
      {/* Dark Breadcrumb Top Band */}
      <section className="bg-[#0D0F12] text-[#F4F1EA] pt-24 sm:pt-28 pb-8 border-b border-[#2C323A]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="flex items-center gap-2 text-xs poster-kicker text-[#A7ADB6]">
            <Link href="/listing" className="hover:text-[#F5C518] inline-flex items-center gap-1 transition-colors">
              <ArrowLeft className="w-3.5 h-3.5" />
              Vehicles
            </Link>
            <span>/</span>
            <span className="text-[#F4F1EA] truncate">{vehicle.name}</span>
          </div>
        </div>
      </section>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-8 md:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left: Gallery + Title + Specs + Description */}
          <div className="lg:col-span-8 space-y-8">
            {/* Gallery */}
            <div className="bg-[#0D0F12] rounded-[6px] border border-[#2C323A] p-3 sm:p-4">
              <div className="relative h-64 sm:h-[400px] md:h-[460px] rounded-[4px] overflow-hidden bg-[#161A1F]">
                {images[currentIndex] ? (
                  <img
                    src={images[currentIndex]}
                    alt={`${vehicle.name} photo ${currentIndex + 1}`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[#A7ADB6]">
                    <Car className="w-16 h-16" />
                  </div>
                )}

                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={prevImage}
                      aria-label="Previous image"
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-[#0D0F12]/80 hover:bg-[#F5C518] text-[#F4F1EA] hover:text-[#0D0F12] border border-[#434A54] rounded-[4px] flex items-center justify-center transition-colors"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={nextImage}
                      aria-label="Next image"
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-[#0D0F12]/80 hover:bg-[#F5C518] text-[#F4F1EA] hover:text-[#0D0F12] border border-[#434A54] rounded-[4px] flex items-center justify-center transition-colors"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>

              {images.length > 1 && (
                <div className="flex gap-2.5 mt-3 overflow-x-auto pb-1">
                  {images.map((imgSrc, i) => (
                    <button
                      type="button"
                      key={i}
                      onClick={() => setCurrentIndex(i)}
                      aria-label={`Show image ${i + 1}`}
                      className={`w-20 h-14 shrink-0 rounded-[4px] overflow-hidden border-2 transition-colors ${
                        i === currentIndex
                          ? "border-[#F5C518]"
                          : "border-transparent opacity-60 hover:opacity-100"
                      }`}
                    >
                      <img src={imgSrc} alt={`Thumbnail ${i + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Name & Model */}
            <div className="pb-6 border-b border-[#D8D2C4]">
              {isPaused && (
                <div className="inline-block mb-3 px-3 py-1 bg-[#C2412D] text-[#F4F1EA] poster-kicker rounded-[3px]">
                  Currently paused · Not available
                </div>
              )}
              <h1 className="poster-h1 text-[#111418] capitalize">{vehicle.name}</h1>
              <p className="text-lg text-[#5B616B] mt-2">
                Model: <span className="font-semibold text-[#111418]">{vehicle.model}</span>
              </p>
            </div>

            {/* Specs Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 border border-[#D8D2C4] rounded-[6px] bg-white divide-y sm:divide-y-0 sm:divide-x divide-[#D8D2C4]">
              <div className="p-5 flex items-center gap-3.5">
                <span
                  className="w-7 h-7 rounded-full border border-[#111418]/20 shrink-0"
                  style={{ backgroundColor: vehicle.color }}
                />
                <div>
                  <p className="poster-kicker text-[#5B616B]">Color</p>
                  <p className="text-base font-bold text-[#111418] capitalize mt-0.5">
                    {vehicle.color}
                  </p>
                </div>
              </div>

              <div className="p-5 flex items-center gap-3.5">
                <Fuel className="w-5 h-5 text-[#5B616B] shrink-0" />
                <div>
                  <p className="poster-kicker text-[#5B616B]">Fuel Type</p>
                  <p className="text-base font-bold text-[#111418] capitalize mt-0.5">
                    {vehicle.fuel_type}
                  </p>
                </div>
              </div>

              <div className="p-5 flex items-center gap-3.5">
                <Car className="w-5 h-5 text-[#5B616B] shrink-0" />
                <div>
                  <p className="poster-kicker text-[#5B616B]">Vehicle Type</p>
                  <p className="text-base font-bold text-[#111418] capitalize mt-0.5">
                    {vehicle.Vehicletype || "Vehicle"}
                  </p>
                </div>
              </div>
            </div>

            {/* Description */}
            <div className="bg-white border border-[#D8D2C4] rounded-[6px] p-6 sm:p-8">
              <p className="poster-kicker text-[#5B616B] mb-3">Description</p>
              <p className="text-base text-[#111418] leading-relaxed whitespace-pre-line">
                {vehicle.description}
              </p>
            </div>
          </div>

          {/* Right: Sticky Paper Ticket Panel */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24">
            <div className="bg-white border border-[#D8D2C4] rounded-[6px] overflow-hidden shadow-sm">
              <div className="bg-[#0D0F12] text-[#F4F1EA] p-6">
                <p className="poster-kicker text-[#A7ADB6]">Daily Rate</p>
                <div className="flex flex-wrap items-baseline gap-2 mt-1">
                  <span className="font-display text-4xl sm:text-5xl text-[#F5C518] leading-none">
                    {formatPrice(vehicle.price, { compact: true })}
                  </span>
                  <span className="text-sm text-[#A7ADB6]">/ day</span>
                </div>
                {currency !== "USD" && (
                  <p className="text-[11px] text-[#A7ADB6] mt-1.5">
                    Approx. display rate · Base price ${vehicle.price} USD/day
                  </p>
                )}
              </div>

              <div className="p-6 space-y-5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#5B616B]">Provider</span>
                  <span className="font-bold text-[#111418]">{providername}</span>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#5B616B]">Available Window</span>
                  <span className="font-semibold text-[#111418] text-right">
                    {formatShortDate(vehicle.fromavailabilityDate)} –{" "}
                    {formatShortDate(vehicle.toavailabilityDate)}
                  </span>
                </div>

                <div className="ticket-divider pt-5">
                  <p className="poster-kicker text-[#5B616B] mb-3">Available Dates</p>
                  <div className="flex justify-center border border-[#D8D2C4] rounded-[4px] bg-[#F4F1EA]/50 p-2 overflow-x-auto">
                    <Calendar
                      mode="range"
                      selected={{ from: fromDate, to: toDate }}
                      onSelect={() => {}}
                      disabled={disabledMatchers}
                    />
                  </div>
                  {disabledMatchers.length > 0 && (
                    <p className="text-xs text-[#5B616B] mt-2">
                      Crossed-out dates are already booked ({disabledMatchers.length}{" "}
                      {disabledMatchers.length === 1 ? "booking" : "bookings"}).
                    </p>
                  )}
                </div>

                <div className="ticket-divider pt-5">
                  {isOwner ? (
                    <div className="space-y-3">
                      <p className="text-sm font-semibold text-[#5B616B] bg-[#E9E4D8] rounded-[4px] px-4 py-3">
                        This is your vehicle
                      </p>
                      <Link
                        href={`/editvehicle/${vehicle._id}`}
                        className="w-full min-h-[48px] bg-[#0D0F12] hover:bg-[#2A2F36] text-[#F4F1EA] rounded-[6px] font-bold text-sm flex items-center justify-center gap-2 transition-colors"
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
                      className="w-full min-h-[50px] bg-[#F5C518] hover:bg-[#FFD84A] text-[#0D0F12] rounded-[6px] font-bold text-base transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isPaused ? "Not Available" : "Book Now"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Mobile Sticky Bottom Book Now Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0D0F12] text-[#F4F1EA] border-t border-[#2C323A] px-4 py-3 flex items-center justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-[#A7ADB6]">Daily Rate</p>
          <p className="font-display text-2xl text-[#F5C518] leading-none">
            {formatPrice(vehicle.price, { compact: true })}
          </p>
        </div>
        {isOwner ? (
          <Link
            href={`/editvehicle/${vehicle._id}`}
            className="min-h-[44px] px-6 bg-[#F4F1EA] text-[#0D0F12] rounded-[6px] font-bold text-sm flex items-center"
          >
            Edit
          </Link>
        ) : (
          <button
            type="button"
            onClick={handleBookNow}
            disabled={isPaused}
            className="min-h-[44px] px-7 bg-[#F5C518] text-[#0D0F12] rounded-[6px] font-bold text-sm disabled:opacity-50"
          >
            {isPaused ? "Unavailable" : "Book Now"}
          </button>
        )}
      </div>
    </div>
  );
}
