"use client";

import React, { useState } from "react";
import type { ProviderTerms } from "@/lib/marketplaceConfig";
import { useRouter } from "next/navigation";
import { Bike, Car, Check, Truck, Upload, X } from "lucide-react";
import { useToast } from "./ToastProvider";
import { useCurrency } from "./CurrencyProvider";
import { CURRENCIES, CurrencyCode, convertToBase, getCurrencyMeta } from "@/lib/currency";
import { imageToDataUrl } from "@/lib/compressImage";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp"];

export default function AddVehicle({ terms }: { terms: ProviderTerms }) {
  const router = useRouter();
  const { success: toastSuccess, error: toastError } = useToast();
  const { currency } = useCurrency();
  const [inputCurrency, setInputCurrency] = useState<CurrencyCode>(currency);

  const [formData, setFormData] = useState({
    name: "",
    model: "",
    fuel_type: "",
    color: "",
    description: "",
    price: "",
    Vehicletype: "",
    fromavailabilityDate: "",
    toavailabilityDate: "",
  });

  const [images, setImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [registrationDocs, setRegistrationDocs] = useState<Array<{ file: File; expiryDate: string }>>([]);
  const [driverMode, setDriverMode] = useState<"self_drive" | "with_driver" | "both">("self_drive");
  const [driverFeePerDay, setDriverFeePerDay] = useState("");
  const [bookingMode, setBookingMode] = useState<"instant_book" | "request_to_approve">("request_to_approve");
  const [cancellationPolicy, setCancellationPolicy] = useState<"flexible" | "moderate" | "strict">("moderate");
  const [securityDeposit, setSecurityDeposit] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const toBase64 = imageToDataUrl;

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setFieldErrors((prev) => ({ ...prev, [e.target.name]: "" }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const incoming = Array.from(e.target.files || []);
    const valid: File[] = [];
    const previews: string[] = [];

    for (const file of incoming) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        toastError(`${file.name}: Only PNG, JPG or WEBP files are allowed.`);
        continue;
      }
      if (file.size > MAX_FILE_SIZE) {
        toastError(`${file.name}: Must be 5MB or smaller.`);
        continue;
      }
      valid.push(file);
      previews.push(URL.createObjectURL(file));
    }

    setImages((prev) => [...prev, ...valid]);
    setImagePreviews((prev) => [...prev, ...previews]);
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
    setImagePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});

    if (!formData.Vehicletype) {
      setFieldErrors({ Vehicletype: "Please choose Car, Bike, or Pickup." });
      return;
    }
    if (Number(formData.price) <= 0) {
      setFieldErrors({ price: "Daily rental price must be greater than 0." });
      return;
    }
    if (
      formData.fromavailabilityDate &&
      formData.toavailabilityDate &&
      new Date(formData.toavailabilityDate) < new Date(formData.fromavailabilityDate)
    ) {
      setFieldErrors({
        toavailabilityDate: "Available Till must be on or after Available From.",
      });
      return;
    }
    if (images.length === 0) {
      setFieldErrors({ image: "Please upload at least 1 vehicle image." });
      return;
    }
    if (registrationDocs.length === 0) {
      setFieldErrors({ registrationDocs: "Please upload at least one vehicle registration document." });
      return;
    }
    const today = new Date();
    const todayValue = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    if (registrationDocs.some((document) => !document.expiryDate || document.expiryDate <= todayValue)) {
      setFieldErrors({ registrationDocs: "Each registration document must have an expiry date later than today." });
      return;
    }

    setIsLoading(true);
    try {
      const base64Images = await Promise.all(images.map((f) => toBase64(f)));
      const res = await fetch("/api/vehicles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          price: Number(formData.price),
          inputCurrency,
          image: base64Images,
          driverMode,
          driverFeePerDay: Number(driverFeePerDay || 0),
          bookingMode,
          cancellationPolicy,
          ...(securityDeposit.trim() ? { securityDeposit: Number(securityDeposit) } : {}),
        }),
      });

      const data = await res.json().catch(() => null);
      if (res.ok) {
        if (registrationDocs.length > 0) {
          const registrationImages = await Promise.all(
            registrationDocs.map(async (document) => ({
              url: await toBase64(document.file),
              expiryDate: document.expiryDate,
            }))
          );
          const vehicleId = data?.data?._id || data?.vehicle?._id || data?._id;
          if (vehicleId) {
            const docsRes = await fetch(`/api/vehicles/${vehicleId}/documents`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ registrationDocs: registrationImages }),
            });
            if (!docsRes.ok) {
              const docsData = await docsRes.json().catch(() => null);
              toastError(
                `Vehicle saved, but its documents were not: ${docsData?.error?.message || "please upload them again from your dashboard."}`
              );
              router.push("/dashboard/provider?tab=vehicles");
              return;
            }
          }
        }
        toastSuccess("Vehicle listed successfully!");
        router.push("/dashboard/provider?tab=vehicles");
      } else {
        if (data?.error?.fields) setFieldErrors(data.error.fields);
        const msg =
          data?.error?.message || data?.message || "Failed to add vehicle. Please try again.";
        setError(msg);
        toastError(msg);
      }
    } catch {
      setError("An error occurred. Please try again later.");
      toastError("Failed to list vehicle.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-[#F4F1EA] text-[#111418] pb-20">
      <section className="bg-[#0D0F12] text-[#F4F1EA] pt-28 pb-12 border-b border-[#2C323A]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="poster-kicker text-[#F5C518] mb-2">Provider</p>
          <h1 className="poster-h1 text-[#F4F1EA]">List Your Vehicle</h1>
          <p className="mt-3 text-base text-[#A7ADB6]">
            List your vehicle and start earning today
          </p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* 01 Vehicle Details */}
          <section className="bg-white border border-[#D8D2C4] rounded-[6px] p-6 sm:p-8 space-y-6">
            <div>
              <p className="poster-kicker text-[#5B616B] mb-1">01 / Specifications</p>
              <h2 className="poster-h3 text-[#111418]">Vehicle Details</h2>
            </div>

            <div>
              <p className="poster-kicker text-[#5B616B] mb-2">Vehicle Type *</p>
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
                      aria-pressed={active}
                      className={`relative p-4 rounded-[6px] border-2 flex flex-col items-center justify-center gap-1.5 transition-colors ${
                        active
                          ? "border-[#F5C518] bg-[#0D0F12] text-[#F4F1EA]"
                          : "border-[#D8D2C4] bg-[#F4F1EA]/40 text-[#111418] hover:border-[#111418]"
                      }`}
                    >
                      {active && (
                        <Check className="w-4 h-4 text-[#F5C518] absolute top-2 right-2" />
                      )}
                      <Icon className={`w-6 h-6 ${active ? "text-[#F5C518]" : "text-[#5B616B]"}`} />
                      <span className="font-bold text-sm">{label}</span>
                    </button>
                  );
                })}
              </div>
              {fieldErrors.Vehicletype && (
                <p className="text-xs text-[#C2412D] mt-1.5">{fieldErrors.Vehicletype}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="v-name" className="block poster-kicker text-[#5B616B] mb-1.5">
                  Vehicle Name *
                </label>
                <input
                  id="v-name"
                  name="name"
                  type="text"
                  placeholder="e.g., Toyota Camry"
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full min-h-[46px] px-3.5 rounded-[4px] border border-[#D8D2C4] bg-[#F4F1EA]/40"
                  required
                />
                {fieldErrors.name && (
                  <p className="text-xs text-[#C2412D] mt-1">{fieldErrors.name}</p>
                )}
              </div>

              <div>
                <label htmlFor="v-model" className="block poster-kicker text-[#5B616B] mb-1.5">
                  Model *
                </label>
                <input
                  id="v-model"
                  name="model"
                  type="text"
                  placeholder="e.g., 2023"
                  value={formData.model}
                  onChange={handleChange}
                  className="w-full min-h-[46px] px-3.5 rounded-[4px] border border-[#D8D2C4] bg-[#F4F1EA]/40"
                  required
                />
              </div>

              <div>
                <label htmlFor="v-fuel" className="block poster-kicker text-[#5B616B] mb-1.5">
                  Fuel Type *
                </label>
                <input
                  id="v-fuel"
                  name="fuel_type"
                  type="text"
                  placeholder="e.g., Petrol, Diesel"
                  value={formData.fuel_type}
                  onChange={handleChange}
                  className="w-full min-h-[46px] px-3.5 rounded-[4px] border border-[#D8D2C4] bg-[#F4F1EA]/40"
                  required
                />
              </div>

              <div>
                <label htmlFor="v-color" className="block poster-kicker text-[#5B616B] mb-1.5">
                  Color *
                </label>
                <input
                  id="v-color"
                  name="color"
                  type="text"
                  placeholder="e.g., Silver"
                  value={formData.color}
                  onChange={handleChange}
                  className="w-full min-h-[46px] px-3.5 rounded-[4px] border border-[#D8D2C4] bg-[#F4F1EA]/40"
                  required
                />
              </div>
            </div>
          </section>

          {/* 02 Description */}
          <section className="bg-white border border-[#D8D2C4] rounded-[6px] p-6 sm:p-8">
            <p className="poster-kicker text-[#5B616B] mb-1">02 / Overview</p>
            <label htmlFor="v-desc" className="block poster-h3 text-[#111418] mb-4">
              Description *
            </label>
            <textarea
              id="v-desc"
              name="description"
              rows={4}
              placeholder="Describe your vehicle's features and condition..."
              value={formData.description}
              onChange={handleChange}
              className="w-full p-3.5 rounded-[4px] border border-[#D8D2C4] bg-[#F4F1EA]/40 resize-y"
              required
            />
          </section>

          {/* 03 Price & Availability */}
          <section className="bg-white border border-[#D8D2C4] rounded-[6px] p-6 sm:p-8 space-y-5">
            <div>
              <p className="poster-kicker text-[#5B616B] mb-1">03 / Pricing & Dates</p>
              <h2 className="poster-h3 text-[#111418]">Price and Availability</h2>
            </div>

            <div>
              <label htmlFor="v-price" className="block poster-kicker text-[#5B616B] mb-1.5">
                Daily Rental Price *
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <select
                  aria-label="Price currency"
                  value={inputCurrency}
                  onChange={(e) => setInputCurrency(e.target.value as CurrencyCode)}
                  className="sm:w-44 min-h-[46px] px-3 rounded-[4px] border border-[#D8D2C4] bg-white text-sm font-bold text-[#111418]"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} ({c.symbol})
                    </option>
                  ))}
                </select>
                <input
                  id="v-price"
                  name="price"
                  type="number"
                  min={0.01}
                  step="any"
                  placeholder={`Daily rate in ${getCurrencyMeta(inputCurrency).code}`}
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
              {fieldErrors.price && (
                <p className="text-xs text-[#C2412D] mt-1">{fieldErrors.price}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="v-from" className="block poster-kicker text-[#5B616B] mb-1.5">
                  Available From *
                </label>
                <input
                  id="v-from"
                  type="date"
                  name="fromavailabilityDate"
                  value={formData.fromavailabilityDate}
                  onChange={handleChange}
                  className="w-full min-h-[46px] px-3.5 rounded-[4px] border border-[#D8D2C4] bg-[#F4F1EA]/40"
                  required
                />
              </div>

              <div>
                <label htmlFor="v-to" className="block poster-kicker text-[#5B616B] mb-1.5">
                  Available Till *
                </label>
                <input
                  id="v-to"
                  type="date"
                  name="toavailabilityDate"
                  value={formData.toavailabilityDate}
                  onChange={handleChange}
                  className="w-full min-h-[46px] px-3.5 rounded-[4px] border border-[#D8D2C4] bg-[#F4F1EA]/40"
                  required
                />
                {fieldErrors.toavailabilityDate && (
                  <p className="text-xs text-[#C2412D] mt-1">{fieldErrors.toavailabilityDate}</p>
                )}
              </div>
            </div>
          </section>

          {/* 04 Vehicle Images */}
          <section className="bg-white border border-[#D8D2C4] rounded-[6px] p-6 sm:p-8">
            <p className="poster-kicker text-[#5B616B] mb-1">04 / Photos</p>
            <h2 className="poster-h3 text-[#111418] mb-5">Vehicle Images *</h2>

            <div className="border-2 border-dashed border-[#D8D2C4] hover:border-[#0D0F12] rounded-[6px] p-8 text-center transition-colors bg-[#F4F1EA]/40">
              <Upload className="w-10 h-10 text-[#5B616B] mx-auto mb-3" />
              <p className="text-sm font-semibold text-[#111418] mb-1">
                Click to upload or drag and drop
              </p>
              <p className="text-xs text-[#5B616B] mb-4">PNG, JPG or WEBP (max. 5MB each)</p>
              <input
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp"
                onChange={handleImageChange}
                id="vehicle-image-upload"
                className="hidden"
              />
              <label
                htmlFor="vehicle-image-upload"
                className="inline-flex min-h-[44px] items-center gap-2 px-6 bg-[#0D0F12] hover:bg-[#2A2F36] text-[#F4F1EA] rounded-[6px] text-sm font-bold cursor-pointer transition-colors"
              >
                <Upload className="w-4 h-4 text-[#F5C518]" />
                Select Images
              </label>
            </div>
            {fieldErrors.image && (
              <p className="text-xs text-[#C2412D] mt-2">{fieldErrors.image}</p>
            )}

            {imagePreviews.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
                {imagePreviews.map((preview, idx) => (
                  <div key={idx} className="relative group">
                    <img
                      src={preview}
                      alt={`Preview ${idx + 1}`}
                      className="w-full h-28 object-cover rounded-[4px] border border-[#D8D2C4]"
                    />
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      aria-label={`Remove image ${idx + 1}`}
                      className="absolute -top-2 -right-2 w-7 h-7 bg-[#C2412D] text-white rounded-full flex items-center justify-center shadow"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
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
            <p className="text-sm text-[#64748B] mb-4">Upload the vehicle registration book or card. It will be reviewed by the platform.</p>
            <label className="min-h-[52px] inline-flex items-center gap-2 px-5 rounded-full border border-[#E5E7EB] text-sm font-bold text-[#0F3D2E] cursor-pointer">
              <Upload className="h-4 w-4" />
              {registrationDocs.length ? `${registrationDocs.length} document(s) selected` : "Select Documents"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                multiple
                className="sr-only"
                onChange={(event) => {
                  const files = Array.from(event.target.files || []).filter(
                    (file) =>
                      ["image/png", "image/jpeg", "image/webp"].includes(file.type) &&
                      file.size <= 5 * 1024 * 1024
                  );
                  setRegistrationDocs(files.slice(0, 6).map((file) => ({ file, expiryDate: "" })));
                }}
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
            {fieldErrors.registrationDocs && <p className="mt-2 text-xs text-[#DC2626]">{fieldErrors.registrationDocs}</p>}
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
            disabled={isLoading}
            className="w-full sm:w-auto min-h-[52px] px-10 bg-[#F5C518] hover:bg-[#FFD84A] text-[#0D0F12] rounded-[6px] font-bold text-base transition-colors disabled:opacity-50"
          >
            {isLoading ? "Adding Vehicle..." : "List Vehicle"}
          </button>
        </form>
      </div>
    </div>
  );
}
