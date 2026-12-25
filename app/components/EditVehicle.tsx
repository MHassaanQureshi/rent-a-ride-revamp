"use client";

import React, { useState, useRef } from "react";
import type { ProviderTerms } from "@/lib/marketplaceConfig";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Bike, Car, Check, Truck, Upload } from "lucide-react";
import { toDateInputValue } from "@/lib/constants";
import { useToast } from "./ToastProvider";
import { CURRENCIES, CurrencyCode, convertFromBase, convertToBase, isValidCurrency } from "@/lib/currency";
import { showAmountIn, type TypedAmount } from "@/lib/pricing";
import { imageToDataUrl } from "@/lib/compressImage";

interface VehicleType {
  vehicle: {
    _id: string;
    name: string;
    model: string;
    fuel_type: string;
    color: string;
    description: string;
    price: number;
    image: string[];
    Vehicletype: string;
    fromavailabilityDate: string;
    toavailabilityDate: string;
    availability: string;
    provider_id: string;
    driverMode?: "self_drive" | "with_driver" | "both";
    driverFeePerDay?: number;
    bookingMode?: "instant_book" | "request_to_approve";
    cancellationPolicy?: "flexible" | "moderate" | "strict";
    securityDeposit?: number;
    priceInput?: Partial<Record<"price" | "driverFeePerDay" | "securityDeposit", { amount?: number; currency?: CurrencyCode }>>;
  };
}

