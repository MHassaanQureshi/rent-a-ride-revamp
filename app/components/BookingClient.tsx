"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { Calendar } from "@/components/ui/calendar";
import {
  ArrowRight,
  Calendar as CalendarIcon,
  Check,
  CheckCircle2,
  CreditCard,
  Landmark,
} from "lucide-react";
import BottomSheet from "./motion/BottomSheet";
import {
  computeRentalDays,
  formatShortDate,
  parseDateOnly,
  toLocalDateString,
  rangesOverlap,
} from "@/lib/constants";
import { useToast } from "./ToastProvider";
import { useCurrency } from "./CurrencyProvider";
import PriceBreakdown from "./PriceBreakdown";

interface BookedRange {
  startDate: string;
  endDate: string;
}

interface VehicleType {
  _id: string;
  name: string;
  model: string;
  fuel_type: string;
  color: string;
  description: string;
  price: number;
  image: string[];
  fromavailabilityDate: string;
  toavailabilityDate: string;
  availability: string;
  provider_id: string;
  driverMode?: "self_drive" | "with_driver" | "both";
  driverFeePerDay?: number;
  cancellationPolicy?: "flexible" | "moderate" | "strict";
}

interface ConfirmationData {
  bookingNumber: string;
  vehicleName: string;
  startDate: string;
  endDate: string;
  days: number;
  totalprice: number;
  status: string;
}

