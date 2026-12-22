"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { Calendar } from "@/components/ui/calendar";
import { ArrowRight, Check, CheckCircle2, CreditCard, Landmark } from "lucide-react";
import {
  computeRentalDays,
  formatShortDate,
  parseDateOnly,
  rangesOverlap,
} from "@/lib/constants";
import { useToast } from "./ToastProvider";
import { useCurrency } from "./CurrencyProvider";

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

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"" | "banktransfer" | "online">("");
  const [termsAccepted, setTermsAccepted] = useState(false);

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

  // Correct price computation strictly from picked dates
  const rentalDays = useMemo(() => {
    if (!startDateUser || !endDateUser || endDateUser < startDateUser) return 0;
    return computeRentalDays(startDateUser, endDateUser);
  }, [startDateUser, endDateUser]);

  const totalPrice = useMemo(() => {
    if (rentalDays <= 0) return 0;
    return Math.round(rentalDays * Number(vehicle.price) * 100) / 100;
  }, [rentalDays, vehicle.price]);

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
          startDate: startDateUser!.toISOString().slice(0, 10),
          endDate: endDateUser!.toISOString().slice(0, 10),
          paymentmethod: paymentMethod,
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
      <div className="min-h-[85vh] bg-[#0D0F12] text-[#F4F1EA] pt-28 pb-20 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-[#161A1F] border border-[#2C323A] rounded-[6px] p-10 text-center">
          <p className="poster-kicker text-[#F5C518] mb-2">Book This Ride</p>
          <h1 className="poster-h3 text-[#F4F1EA] mb-3">Please Sign In</h1>
          <p className="text-sm text-[#A7ADB6] mb-7">
            You need to be logged in to make a booking.
          </p>
          <Link
            href={`/auth/login?callbackUrl=${encodeURIComponent(`/bookings/${vehicle._id}`)}`}
            className="w-full min-h-[48px] bg-[#F5C518] hover:bg-[#FFD84A] text-[#0D0F12] rounded-[6px] font-bold text-sm flex items-center justify-center gap-2 transition-colors"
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
      <div className="min-h-[85vh] bg-[#0D0F12] text-[#F4F1EA] pt-28 pb-20 px-4 flex items-center justify-center">
        <div className="max-w-lg w-full bg-[#F4F1EA] text-[#111418] border border-[#D8D2C4] rounded-[6px] overflow-hidden shadow-2xl">
          <div className="bg-[#1F7A4D] text-[#F4F1EA] p-6 sm:p-8">
            <div className="flex items-center gap-3 mb-2">
              <CheckCircle2 className="w-6 h-6" />
              <p className="poster-kicker">Booking Requested</p>
            </div>
            <h1 className="poster-h2 text-[#F4F1EA]">{confirmation.vehicleName}</h1>
          </div>

          <div className="p-6 sm:p-8 space-y-4">
            <div className="flex justify-between text-sm">
              <span className="text-[#5B616B]">Booking Number</span>
              <span className="font-mono font-bold text-[#111418]">
                {confirmation.bookingNumber}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-[#5B616B]">Status</span>
              <span className="font-bold text-[#111418]">{confirmation.status}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-[#5B616B]">Rental Period</span>
              <span className="font-semibold text-[#111418]">
                {formatShortDate(confirmation.startDate)} – {formatShortDate(confirmation.endDate)}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-[#5B616B]">Total Amount ({confirmation.days} days)</span>
              <span className="font-display text-2xl text-[#111418]">
                {formatPrice(confirmation.totalprice)}
              </span>
            </div>

            <div className="ticket-divider pt-4">
              <p className="text-sm text-[#111418] bg-[#F5C518]/20 border border-[#F5C518] rounded-[4px] p-4 leading-relaxed">
                <strong>Next step:</strong> Please Go to Dashboard to upload the Paid receipt of 50% (
                <strong>{formatPrice(confirmation.totalprice / 2)}</strong>
                {currency !== "USD" ? ` · $${(confirmation.totalprice / 2).toFixed(2)} USD` : ""}) to confirm Booking once the provider accepts your request.
              </p>
            </div>

            <div className="pt-3 flex flex-col sm:flex-row gap-3">
              <Link
                href={session?.user?.role === "provider" ? "/dashboard/provider" : "/dashboard/user"}
                className="flex-1 min-h-[48px] bg-[#0D0F12] hover:bg-[#2A2F36] text-[#F4F1EA] rounded-[6px] font-bold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                My Bookings
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/listing"
                className="flex-1 min-h-[48px] border border-[#111418] hover:bg-[#E9E4D8] text-[#111418] rounded-[6px] font-bold text-sm flex items-center justify-center transition-colors"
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
    <div className="w-full min-h-screen bg-[#F4F1EA] text-[#111418] pb-28 lg:pb-16">
      {/* Dark Header Band */}
      <section className="bg-[#0D0F12] text-[#F4F1EA] pt-28 pb-12 border-b border-[#2C323A]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <p className="poster-kicker text-[#F5C518] mb-2">Book This Ride</p>
          <h1 className="poster-h1 text-[#F4F1EA]">{vehicle.name}</h1>
          <p className="mt-2 text-sm sm:text-base text-[#A7ADB6]">
            Model: {vehicle.model} · Provider: {providername} · {formatPrice(vehicle.price, { compact: true })}/day
          </p>
        </div>
      </section>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-8 md:pt-12">
        {isOwner || isPaused ? (
          <div className="max-w-xl mx-auto bg-[#0D0F12] text-[#F4F1EA] border border-[#2C323A] rounded-[6px] p-8 text-center">
            <h2 className="poster-h3 mb-3">
              {isOwner ? "You cannot book your own vehicle" : "This vehicle is currently paused"}
            </h2>
            <p className="text-sm text-[#A7ADB6] mb-6">
              {isOwner
                ? "You can edit or manage this listing from your provider dashboard."
                : "Please browse other available vehicles in the fleet."}
            </p>
            <Link
              href={isOwner ? `/editvehicle/${vehicle._id}` : "/listing"}
              className="min-h-[46px] px-6 bg-[#F5C518] text-[#0D0F12] rounded-[6px] font-bold text-sm inline-flex items-center"
            >
              {isOwner ? "Edit Vehicle" : "Back to Vehicles"}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Stacked Ticket Sections */}
            <div className="lg:col-span-8 space-y-6">
              {/* 01 Personal Information */}
              <section className="bg-white border border-[#D8D2C4] rounded-[6px] p-6 sm:p-8">
                <p className="poster-kicker text-[#5B616B] mb-1">01 / Renter</p>
                <h2 className="poster-h3 text-[#111418] mb-6">Personal Information</h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="bk-name" className="block poster-kicker text-[#5B616B] mb-1.5">
                      Full Name
                    </label>
                    <input
                      id="bk-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="John Doe"
                      className="w-full min-h-[46px] px-3.5 rounded-[4px] border border-[#D8D2C4] bg-[#F4F1EA]/40 text-[#111418]"
                      required
                    />
                    {fieldErrors.name && (
                      <p className="text-xs text-[#C2412D] mt-1">{fieldErrors.name}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="bk-email" className="block poster-kicker text-[#5B616B] mb-1.5">
                      Email Address
                    </label>
                    <input
                      id="bk-email"
                      type="email"
                      value={session?.user?.email || ""}
                      readOnly
                      className="w-full min-h-[46px] px-3.5 rounded-[4px] border border-[#D8D2C4] bg-[#E9E4D8] text-[#5B616B] cursor-not-allowed"
                    />
                  </div>

                  <div>
                    <label htmlFor="bk-phone" className="block poster-kicker text-[#5B616B] mb-1.5">
                      Phone Number
                    </label>
                    <input
                      id="bk-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 (555) 000-0000"
                      className="w-full min-h-[46px] px-3.5 rounded-[4px] border border-[#D8D2C4] bg-[#F4F1EA]/40 text-[#111418]"
                      required
                    />
                    {fieldErrors.phone && (
                      <p className="text-xs text-[#C2412D] mt-1">{fieldErrors.phone}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="bk-address" className="block poster-kicker text-[#5B616B] mb-1.5">
                      Address
                    </label>
                    <input
                      id="bk-address"
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="123 Main St"
                      className="w-full min-h-[46px] px-3.5 rounded-[4px] border border-[#D8D2C4] bg-[#F4F1EA]/40 text-[#111418]"
                      required
                    />
                    {fieldErrors.address && (
                      <p className="text-xs text-[#C2412D] mt-1">{fieldErrors.address}</p>
                    )}
                  </div>
                </div>
              </section>

              {/* 02 Rental Dates */}
              <section className="bg-white border border-[#D8D2C4] rounded-[6px] p-6 sm:p-8">
                <p className="poster-kicker text-[#5B616B] mb-1">02 / Schedule</p>
                <h2 className="poster-h3 text-[#111418] mb-6">Rental Dates</h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <p className="poster-kicker text-[#5B616B] mb-2">Start Date</p>
                    <div className="border border-[#D8D2C4] rounded-[4px] p-2 bg-[#F4F1EA]/40 flex justify-center overflow-x-auto">
                      <Calendar
                        mode="single"
                        selected={startDateUser}
                        onSelect={setStartDateUser}
                        month={startCalendarMonth}
                        onMonthChange={setStartCalendarMonth}
                        disabled={isDateDisabled}
                      />
                    </div>
                    {fieldErrors.startDate && (
                      <p className="text-xs text-[#C2412D] mt-1.5">{fieldErrors.startDate}</p>
                    )}
                  </div>

                  <div>
                    <p className="poster-kicker text-[#5B616B] mb-2">End Date</p>
                    <div className="border border-[#D8D2C4] rounded-[4px] p-2 bg-[#F4F1EA]/40 flex justify-center overflow-x-auto">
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
                    {fieldErrors.endDate && (
                      <p className="text-xs text-[#C2412D] mt-1.5">{fieldErrors.endDate}</p>
                    )}
                  </div>
                </div>
              </section>

              {/* 03 Payment Method */}
              <section className="bg-white border border-[#D8D2C4] rounded-[6px] p-6 sm:p-8">
                <p className="poster-kicker text-[#5B616B] mb-1">03 / Payment</p>
                <h2 className="poster-h3 text-[#111418] mb-5">Payment Method</h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("banktransfer")}
                    aria-pressed={paymentMethod === "banktransfer"}
                    className={`relative p-5 rounded-[6px] border-2 text-left transition-colors ${
                      paymentMethod === "banktransfer"
                        ? "border-[#F5C518] bg-[#0D0F12] text-[#F4F1EA]"
                        : "border-[#D8D2C4] bg-[#F4F1EA]/40 text-[#111418] hover:border-[#111418]"
                    }`}
                  >
                    {paymentMethod === "banktransfer" && (
                      <Check className="w-4 h-4 text-[#F5C518] absolute top-3 right-3" />
                    )}
                    <Landmark className={`w-5 h-5 mb-2 ${paymentMethod === "banktransfer" ? "text-[#F5C518]" : "text-[#5B616B]"}`} />
                    <div className="font-bold text-sm">Bank Transfer</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod("online")}
                    aria-pressed={paymentMethod === "online"}
                    className={`relative p-5 rounded-[6px] border-2 text-left transition-colors ${
                      paymentMethod === "online"
                        ? "border-[#F5C518] bg-[#0D0F12] text-[#F4F1EA]"
                        : "border-[#D8D2C4] bg-[#F4F1EA]/40 text-[#111418] hover:border-[#111418]"
                    }`}
                  >
                    {paymentMethod === "online" && (
                      <Check className="w-4 h-4 text-[#F5C518] absolute top-3 right-3" />
                    )}
                    <CreditCard className={`w-5 h-5 mb-2 ${paymentMethod === "online" ? "text-[#F5C518]" : "text-[#5B616B]"}`} />
                    <div className="font-bold text-sm">Online Transfer</div>
                  </button>
                </div>
                {fieldErrors.paymentmethod && (
                  <p className="text-xs text-[#C2412D] mb-4">{fieldErrors.paymentmethod}</p>
                )}

                <div className="bg-[#F5C518]/15 border border-[#F5C518] rounded-[4px] p-4 text-sm text-[#111418]">
                  <strong>Important:</strong> You will need to pay 50% of the total amount (
                  <strong>{formatPrice(totalPrice / 2)}</strong>
                  {currency !== "USD" ? ` · $${(totalPrice / 2).toFixed(2)} USD` : ""}) before delivery. The remaining
                  balance will be due upon pickup.
                </div>
              </section>

              {/* 04 Terms */}
              <section className="bg-white border border-[#D8D2C4] rounded-[6px] p-6 sm:p-8">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(e) => setTermsAccepted(e.target.checked)}
                    className="mt-1 w-5 h-5 accent-[#0D0F12]"
                  />
                  <span className="text-sm text-[#111418] leading-relaxed">
                    I agree to the{" "}
                    <Link href="/terms" target="_blank" className="underline font-semibold">
                      terms and conditions
                    </Link>{" "}
                    and confirm that all information provided is accurate.
                  </span>
                </label>
                {fieldErrors.terms && (
                  <p className="text-xs text-[#C2412D] mt-2">{fieldErrors.terms}</p>
                )}

                {errorMsg && (
                  <div
                    role="alert"
                    className="mt-5 border-l-4 border-[#C2412D] bg-[#C2412D]/10 px-4 py-3 rounded-[4px] text-sm text-[#9A3120]"
                  >
                    {errorMsg}
                  </div>
                )}
              </section>
            </div>

            {/* Right Sticky Summary Ticket */}
            <aside className="lg:col-span-4 lg:sticky lg:top-24">
              <div className="bg-white border border-[#D8D2C4] rounded-[6px] overflow-hidden shadow-sm">
                {vehicle.image?.[0] && (
                  <img
                    src={vehicle.image[0]}
                    alt={vehicle.name}
                    className="w-full h-44 object-cover"
                  />
                )}
                <div className="p-6 space-y-4">
                  <div>
                    <p className="poster-kicker text-[#5B616B]">Summary</p>
                    <h3 className="poster-h3 text-[#111418] mt-1">{vehicle.name}</h3>
                    <p className="text-xs text-[#5B616B]">Model: {vehicle.model}</p>
                  </div>

                  <div className="ticket-divider pt-4 space-y-2.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-[#5B616B]">Start Date</span>
                      <span className="font-semibold">
                        {startDateUser ? formatShortDate(startDateUser) : "Not selected"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#5B616B]">End Date</span>
                      <span className="font-semibold">
                        {endDateUser ? formatShortDate(endDateUser) : "Not selected"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#5B616B]">Daily Rate</span>
                      <span className="font-semibold">{formatPrice(vehicle.price, { compact: true })}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#5B616B]">Days</span>
                      <span className="font-semibold">{rentalDays > 0 ? rentalDays : "—"}</span>
                    </div>
                  </div>

                  <div className="ticket-divider pt-4">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="poster-kicker text-[#5B616B]">Total</span>
                      <span className="font-display text-3xl sm:text-4xl text-[#111418] leading-none">
                        {formatPrice(totalPrice)}
                      </span>
                    </div>
                    {currency !== "USD" && (
                      <p className="text-[11px] text-[#5B616B] text-right mt-1">
                        Base total: ${totalPrice.toFixed(2)} USD
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || !termsAccepted || !paymentMethod || rentalDays <= 0}
                    className="w-full min-h-[50px] bg-[#F5C518] hover:bg-[#FFD84A] text-[#0D0F12] rounded-[6px] font-bold text-base transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {submitting ? "Confirming..." : "Confirm Booking"}
                  </button>
                </div>
              </div>
            </aside>

            {/* Mobile Sticky Submit Bar */}
            <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0D0F12] text-[#F4F1EA] border-t border-[#2C323A] px-4 py-3 flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-widest text-[#A7ADB6]">Total</p>
                <p className="font-display text-2xl text-[#F5C518] leading-none">
                  {formatPrice(totalPrice)}
                </p>
              </div>
              <button
                type="submit"
                disabled={submitting || !termsAccepted || !paymentMethod || rentalDays <= 0}
                className="min-h-[44px] px-6 bg-[#F5C518] text-[#0D0F12] rounded-[6px] font-bold text-sm disabled:opacity-50"
              >
                {submitting ? "Working..." : "Confirm Booking"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