export default function EditVehicle({ vehicle, terms }: VehicleType & { terms: ProviderTerms }) {
  const router = useRouter();
  const { success: toastSuccess, error: toastError } = useToast();
  const savedCurrency: CurrencyCode = isValidCurrency(vehicle.priceInput?.price?.currency)
    ? vehicle.priceInput.price.currency
    : "PKR";
  // Show exactly what the provider typed when we have it, otherwise the stored PKR amount converted.
  const savedAmount = (field: "price" | "driverFeePerDay" | "securityDeposit") => {
    const entered = vehicle.priceInput?.[field];
    if (typeof entered?.amount === "number" && entered.currency === savedCurrency) return String(entered.amount);
    const base = vehicle[field];
    if (base === undefined || base === null) return "";
    return String(Math.round(convertFromBase(Number(base), savedCurrency) * 100) / 100);
  };
  const [inputCurrency, setInputCurrency] = useState<CurrencyCode>(savedCurrency);

  const [formData, setFormData] = useState({
    name: vehicle.name || "",
    model: vehicle.model || "",
    fuel_type: vehicle.fuel_type || "",
    color: vehicle.color || "",
    description: vehicle.description || "",
    price: savedAmount("price"),
    Vehicletype: vehicle.Vehicletype || "car",
    availability: vehicle.availability === "No" ? "No" : "Yes",
    fromavailabilityDate: toDateInputValue(vehicle.fromavailabilityDate),
    toavailabilityDate: toDateInputValue(vehicle.toavailabilityDate),
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [registrationDocs, setRegistrationDocs] = useState<Array<{ file: File; expiryDate: string }>>([]);
  const [driverMode, setDriverMode] = useState<"self_drive" | "with_driver" | "both">(vehicle.driverMode || "self_drive");
  const [driverFeePerDay, setDriverFeePerDay] = useState(savedAmount("driverFeePerDay") || "0");
  const [bookingMode, setBookingMode] = useState<"instant_book" | "request_to_approve">(vehicle.bookingMode || "request_to_approve");
  const [cancellationPolicy, setCancellationPolicy] = useState<"flexible" | "moderate" | "strict">(vehicle.cancellationPolicy || "moderate");
  const [securityDeposit, setSecurityDeposit] = useState(savedAmount("securityDeposit"));

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const toBase64 = imageToDataUrl;

  // Switching currency converts the amounts already in the form, so the real price does not change.
  const typedAmounts = useRef<Record<string, TypedAmount>>({});
  const changeCurrency = (next: CurrencyCode) => {
    const convert = (field: string, shown: string) => {
      const typed = typedAmounts.current[field];
      if (!typed || showAmountIn(typed, inputCurrency) !== shown) {
        typedAmounts.current[field] = { value: shown, currency: inputCurrency };
      }
      return showAmountIn(typedAmounts.current[field], next);
    };
    setFormData({ ...formData, price: convert("price", formData.price) });
    setDriverFeePerDay(convert("driverFee", driverFeePerDay));
    setSecurityDeposit(convert("deposit", securityDeposit));
    setInputCurrency(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (Number(formData.price) <= 0) {
      setError("Daily rental price must be greater than 0.");
      return;
    }
    if (
      formData.fromavailabilityDate &&
      formData.toavailabilityDate &&
      new Date(formData.toavailabilityDate) < new Date(formData.fromavailabilityDate)
    ) {
      setError("Available Till date must be on or after Available From date.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/vehicles/${vehicle._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          price: Number(formData.price),
          inputCurrency,
          driverMode,
          driverFeePerDay: Number(driverFeePerDay || 0),
          bookingMode,
          cancellationPolicy,
          ...(securityDeposit.trim() ? { securityDeposit: Number(securityDeposit) } : {}),
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        if (registrationDocs.length) {
          if (registrationDocs.some((document) => !document.expiryDate)) {
            setError("Each registration document must have an expiry date.");
            setSaving(false);
            return;
          }
          const today = new Date();
          const todayValue = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
          if (registrationDocs.some((document) => document.expiryDate <= todayValue)) {
            setError("Document expiry must be later than today.");
            setSaving(false);
            return;
          }
          const documents = await Promise.all(
            registrationDocs.map(async (document) => ({
              url: await toBase64(document.file),
              expiryDate: document.expiryDate,
            }))
          );
          await fetch(`/api/vehicles/${vehicle._id}/documents`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ registrationDocs: documents }),
          });
        }
        toastSuccess("Vehicle updated successfully!");
        router.push("/dashboard/provider?tab=vehicles");
        router.refresh();
      } else {
        const msg =
          data?.error?.message || data?.message || "Failed to save changes.";
        setError(msg);
        toastError(msg);
      }
    } catch {
      setError("Network error while saving changes.");
      toastError("Network error while saving changes.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-[#F4F1EA] text-[#111418] pb-20">
      <section className="bg-[#0D0F12] text-[#F4F1EA] pt-28 pb-12 border-b border-[#2C323A]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link
            href="/dashboard/provider?tab=vehicles"
            className="poster-kicker text-[#A7ADB6] hover:text-[#F5C518] inline-flex items-center gap-1.5 mb-4 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Dashboard
          </Link>
          <h1 className="poster-h1 text-[#F4F1EA]">Edit Vehicle</h1>
          <p className="mt-2 text-base text-[#A7ADB6]">{vehicle.name}</p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        <form onSubmit={handleSubmit} className="space-y-6">
          <section className="bg-white border border-[#D8D2C4] rounded-[6px] p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-dashed border-[#D8D2C4]">
              <div>
                <p className="poster-kicker text-[#5B616B]">01 / Specifications</p>
                <h2 className="poster-h3 text-[#111418] mt-1">Vehicle Details</h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  setFormData((p) => ({
                    ...p,
                    availability: p.availability === "Yes" ? "No" : "Yes",
                  }))
                }
                className={`min-h-[40px] px-4 rounded-[4px] text-xs font-bold uppercase tracking-wider border transition-colors ${
                  formData.availability === "Yes"
                    ? "bg-[#1F7A4D] text-[#F4F1EA] border-[#1F7A4D]"
                    : "bg-[#C2412D] text-[#F4F1EA] border-[#C2412D]"
                }`}
              >
                {formData.availability === "Yes" ? "Active (Click to Pause)" : "Paused (Click to Resume)"}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {[
                { key: "car", label: "Car", Icon: Car },
                { key: "bike", label: "Bike", Icon: Bike },
                { key: "pickup", label: "Pickup", Icon: Truck },
              ].map(({ key, label, Icon }) => {
                const active = formData.Vehicletype === key;
                return (
                  <button
                    type="button"
                    key={key}
                    onClick={() => setFormData({ ...formData, Vehicletype: key })}
                    className={`relative p-4 rounded-[6px] border-2 flex flex-col items-center gap-1 transition-colors ${
                      active
                        ? "border-[#F5C518] bg-[#0D0F12] text-[#F4F1EA]"
                        : "border-[#D8D2C4] bg-[#F4F1EA]/40 text-[#111418]"
                    }`}
                  >
                    {active && <Check className="w-4 h-4 text-[#F5C518] absolute top-2 right-2" />}
                    <Icon className={`w-5 h-5 ${active ? "text-[#F5C518]" : "text-[#5B616B]"}`} />
                    <span className="font-bold text-sm">{label}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="ev-name" className="block poster-kicker text-[#5B616B] mb-1.5">
                  Vehicle Name
                </label>
                <input
                  id="ev-name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full min-h-[46px] px-3.5 rounded-[4px] border border-[#D8D2C4] bg-[#F4F1EA]/40"
                  required
                />
              </div>

              <div>
                <label htmlFor="ev-model" className="block poster-kicker text-[#5B616B] mb-1.5">
                  Model
                </label>
                <input
                  id="ev-model"
                  name="model"
                  value={formData.model}
                  onChange={handleChange}
                  className="w-full min-h-[46px] px-3.5 rounded-[4px] border border-[#D8D2C4] bg-[#F4F1EA]/40"
                  required
                />
              </div>

              <div>
                <label htmlFor="ev-fuel" className="block poster-kicker text-[#5B616B] mb-1.5">
                  Fuel Type
                </label>
                <input
                  id="ev-fuel"
                  name="fuel_type"
                  value={formData.fuel_type}
                  onChange={handleChange}
                  className="w-full min-h-[46px] px-3.5 rounded-[4px] border border-[#D8D2C4] bg-[#F4F1EA]/40"
                  required
                />
              </div>

              <div>
                <label htmlFor="ev-color" className="block poster-kicker text-[#5B616B] mb-1.5">
                  Color
                </label>
                <input
                  id="ev-color"
                  name="color"
                  value={formData.color}
                  onChange={handleChange}
                  className="w-full min-h-[46px] px-3.5 rounded-[4px] border border-[#D8D2C4] bg-[#F4F1EA]/40"
                  required
                />
              </div>
            </div>
          </section>

          <section className="bg-white border border-[#D8D2C4] rounded-[6px] p-6 sm:p-8">
            <label htmlFor="ev-desc" className="block poster-kicker text-[#5B616B] mb-2">
              02 / Description
            </label>
            <textarea
              id="ev-desc"
              name="description"
              rows={4}
              value={formData.description}
              onChange={handleChange}
              className="w-full p-3.5 rounded-[4px] border border-[#D8D2C4] bg-[#F4F1EA]/40 resize-y"
              required
            />
          </section>

          <section className="bg-white border border-[#D8D2C4] rounded-[6px] p-6 sm:p-8 space-y-5">
            <p className="poster-kicker text-[#5B616B]">03 / Price & Availability</p>
            <div>
              <label htmlFor="ev-price" className="block poster-kicker text-[#5B616B] mb-1.5">
                Daily Rental Price
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <select
                  aria-label="Price currency"
                  value={inputCurrency}
                  onChange={(e) => changeCurrency(e.target.value as CurrencyCode)}
                  className="sm:w-44 min-h-[46px] px-3 rounded-[4px] border border-[#D8D2C4] bg-white text-sm font-bold text-[#111418]"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} ({c.symbol})
                    </option>
                  ))}
                </select>
                <input
                  id="ev-price"
                  type="number"
                  min={0.01}
                  step="any"
                  name="price"
                  value={formData.price}
                  onChange={handleChange}
                  className="flex-1 min-h-[46px] px-3.5 rounded-[4px] border border-[#D8D2C4] bg-[#F4F1EA]/40"
                  required
                />
              </div>
              <p className="text-xs text-[#5B616B] mt-1.5">
                The driver fee and security deposit below use this currency too.
                {terms.feePercent > 0 && Number(formData.price) > 0
                  ? ` You receive ${inputCurrency} ${(Math.round(Number(formData.price) * (100 - terms.feePercent)) / 100).toLocaleString("en-PK")} per day after the ${terms.feePercent}% platform fee.`
                  : ""}
                {inputCurrency !== "PKR" && Number(formData.price) > 0
                  ? ` Stored as about PKR ${Math.round(convertToBase(Number(formData.price), inputCurrency)).toLocaleString("en-PK")} per day.`
                  : ""}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="ev-from" className="block poster-kicker text-[#5B616B] mb-1.5">
                  Available From
                </label>
                <input
                  id="ev-from"
                  type="date"
                  name="fromavailabilityDate"
                  value={formData.fromavailabilityDate}
                  onChange={handleChange}
                  className="w-full min-h-[46px] px-3.5 rounded-[4px] border border-[#D8D2C4] bg-[#F4F1EA]/40"
                  required
                />
              </div>
              <div>
                <label htmlFor="ev-to" className="block poster-kicker text-[#5B616B] mb-1.5">
                  Available Till
                </label>
                <input
                  id="ev-to"
                  type="date"
                  name="toavailabilityDate"
                  value={formData.toavailabilityDate}
                  onChange={handleChange}
                  className="w-full min-h-[46px] px-3.5 rounded-[4px] border border-[#D8D2C4] bg-[#F4F1EA]/40"
                  required
                />
              </div>
            </div>
          </section>

          <section className="bg-white border border-[#E5E7EB] rounded-[24px] p-6 sm:p-8">
            <p className="showroom-kicker mb-1">Marketplace settings</p>
            <h2 className="showroom-h3 text-[#14171A] mb-4">Driver & Booking</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(["self_drive", "with_driver", "both"] as const).map((mode) => (
                <button key={mode} type="button" onClick={() => setDriverMode(mode)} className={`min-h-[48px] rounded-[14px] border text-sm font-bold ${driverMode === mode ? "border-[#0F3D2E] bg-[#ECFDF5] text-[#0F3D2E]" : "border-[#E5E7EB] text-[#64748B]"}`}>
                  {mode === "self_drive" ? "Self-Drive" : mode === "with_driver" ? "With Driver" : "Both"}
                </button>
              ))}
            </div>
            {(driverMode === "with_driver" || driverMode === "both") && (
              <label className="mt-4 block text-xs font-bold uppercase tracking-wider text-[#64748B]">Driver fee per day ({inputCurrency})<input type="number" min={0} step="any" value={driverFeePerDay} onChange={(event) => setDriverFeePerDay(event.target.value)} className="mt-1 h-[52px] w-full rounded-[14px] border border-[#E5E7EB] px-3 text-sm normal-case" /></label>
            )}
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(["request_to_approve", "instant_book"] as const).map((mode) => (
                <button key={mode} type="button" onClick={() => setBookingMode(mode)} className={`min-h-[48px] rounded-[14px] border text-sm font-bold ${bookingMode === mode ? "border-[#0F3D2E] bg-[#ECFDF5] text-[#0F3D2E]" : "border-[#E5E7EB] text-[#64748B]"}`}>
                  {mode === "instant_book" ? "Instant Book" : "Approve First"}
                </button>
              ))}
            </div>
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                Cancellation policy
                <select value={cancellationPolicy} onChange={(event) => setCancellationPolicy(event.target.value as "flexible" | "moderate" | "strict")} className="mt-1 h-[52px] w-full rounded-[14px] border border-[#E5E7EB] px-3 text-sm normal-case">
                  <option value="flexible">Flexible ({terms.refunds.flexible}% refund)</option>
                  <option value="moderate">Moderate ({terms.refunds.moderate}% refund)</option>
                  <option value="strict">Strict ({terms.refunds.strict}% refund)</option>
                </select>
              </label>
              <label className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                Security deposit ({inputCurrency})
                <input type="number" min={0} step="any" value={securityDeposit} onChange={(event) => setSecurityDeposit(event.target.value)} placeholder="Leave blank to use default" className="mt-1 h-[52px] w-full rounded-[14px] border border-[#E5E7EB] px-3 text-sm normal-case" />
              </label>
            </div>
          </section>

          <section className="bg-white border border-[#E5E7EB] rounded-[24px] p-6 sm:p-8">
            <p className="showroom-kicker mb-1">Vehicle papers</p>
            <h2 className="showroom-h3 text-[#14171A] mb-2">Registration Proof</h2>
            <p className="text-sm text-[#64748B] mb-4">Upload a new registration book or card photo for review.</p>
            <label className="min-h-[52px] inline-flex items-center gap-2 px-5 rounded-full border border-[#E5E7EB] text-sm font-bold text-[#0F3D2E] cursor-pointer">
              <Upload className="h-4 w-4" />
              {registrationDocs.length ? `${registrationDocs.length} document(s) selected` : "Select Documents"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                multiple
                className="sr-only"
                onChange={(event) =>
                  setRegistrationDocs(
                    Array.from(event.target.files || [])
                      .filter((file) => ["image/png", "image/jpeg", "image/webp"].includes(file.type) && file.size <= 5 * 1024 * 1024)
                      .slice(0, 6)
                      .map((file) => ({ file, expiryDate: "" }))
                  )
                }
              />
            </label>
            {registrationDocs.map((document, index) => (
              <div key={`${document.file.name}-${index}`} className="mt-3 rounded-[14px] border border-[#E5E7EB] bg-[#F6F5F2] p-3">
                <p className="text-sm font-bold text-[#14171A]">{document.file.name}</p>
                <label className="mt-2 block text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                  Expiry date
                  <input
                    type="date"
                    min={(() => {
                      const tomorrow = new Date();
                      tomorrow.setDate(tomorrow.getDate() + 1);
                      return `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, "0")}-${String(tomorrow.getDate()).padStart(2, "0")}`;
                    })()}
                    value={document.expiryDate}
                    onChange={(event) =>
                      setRegistrationDocs((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, expiryDate: event.target.value } : item
                        )
                      )
                    }
                    className="mt-1 h-[48px] w-full rounded-[12px] border border-[#E5E7EB] bg-white px-3 text-sm normal-case"
                    required
                  />
                </label>
              </div>
            ))}
          </section>

          {error && (
            <div
              role="alert"
              className="border-l-4 border-[#C2412D] bg-[#C2412D]/10 px-4 py-3 rounded-[4px] text-sm text-[#9A3120]"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto min-h-[50px] px-10 bg-[#F5C518] hover:bg-[#FFD84A] text-[#0D0F12] rounded-[6px] font-bold text-base transition-colors disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save changes"}
          </button>
        </form>
      </div>
    </div>
  );
}