export default function BookingClient({
  vehicle,
  providername,
  bookedRanges = [],
}: {
  vehicle: VehicleType;
  providername: string;
  bookedRanges?: BookedRange[];
}) {
  const { data: session, status } = useSession();
  const { success: toastSuccess, error: toastError } = useToast();
  const { currency, formatPrice } = useCurrency();

  const fromDate = parseDateOnly(vehicle.fromavailabilityDate) || new Date();
  const toDate = parseDateOnly(vehicle.toavailabilityDate) || fromDate;
  const today = useMemo(() => parseDateOnly(new Date())!, []);

  const [startDateUser, setStartDateUser] = useState<Date | undefined>();
  const [endDateUser, setEndDateUser] = useState<Date | undefined>();
  const [startCalendarMonth, setStartCalendarMonth] = useState<Date>(
    fromDate > today ? fromDate : today
  );
  const [endCalendarMonth, setEndCalendarMonth] = useState<Date>(
    fromDate > today ? fromDate : today
  );
  const [dateSheet, setDateSheet] = useState<"start" | "end" | null>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"" | "banktransfer" | "online">("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [driveMode, setDriveMode] = useState<"self_drive" | "with_driver">(
    vehicle.driverMode === "with_driver" ? "with_driver" : "self_drive"
  );
  const [quote, setQuote] = useState<{
    rentalAmount: number;
    driverFeeTotal: number;
    platformFee: number | null;
    securityDeposit: number | null;
    totalToPay: number;
    cancellationPolicy: "flexible" | "moderate" | "strict";
    refundPercent: number;
  } | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [confirmation, setConfirmation] = useState<ConfirmationData | null>(null);

  useEffect(() => {
    if (session?.user?.name && !name) {
      setName(session.user.name);
    }
  }, [session?.user?.name, name]);

  const parsedBookedRanges = useMemo(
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

  const isDateDisabled = (date: Date) => {
    const d = parseDateOnly(date);
    if (!d) return true;
    if (d < today) return true;
    if (d < fromDate || d > toDate) return true;
    return parsedBookedRanges.some((r) => d >= r.from && d <= r.to);
  };

  const rentalDays = useMemo(() => {
    if (!startDateUser || !endDateUser || endDateUser < startDateUser) return 0;
    return computeRentalDays(startDateUser, endDateUser);
  }, [startDateUser, endDateUser]);

  const totalPrice = useMemo(() => {
    if (rentalDays <= 0) return 0;
    const driverFee =
      driveMode === "with_driver"
        ? rentalDays * Number(vehicle.driverFeePerDay || 0)
        : 0;
    return Math.round((rentalDays * Number(vehicle.price) + driverFee) * 100) / 100;
  }, [rentalDays, vehicle.price, driveMode, vehicle.driverFeePerDay]);

  useEffect(() => {
    if (!startDateUser || !endDateUser) {
      setQuote(null);
      return;
    }
    const controller = new AbortController();
    fetch(
      `/api/bookings/quote?vehicleId=${vehicle._id}&start=${toLocalDateString(startDateUser)}&end=${toLocalDateString(endDateUser)}&driveMode=${driveMode}`,
      { signal: controller.signal }
    )
      .then((response) => response.ok ? response.json() : null)
      .then((data) => setQuote(data))
      .catch(() => setQuote(null));
    return () => controller.abort();
  }, [vehicle._id, startDateUser, endDateUser, driveMode]);

  const isOwner = Boolean(session?.user?.id && session.user.id === vehicle.provider_id);
  const isPaused = vehicle.availability === "No";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setFieldErrors({});

    const nextErrors: Record<string, string> = {};
    if (!name.trim() || name.trim().length < 2) nextErrors.name = "Full name is required.";
    if (!/^[0-9+\-()\s]{7,20}$/.test(phone.trim()))
      nextErrors.phone = "Please enter a valid phone number.";
    if (!address.trim() || address.trim().length < 4)
      nextErrors.address = "Please enter your address.";
    if (!startDateUser) nextErrors.startDate = "Please choose a start date.";
    if (!endDateUser) nextErrors.endDate = "Please choose an end date.";
    if (startDateUser && endDateUser && endDateUser < startDateUser) {
      nextErrors.endDate = "End date must be on or after start date.";
    }
    if (startDateUser && endDateUser && endDateUser >= startDateUser) {
      const overlaps = parsedBookedRanges.some((r) =>
        rangesOverlap(startDateUser, endDateUser, r.from, r.to)
      );
      if (overlaps) {
        nextErrors.startDate = "Selected dates overlap an existing booking.";
      }
    }
    if (!paymentMethod) nextErrors.paymentmethod = "Please choose a payment method.";
    if (!termsAccepted) nextErrors.terms = "Please agree to the terms and conditions.";

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setErrorMsg("Please fix the highlighted fields before confirming.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          Vehicle_id: vehicle._id,
          name: name.trim(),
          email: session?.user?.email,
          phone: phone.trim(),
          address: address.trim(),
          startDate: toLocalDateString(startDateUser!),
          endDate: toLocalDateString(endDateUser!),
          paymentmethod: paymentMethod,
          driveMode,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        if (data?.error?.fields) setFieldErrors(data.error.fields);
        const msg =
          data?.error?.message || data?.message || "Failed to create booking. Please try again.";
        setErrorMsg(msg);
        toastError(msg);
        return;
      }

      toastSuccess("Booking request created!");
      setConfirmation({
        bookingNumber: data?.data?.bookingNumber || data?.data?._id || "Pending",
        vehicleName: vehicle.name,
        startDate: startDateUser!.toISOString(),
        endDate: endDateUser!.toISOString(),
        days: data?.data?.days || rentalDays,
        totalprice: data?.data?.totalprice ?? totalPrice,
        status: data?.data?.Delivery_status || "Booked Waiting for Confirmation",
      });
    } catch {
      setErrorMsg("Network error submitting your booking. Please try again.");
      toastError("Network error submitting your booking.");
    } finally {
      setSubmitting(false);
    }
  };

  if (status === "unauthenticated") {
    return (
      <div className="min-h-[82vh] bg-white text-[#14171A] pt-24 pb-20 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-[#F6F5F2] border border-[#E5E7EB] rounded-[28px] p-10 text-center">
          <p className="showroom-kicker mb-2">Book This Ride</p>
          <h1 className="showroom-h3 text-[#14171A] mb-2">Please Sign In</h1>
          <p className="text-sm text-[#64748B] mb-7">
            You need to be logged in to make a booking.
          </p>
          <Link
            href={`/auth/login?callbackUrl=${encodeURIComponent(`/bookings/${vehicle._id}`)}`}
            className="w-full min-h-[50px] bg-[#0F3D2E] hover:bg-[#0B2E22] text-white rounded-full font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            Sign In to Continue
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  if (confirmation) {
    return (
      <div className="min-h-[82vh] bg-[#F6F5F2] text-[#14171A] pt-24 pb-20 px-4 flex items-center justify-center">
        <div className="max-w-lg w-full bg-white border border-[#E5E7EB] rounded-[28px] overflow-hidden shadow-[0_12px_30px_rgba(20,23,26,0.08)]">
          <div className="bg-[#0F3D2E] text-white p-6 sm:p-8">
            <div className="flex items-center gap-2 mb-2 text-[#ECFDF5]">
              <CheckCircle2 className="w-5 h-5" />
              <p className="text-xs font-bold uppercase tracking-widest">Booking Requested</p>
            </div>
            <h1 className="font-display text-3xl text-white">{confirmation.vehicleName}</h1>
          </div>

          <div className="p-6 sm:p-8 space-y-4">
            <div className="flex justify-between text-sm">
              <span className="text-[#64748B]">Booking Number</span>
              <span className="font-mono font-bold text-[#14171A]">
                {confirmation.bookingNumber}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-[#64748B]">Status</span>
              <span className="font-semibold text-[#92400E] bg-[#FEF3C7] px-2.5 py-0.5 rounded-full text-xs">
                {confirmation.status}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-[#64748B]">Rental Period</span>
              <span className="font-semibold text-[#14171A]">
                {formatShortDate(confirmation.startDate)} – {formatShortDate(confirmation.endDate)}
              </span>
            </div>
            <div className="flex justify-between items-baseline text-sm pt-2 border-t border-[#E5E7EB]">
              <span className="text-[#64748B]">Total Amount ({confirmation.days} days)</span>
              <span className="font-display text-2xl text-[#0F3D2E]">
                {formatPrice(confirmation.totalprice)}
              </span>
            </div>

            <div className="bg-[#FEF3C7] border border-[#F59E0B]/30 rounded-[16px] p-4 text-sm text-[#92400E] leading-relaxed">
              <strong>Next step:</strong> Please Go to Dashboard to upload the Paid receipt of 50% (
              <strong>{formatPrice(confirmation.totalprice / 2)}</strong>) to confirm Booking once
              the provider accepts your request.
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-3">
              <Link
                href={session?.user?.role === "provider" ? "/dashboard/provider" : "/dashboard/user"}
                className="flex-1 min-h-[48px] bg-[#0F3D2E] hover:bg-[#0B2E22] text-white rounded-full font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                My Bookings
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/listing"
                className="flex-1 min-h-[48px] border border-[#0F3D2E] text-[#0F3D2E] hover:bg-[#ECFDF5] rounded-full font-semibold text-sm flex items-center justify-center transition-colors"
              >
                Browse Vehicles
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-[#F6F5F2] text-[#14171A] pt-20 md:pt-28 pb-sticky-action">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10">
        {/* Page Title */}
        <div className="mb-6">
          <p className="showroom-kicker mb-1">Confirm Your Trip</p>
          <h1 className="showroom-h2 text-[#14171A]">{vehicle.name}</h1>
          <p className="text-sm text-[#64748B] mt-1">
            Model: {vehicle.model} · Provider: {providername} ·{" "}
            {formatPrice(vehicle.price, { compact: true })} / day
          </p>
        </div>

        {/* Mobile Compact Vehicle Summary Card */}
        <div className="lg:hidden mb-5 bg-white border border-[#E5E7EB] rounded-[20px] p-3.5 flex items-center gap-3.5 shadow-[0_6px_18px_rgba(20,23,26,0.04)]">
          {vehicle.image?.[0] && (
            <img
              src={vehicle.image[0]}
              alt={vehicle.name}
              className="w-20 h-16 object-cover rounded-[12px] shrink-0"
            />
          )}
          <div className="min-w-0">
            <h2 className="font-display text-lg text-[#14171A] truncate">{vehicle.name}</h2>
            <p className="text-sm font-bold text-[#0F3D2E]">
              {formatPrice(vehicle.price, { compact: true })} / day
            </p>
          </div>
        </div>

        {isOwner || isPaused ? (
          <div className="max-w-xl mx-auto bg-white border border-[#E5E7EB] rounded-[24px] p-8 text-center">
            <h2 className="showroom-h3 mb-2">
              {isOwner ? "You cannot book your own vehicle" : "This vehicle is currently paused"}
            </h2>
            <p className="text-sm text-[#64748B] mb-6">
              {isOwner
                ? "You can edit or manage this listing from your provider dashboard."
                : "Please browse other available vehicles in the fleet."}
            </p>
            <Link
              href={isOwner ? `/editvehicle/${vehicle._id}` : "/listing"}
              className="min-h-[48px] px-7 bg-[#0F3D2E] text-white rounded-full font-semibold text-sm inline-flex items-center"
            >
              {isOwner ? "Edit Vehicle" : "Back to Vehicles"}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            <div className="lg:col-span-8 space-y-5">
              {/* 01 Personal Information */}
              <section className="bg-white border border-[#E5E7EB] rounded-[24px] p-5 sm:p-7 shadow-[0_6px_18px_rgba(20,23,26,0.04)]">
                <p className="showroom-kicker mb-1">01 / Renter</p>
                <h2 className="showroom-h3 text-[#14171A] mb-5">Personal Information</h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="bk-name" className="block text-xs font-semibold text-[#64748B] mb-1.5">
                      Full Name
                    </label>
                    <input
                      id="bk-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Full Name"
                      className="w-full h-[52px] px-4 rounded-[14px] border border-[#E5E7EB] bg-white focus:border-[#0F3D2E] focus:ring-2 focus:ring-[#0F3D2E]/15 outline-none"
                      required
                    />
                    {fieldErrors.name && (
                      <p className="text-xs text-[#DC2626] mt-1">{fieldErrors.name}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="bk-email" className="block text-xs font-semibold text-[#64748B] mb-1.5">
                      Email Address
                    </label>
                    <input
                      id="bk-email"
                      type="email"
                      value={session?.user?.email || ""}
                      readOnly
                      className="w-full h-[52px] px-4 rounded-[14px] border border-[#E5E7EB] bg-[#F6F5F2] text-[#64748B] cursor-not-allowed"
                    />
                  </div>

                  <div>
                    <label htmlFor="bk-phone" className="block text-xs font-semibold text-[#64748B] mb-1.5">
                      Phone Number
                    </label>
                    <input
                      id="bk-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+92 300 0000000"
                      className="w-full h-[52px] px-4 rounded-[14px] border border-[#E5E7EB] bg-white focus:border-[#0F3D2E] focus:ring-2 focus:ring-[#0F3D2E]/15 outline-none"
                      required
                    />
                    {fieldErrors.phone && (
                      <p className="text-xs text-[#DC2626] mt-1">{fieldErrors.phone}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="bk-address" className="block text-xs font-semibold text-[#64748B] mb-1.5">
                      Address
                    </label>
                    <input
                      id="bk-address"
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Street, Area, City"
                      className="w-full h-[52px] px-4 rounded-[14px] border border-[#E5E7EB] bg-white focus:border-[#0F3D2E] focus:ring-2 focus:ring-[#0F3D2E]/15 outline-none"
                      required
                    />
                    {fieldErrors.address && (
                      <p className="text-xs text-[#DC2626] mt-1">{fieldErrors.address}</p>
                    )}
                  </div>
                </div>
              </section>

              {/* 02 Rental Dates */}
              <section className="bg-white border border-[#E5E7EB] rounded-[24px] p-5 sm:p-7 shadow-[0_6px_18px_rgba(20,23,26,0.04)]">
                <p className="showroom-kicker mb-1">02 / Schedule</p>
                <h2 className="showroom-h3 text-[#14171A] mb-5">Rental Dates</h2>

                {/* Mobile Date Sheet Triggers */}
                <div className="md:hidden grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setDateSheet("start")}
                    className="min-h-[60px] px-3.5 py-2.5 rounded-[14px] border border-[#E5E7EB] bg-[#F6F5F2] text-left"
                  >
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] flex items-center gap-1">
                      <CalendarIcon className="w-3 h-3 text-[#0F3D2E]" />
                      Start Date
                    </span>
                    <span className="text-sm font-bold text-[#14171A] block mt-0.5">
                      {startDateUser ? formatShortDate(startDateUser) : "Select"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDateSheet("end")}
                    className="min-h-[60px] px-3.5 py-2.5 rounded-[14px] border border-[#E5E7EB] bg-[#F6F5F2] text-left"
                  >
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] flex items-center gap-1">
                      <CalendarIcon className="w-3 h-3 text-[#0F3D2E]" />
                      End Date
                    </span>
                    <span className="text-sm font-bold text-[#14171A] block mt-0.5">
                      {endDateUser ? formatShortDate(endDateUser) : "Select"}
                    </span>
                  </button>
                </div>

                {/* Desktop Side-by-Side Calendars */}
                <div className="hidden md:grid grid-cols-2 gap-5">
                  <div>
                    <p className="text-xs font-semibold text-[#64748B] mb-2">Start Date</p>
                    <div className="border border-[#E5E7EB] rounded-[18px] p-2 bg-[#F6F5F2]/50 flex justify-center">
                      <Calendar
                        mode="single"
                        selected={startDateUser}
                        onSelect={setStartDateUser}
                        month={startCalendarMonth}
                        onMonthChange={setStartCalendarMonth}
                        disabled={isDateDisabled}
                      />
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#64748B] mb-2">End Date</p>
                    <div className="border border-[#E5E7EB] rounded-[18px] p-2 bg-[#F6F5F2]/50 flex justify-center">
                      <Calendar
                        mode="single"
                        selected={endDateUser}
                        onSelect={setEndDateUser}
                        month={endCalendarMonth}
                        onMonthChange={setEndCalendarMonth}
                        disabled={(d) =>
                          isDateDisabled(d) ||
                          Boolean(startDateUser && parseDateOnly(d)! < startDateUser)
                        }
                      />
                    </div>
                  </div>
                </div>

                {(fieldErrors.startDate || fieldErrors.endDate) && (
                  <p className="text-xs text-[#DC2626] mt-2">
                    {fieldErrors.startDate || fieldErrors.endDate}
                  </p>
                )}
              </section>

              {/* 03 Payment Method */}
              <section className="bg-white border border-[#E5E7EB] rounded-[24px] p-5 sm:p-7 shadow-[0_6px_18px_rgba(20,23,26,0.04)]">
                <p className="showroom-kicker mb-1">03 / Payment</p>
                <h2 className="showroom-h3 text-[#14171A] mb-5">Payment Method</h2>
                {(vehicle.driverMode === "with_driver" || vehicle.driverMode === "both") && (
                  <div className="mb-5 grid grid-cols-2 gap-2">
                    {(["self_drive", "with_driver"] as const).filter((mode) => vehicle.driverMode === "both" || mode === "with_driver").map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setDriveMode(mode)}
                        className={`min-h-[48px] rounded-[14px] border text-sm font-bold ${
                          driveMode === mode
                            ? "border-[#0F3D2E] bg-[#ECFDF5] text-[#0F3D2E]"
                            : "border-[#E5E7EB] text-[#64748B]"
                        }`}
                      >
                        {mode === "self_drive" ? "Self-Drive" : `With Driver · PKR ${Number(vehicle.driverFeePerDay || 0).toLocaleString("en-PK")}/day`}
                      </button>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("banktransfer")}
                    aria-pressed={paymentMethod === "banktransfer"}
                    className={`relative p-5 rounded-[18px] border-2 text-left transition-colors ${
                      paymentMethod === "banktransfer"
                        ? "border-[#0F3D2E] bg-[#ECFDF5] text-[#0F3D2E]"
                        : "border-[#E5E7EB] bg-white text-[#14171A] hover:border-[#0F3D2E]/50"
                    }`}
                  >
                    {paymentMethod === "banktransfer" && (
                      <Check className="w-4 h-4 text-[#0F3D2E] absolute top-4 right-4" />
                    )}
                    <Landmark className="w-5 h-5 mb-2" />
                    <div className="font-bold text-sm">Bank Transfer</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod("online")}
                    aria-pressed={paymentMethod === "online"}
                    className={`relative p-5 rounded-[18px] border-2 text-left transition-colors ${
                      paymentMethod === "online"
                        ? "border-[#0F3D2E] bg-[#ECFDF5] text-[#0F3D2E]"
                        : "border-[#E5E7EB] bg-white text-[#14171A] hover:border-[#0F3D2E]/50"
                    }`}
                  >
                    {paymentMethod === "online" && (
                      <Check className="w-4 h-4 text-[#0F3D2E] absolute top-4 right-4" />
                    )}
                    <CreditCard className="w-5 h-5 mb-2" />
                    <div className="font-bold text-sm">Online Transfer</div>
                  </button>
                </div>
                {fieldErrors.paymentmethod && (
                  <p className="text-xs text-[#DC2626] mb-3">{fieldErrors.paymentmethod}</p>
                )}

                <div className="bg-[#FEF3C7] border border-[#F59E0B]/30 rounded-[14px] p-4 text-sm text-[#92400E]">
                  <strong>Important:</strong> You will need to pay 50% of the total amount (
                  <strong>{formatPrice(totalPrice / 2)}</strong>) before delivery. The remaining
                  balance will be due upon pickup.
                </div>
              </section>

              {/* 04 Terms */}
              <section className="bg-white border border-[#E5E7EB] rounded-[24px] p-5 sm:p-7 shadow-[0_6px_18px_rgba(20,23,26,0.04)]">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(e) => setTermsAccepted(e.target.checked)}
                    className="mt-1 w-5 h-5 accent-[#0F3D2E]"
                  />
                  <span className="text-sm text-[#14171A] leading-relaxed">
                    I agree to the{" "}
                    <Link href="/terms" target="_blank" className="underline text-[#0F3D2E] font-semibold">
                      terms and conditions
                    </Link>{" "}
                    and confirm that all information provided is accurate.
                  </span>
                </label>
                {fieldErrors.terms && (
                  <p className="text-xs text-[#DC2626] mt-2">{fieldErrors.terms}</p>
                )}

                {errorMsg && (
                  <div
                    role="alert"
                    className="mt-4 bg-[#FEE2E2] border border-[#DC2626]/30 rounded-[14px] px-4 py-3 text-sm font-medium text-[#991B1B]"
                  >
                    {errorMsg}
                  </div>
                )}
              </section>
            </div>

            {/* Desktop Sticky Summary Card */}
            <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-24">
              <div className="bg-white border border-[#E5E7EB] rounded-[24px] overflow-hidden shadow-[0_8px_24px_rgba(20,23,26,0.06)]">
                {vehicle.image?.[0] && (
                  <img
                    src={vehicle.image[0]}
                    alt={vehicle.name}
                    className="w-full h-48 object-cover"
                  />
                )}
                <div className="p-6 space-y-4">
                  <div>
                    <p className="showroom-kicker">Summary</p>
                    <h3 className="showroom-h3 text-[#14171A] mt-1">{vehicle.name}</h3>
                    <p className="text-xs text-[#64748B]">Model: {vehicle.model}</p>
                  </div>

                  <div className="border-t border-[#E5E7EB] pt-4 space-y-2.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Start Date</span>
                      <span className="font-semibold">
                        {startDateUser ? formatShortDate(startDateUser) : "Not selected"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">End Date</span>
                      <span className="font-semibold">
                        {endDateUser ? formatShortDate(endDateUser) : "Not selected"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Daily Rate</span>
                      <span className="font-semibold">
                        {formatPrice(vehicle.price, { compact: true })}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Days</span>
                      <span className="font-semibold">{rentalDays > 0 ? rentalDays : "—"}</span>
                    </div>
                  </div>

                  {quote && (
                    <div className="border-t border-[#E5E7EB] pt-4">
                      <PriceBreakdown
                        rentalAmount={quote.rentalAmount}
                        driverFeeTotal={quote.driverFeeTotal}
                        platformFee={quote.platformFee}
                        securityDeposit={quote.securityDeposit}
                        totalToPay={quote.totalToPay}
                        compact
                        policy={quote.cancellationPolicy}
                        refundPercent={quote.refundPercent}
                      />
                    </div>
                  )}

                  <div className="border-t border-[#E5E7EB] pt-4">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="showroom-kicker">Total</span>
                      <span className="font-display text-3xl text-[#0F3D2E] leading-none">
                        {formatPrice(totalPrice)}
                      </span>
                    </div>
                    {currency !== "PKR" && totalPrice > 0 && (
                      <p className="text-[11px] text-[#64748B] text-right mt-1">
                        Base total: PKR {Math.round(totalPrice).toLocaleString("en-PK")}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || !termsAccepted || !paymentMethod || rentalDays <= 0}
                    className="w-full min-h-[52px] bg-[#0F3D2E] hover:bg-[#0B2E22] text-white rounded-full font-semibold text-base transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {submitting ? "Confirming..." : "Confirm Booking"}
                  </button>
                </div>
              </div>
            </aside>

            {/* Mobile Sticky Bottom Submit Bar */}
            <div
              className="lg:hidden fixed bottom-0 left-0 right-0 z-40 frosted-bar border-t border-[#E5E7EB] px-4 pt-3 flex items-center justify-between gap-4 shadow-[0_-6px_20px_rgba(20,23,26,0.06)]"
              style={{ paddingBottom: "calc(12px + env(safe-area-inset-bottom))" }}
            >
              <div>
                <p className="text-[11px] font-semibold text-[#64748B]">
                  Total{rentalDays > 0 ? ` · ${rentalDays} ${rentalDays === 1 ? "day" : "days"}` : ""}
                </p>
                <p className="font-display text-2xl text-[#0F3D2E] leading-none mt-0.5">
                  {formatPrice(totalPrice)}
                </p>
              </div>
              <button
                type="submit"
                disabled={submitting || !termsAccepted || !paymentMethod || rentalDays <= 0}
                className="min-h-[48px] px-7 bg-[#0F3D2E] hover:bg-[#0B2E22] text-white rounded-full font-semibold text-sm disabled:opacity-50 transition-colors"
              >
                {submitting ? "Working..." : "Confirm Booking"}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Mobile Calendar Bottom Sheet */}
      <BottomSheet
        open={dateSheet !== null}
        onClose={() => setDateSheet(null)}
        kicker="Rental Dates"
        title={dateSheet === "start" ? "Select Start Date" : "Select End Date"}
      >
        <div className="flex justify-center pb-2">
          {dateSheet === "start" ? (
            <Calendar
              mode="single"
              selected={startDateUser}
              onSelect={(d) => {
                setStartDateUser(d);
                setDateSheet(null);
              }}
              month={startCalendarMonth}
              onMonthChange={setStartCalendarMonth}
              disabled={isDateDisabled}
            />
          ) : (
            <Calendar
              mode="single"
              selected={endDateUser}
              onSelect={(d) => {
                setEndDateUser(d);
                setDateSheet(null);
              }}
              month={endCalendarMonth}
              onMonthChange={setEndCalendarMonth}
              disabled={(d) =>
                isDateDisabled(d) ||
                Boolean(startDateUser && parseDateOnly(d)! < startDateUser)
              }
            />
          )}
        </div>
      </BottomSheet>
    </div>
  );
}
