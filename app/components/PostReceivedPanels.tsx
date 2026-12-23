"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Star, Upload, X } from "lucide-react";
import BottomSheet from "./motion/BottomSheet";
import { formatDateTime } from "@/lib/constants";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp"];

const toBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (err) => reject(err);
  });

export interface DamageReportData {
  description?: string;
  photos?: string[];
  repairNote?: string;
  reportedAt?: string;
  resolvedAt?: string;
  resolutionNote?: string;
}

export function DamageReportCard({
  report,
  title = "Damage reported by the owner",
}: {
  report?: DamageReportData | null;
  title?: string;
}) {
  if (!report?.description) return null;
  const photos = Array.isArray(report.photos) ? report.photos.filter(Boolean) : [];

  return (
    <div className="bg-[#FEE2E2]/65 border border-[#DC2626]/25 rounded-[18px] p-4 space-y-3">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wider text-[#991B1B]">{title}</p>
          <p className="text-sm text-[#14171A] mt-1 leading-relaxed">{report.description}</p>
          {report.repairNote && (
            <p className="text-xs font-medium text-[#991B1B] mt-2">
              <strong>Repair / deduction note:</strong> {report.repairNote}
            </p>
          )}
          {report.reportedAt && (
            <p className="text-[11px] text-[#64748B] mt-1">
              Reported: {formatDateTime(report.reportedAt)}
            </p>
          )}
        </div>
      </div>

      {photos.length > 0 && (
        <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
          {photos.map((src, i) => (
            <a
              key={i}
              href={src}
              target="_blank"
              rel="noopener noreferrer"
              className="w-20 h-16 shrink-0 rounded-[10px] overflow-hidden border border-[#DC2626]/25 bg-white"
            >
              <img src={src} alt={`Damage photo ${i + 1}`} className="w-full h-full object-cover" />
            </a>
          ))}
        </div>
      )}

      {report.resolvedAt && (
        <div className="pt-2.5 border-t border-[#DC2626]/20 text-xs text-[#065F46]">
          <strong>Damage resolved on {formatDateTime(report.resolvedAt)}</strong>
          {report.resolutionNote ? ` — ${report.resolutionNote}` : ""}
        </div>
      )}
    </div>
  );
}

export function ReturnVerificationSheet({
  open,
  vehicleName,
  vehicleImage,
  returnedAt,
  loading,
  onClose,
  onClearBooking,
  onReportDamage,
  pickupProof,
  returnProof,
}: {
  open: boolean;
  vehicleName: string;
  vehicleImage?: string;
  returnedAt?: string;
  loading: boolean;
  onClose: () => void;
  onClearBooking: (payload: { conditionNote: string; finalPaymentConfirmed: boolean }) => void;
  onReportDamage: (payload: { description: string; photos: string[]; repairNote: string }) => void;
  pickupProof?: any;
  returnProof?: any;
}) {
  const [choice, setChoice] = useState<"none" | "damage" | null>(null);
  const [conditionNote, setConditionNote] = useState("");
  const [finalPaymentConfirmed, setFinalPaymentConfirmed] = useState(true);

  const [description, setDescription] = useState("");
  const [repairNote, setRepairNote] = useState("");
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (open) {
      setChoice(null);
      setConditionNote("");
      setFinalPaymentConfirmed(true);
      setDescription("");
      setRepairNote("");
      setPhotoFiles([]);
      setPhotoPreviews([]);
      setErr("");
    }
  }, [open]);

  const handlePhotos = (e: React.ChangeEvent<HTMLInputElement>) => {
    const incoming = Array.from(e.target.files || []);
    const valid: File[] = [];
    const previews: string[] = [];
    for (const file of incoming) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setErr("Only PNG, JPG or WEBP damage photos are allowed.");
        continue;
      }
      if (file.size > MAX_FILE_SIZE) {
        setErr("Each damage photo must be 5MB or smaller.");
        continue;
      }
      if (photoFiles.length + valid.length >= 6) break;
      valid.push(file);
      previews.push(URL.createObjectURL(file));
    }
    setPhotoFiles((p) => [...p, ...valid]);
    setPhotoPreviews((p) => [...p, ...previews]);
  };

  const removePhoto = (idx: number) => {
    setPhotoFiles((p) => p.filter((_, i) => i !== idx));
    setPhotoPreviews((p) => p.filter((_, i) => i !== idx));
  };

  const submitDamage = async () => {
    if (description.trim().length < 3) {
      setErr("Please describe what is damaged (at least 3 characters).");
      return;
    }
    setErr("");
    const encoded = await Promise.all(photoFiles.map((f) => toBase64(f)));
    onReportDamage({
      description: description.trim(),
      photos: encoded,
      repairNote: repairNote.trim(),
    });
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      kicker="Return Verification"
      title="Return check"
      maxWidthClass="md:max-w-[560px]"
    >
      <div className="space-y-5">
        <div className="flex items-center gap-3.5 bg-[#F6F5F2] rounded-[16px] p-3.5 border border-[#E5E7EB]">
          {vehicleImage && (
            <img src={vehicleImage} alt={vehicleName} className="w-16 h-12 rounded-[10px] object-cover shrink-0" />
          )}
          <div className="min-w-0">
            <p className="font-display text-lg text-[#14171A] truncate">{vehicleName}</p>
            <p className="text-xs text-[#64748B]">
              Returned on: {formatDateTime(returnedAt)}
            </p>
          </div>
        </div>

        {(pickupProof || returnProof) && (
          <div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {([
              ["Pickup", pickupProof],
              ["Return", returnProof],
            ] as const).map(([label, proof]) => (
              <div key={label} className="rounded-[16px] border border-[#E5E7EB] p-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-2">{label}</p>
                {proof?.photos ? (
                  <div className="grid grid-cols-2 gap-1.5">
                    {(["front", "back", "left", "right"] as const).map((angle) =>
                      proof.photos[angle] ? (
                        <img
                          key={angle}
                          src={proof.photos[angle]}
                          alt={`${label} ${angle}`}
                          className="h-16 w-full rounded-[8px] object-cover"
                        />
                      ) : null
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-[#64748B]">Proof not provided.</p>
                )}
                {proof && (
                  <p className="mt-2 text-[11px] text-[#64748B]">
                    Fuel: {proof.fuelLevel} · Odometer: {Number(proof.odometerKm).toLocaleString("en-PK")} km
                  </p>
                )}
              </div>
            ))}
            </div>
            {pickupProof && returnProof && (
              <p className="mt-2 rounded-[12px] bg-[#F6F5F2] px-3 py-2 text-xs font-semibold text-[#64748B]">
                Distance: {Math.max(0, Number(returnProof.odometerKm) - Number(pickupProof.odometerKm)).toLocaleString("en-PK")} km
              </p>
            )}
          </div>
        )}

        {/* Two Big Choice Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              setChoice("none");
              setErr("");
            }}
            aria-pressed={choice === "none"}
            className={`p-5 rounded-[20px] border-2 text-left transition-colors ${
              choice === "none"
                ? "border-[#059669] bg-[#ECFDF5]"
                : "border-[#E5E7EB] bg-white hover:border-[#059669]/50"
            }`}
          >
            <CheckCircle2 className="w-6 h-6 text-[#059669] mb-2" />
            <p className="font-bold text-sm text-[#14171A]">No Damage — Clear Booking</p>
            <p className="text-xs text-[#64748B] mt-1">The vehicle is in good condition.</p>
          </button>

          <button
            type="button"
            onClick={() => {
              setChoice("damage");
              setErr("");
            }}
            aria-pressed={choice === "damage"}
            className={`p-5 rounded-[20px] border-2 text-left transition-colors ${
              choice === "damage"
                ? "border-[#DC2626] bg-[#FEE2E2]/70"
                : "border-[#E5E7EB] bg-white hover:border-[#DC2626]/50"
            }`}
          >
            <AlertTriangle className="w-6 h-6 text-[#DC2626] mb-2" />
            <p className="font-bold text-sm text-[#14171A]">Report Damage</p>
            <p className="text-xs text-[#64748B] mt-1">Add what is damaged.</p>
          </button>
        </div>

        {/* Option A: Clear Booking */}
        {choice === "none" && (
          <div className="space-y-4 pt-2 border-t border-[#E5E7EB]">
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1.5">
                Condition note (optional)
              </label>
              <textarea
                rows={2}
                maxLength={500}
                value={conditionNote}
                onChange={(e) => setConditionNote(e.target.value)}
                placeholder="e.g., Clean condition, no scratches, fuel level matched."
                className="w-full p-3.5 rounded-[14px] border border-[#E5E7EB] bg-white text-sm resize-none outline-none focus:border-[#0F3D2E]"
              />
            </div>

            <label className="flex items-start gap-2.5 cursor-pointer bg-[#F6F5F2] rounded-[14px] p-3.5">
              <input
                type="checkbox"
                checked={finalPaymentConfirmed}
                onChange={(e) => setFinalPaymentConfirmed(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#0F3D2E]"
              />
              <span className="text-sm text-[#14171A] font-medium">
                Remaining 50% balance confirmed paid
              </span>
            </label>

            <button
              type="button"
              disabled={loading}
              onClick={() =>
                onClearBooking({
                  conditionNote: conditionNote.trim(),
                  finalPaymentConfirmed,
                })
              }
              className="w-full min-h-[50px] bg-[#0F3D2E] hover:bg-[#0B2E22] text-white rounded-full font-semibold text-sm transition-colors disabled:opacity-50"
            >
              {loading ? "Clearing..." : "Clear Booking"}
            </button>
          </div>
        )}

        {/* Option B: Damage Report Form */}
        {choice === "damage" && (
          <div className="space-y-4 pt-2 border-t border-[#E5E7EB]">
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1.5">
                Damage description *
              </label>
              <textarea
                rows={3}
                maxLength={1000}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setErr("");
                }}
                placeholder="Describe what is damaged..."
                className="w-full p-3.5 rounded-[14px] border border-[#E5E7EB] bg-white text-sm resize-none outline-none focus:border-[#DC2626]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1.5">
                Damage photos (optional, up to 6)
              </label>
              <label className="inline-flex min-h-[44px] items-center gap-2 px-4 rounded-full border border-[#E5E7EB] bg-[#F6F5F2] hover:bg-[#E5E7EB]/60 text-sm font-semibold text-[#14171A] cursor-pointer">
                <Upload className="w-4 h-4 text-[#DC2626]" />
                Add Photos
                <input
                  type="file"
                  multiple
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handlePhotos}
                  className="hidden"
                />
              </label>

              {photoPreviews.length > 0 && (
                <div className="flex gap-2.5 flex-wrap mt-3">
                  {photoPreviews.map((src, i) => (
                    <div key={i} className="relative w-20 h-16">
                      <img src={src} alt={`Damage preview ${i + 1}`} className="w-full h-full object-cover rounded-[10px] border border-[#E5E7EB]" />
                      <button
                        type="button"
                        onClick={() => removePhoto(i)}
                        aria-label="Remove photo"
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#DC2626] text-white flex items-center justify-center"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1.5">
                Repair / deduction note (optional)
              </label>
              <input
                type="text"
                maxLength={500}
                value={repairNote}
                onChange={(e) => setRepairNote(e.target.value)}
                placeholder="e.g., Estimated repair PKR 8,000"
                className="w-full h-[48px] px-4 rounded-[14px] border border-[#E5E7EB] bg-white text-sm outline-none focus:border-[#DC2626]"
              />
            </div>

            {err && <p className="text-xs font-medium text-[#DC2626]">{err}</p>}

            <button
              type="button"
              disabled={loading}
              onClick={submitDamage}
              className="w-full min-h-[50px] bg-[#DC2626] hover:bg-[#B91C1C] text-white rounded-full font-semibold text-sm transition-colors disabled:opacity-50"
            >
              {loading ? "Sending..." : "Send Damage Report"}
            </button>
          </div>
        )}
      </div>
    </BottomSheet>
  );
}

export function ClearancePanel({
  open,
  vehicleName,
  mode = "complete",
  loading,
  onClose,
  onSubmit,
}: {
  open: boolean;
  vehicleName: string;
  mode?: "complete" | "resolve";
  loading: boolean;
  onClose: () => void;
  onSubmit: (payload: { note: string; finalPaymentConfirmed: boolean }) => void;
}) {
  const [note, setNote] = useState("");
  const [finalPaymentConfirmed, setFinalPaymentConfirmed] = useState(true);

  useEffect(() => {
    if (open) {
      setNote("");
      setFinalPaymentConfirmed(true);
    }
  }, [open]);

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      kicker={mode === "resolve" ? "Close Review" : "Return Verification"}
      title={mode === "resolve" ? "Resolved & Closed" : "Clear Booking"}
      maxWidthClass="md:max-w-md"
    >
      <p className="text-sm text-[#64748B] mb-4">
        {mode === "resolve"
          ? `Mark the damage review for ${vehicleName} as resolved.`
          : `Confirm that ${vehicleName} was received back with no damage.`}
      </p>
      <div className="space-y-4">
        <textarea
          rows={3}
          maxLength={500}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={mode === "resolve" ? "Resolution note (optional)" : "Condition note (optional)"}
          className="w-full p-3.5 rounded-[14px] border border-[#E5E7EB] bg-white text-sm resize-none outline-none focus:border-[#0F3D2E]"
        />
        <label className="flex items-start gap-2.5 cursor-pointer bg-[#F6F5F2] rounded-[14px] p-3.5">
          <input
            type="checkbox"
            checked={finalPaymentConfirmed}
            onChange={(e) => setFinalPaymentConfirmed(e.target.checked)}
            className="mt-0.5 w-4 h-4 accent-[#0F3D2E]"
          />
          <span className="text-sm font-medium text-[#14171A]">
            {mode === "resolve" ? "Final settlement / payment confirmed" : "Remaining 50% balance confirmed paid"}
          </span>
        </label>
        <div className="flex flex-col-reverse sm:flex-row gap-2.5 sm:justify-end pt-2">
          <button type="button" onClick={onClose} disabled={loading} className="min-h-[46px] px-5 rounded-full border border-[#E5E7EB] text-sm font-semibold">
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => onSubmit({ note: note.trim(), finalPaymentConfirmed })}
            className="min-h-[46px] px-6 rounded-full bg-[#0F3D2E] hover:bg-[#0B2E22] text-white text-sm font-semibold disabled:opacity-50"
          >
            {loading ? "Saving..." : mode === "resolve" ? "Resolved & Closed" : "Clear Booking"}
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}

export function FlagIssuePanel({
  open,
  vehicleName,
  loading,
  onClose,
  onSubmit,
}: {
  open: boolean;
  vehicleName: string;
  loading: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setReason("");
      setError("");
    }
  }, [open]);

  return (
    <BottomSheet open={open} onClose={onClose} kicker="Damage Check" title="Report Damage" maxWidthClass="md:max-w-md">
      <p className="text-sm text-[#64748B] mb-4">
        Describe the damage reported for <strong className="text-[#14171A]">{vehicleName}</strong>.
      </p>
      <div className="space-y-4">
        <textarea
          rows={4}
          maxLength={500}
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
            setError("");
          }}
          placeholder="What is damaged?"
          className="w-full p-3.5 rounded-[14px] border border-[#DC2626]/30 bg-white text-sm resize-none outline-none focus:border-[#DC2626]"
        />
        {error && <p className="text-xs font-medium text-[#DC2626]">{error}</p>}
        <div className="flex flex-col-reverse sm:flex-row gap-2.5 sm:justify-end pt-2">
          <button type="button" onClick={onClose} disabled={loading} className="min-h-[46px] px-5 rounded-full border border-[#E5E7EB] text-sm font-semibold">
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              if (reason.trim().length < 3) {
                setError("Please describe what is damaged.");
                return;
              }
              onSubmit(reason.trim());
            }}
            className="min-h-[46px] px-6 rounded-full bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-semibold disabled:opacity-50"
          >
            {loading ? "Sending..." : "Send Damage Report"}
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}

export function ResolvePanel({
  open,
  vehicleName,
  loading,
  onClose,
  onSubmit,
}: {
  open: boolean;
  vehicleName: string;
  loading: boolean;
  onClose: () => void;
  onSubmit: (payload: { resolutionNote: string; finalPaymentConfirmed: boolean }) => void;
}) {
  const [resolutionNote, setResolutionNote] = useState("");
  const [finalPaymentConfirmed, setFinalPaymentConfirmed] = useState(true);

  useEffect(() => {
    if (open) {
      setResolutionNote("");
      setFinalPaymentConfirmed(true);
    }
  }, [open]);

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      kicker="Close Review"
      title="Resolved & Closed"
      maxWidthClass="md:max-w-md"
    >
      <p className="text-sm text-[#64748B] mb-4">
        Mark the damage review for <strong className="text-[#14171A]">{vehicleName}</strong> as
        resolved. This frees the vehicle immediately.
      </p>

      <div className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-[#64748B] mb-1.5">
            Resolution note (optional)
          </label>
          <textarea
            rows={3}
            maxLength={500}
            value={resolutionNote}
            onChange={(e) => setResolutionNote(e.target.value)}
            placeholder="e.g., Repair settled by customer."
            className="w-full p-3.5 rounded-[14px] border border-[#E5E7EB] bg-white text-sm resize-none"
          />
        </div>

        <label className="flex items-start gap-2.5 cursor-pointer bg-[#F6F5F2] rounded-[14px] p-3.5">
          <input
            type="checkbox"
            checked={finalPaymentConfirmed}
            onChange={(e) => setFinalPaymentConfirmed(e.target.checked)}
            className="mt-0.5 w-4 h-4 accent-[#0F3D2E]"
          />
          <span className="text-sm font-medium text-[#14171A]">
            Final settlement / payment confirmed
          </span>
        </label>

        <div className="flex flex-col-reverse sm:flex-row gap-2.5 sm:justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="min-h-[46px] px-5 rounded-full border border-[#E5E7EB] text-sm font-semibold"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() =>
              onSubmit({ resolutionNote: resolutionNote.trim(), finalPaymentConfirmed })
            }
            className="min-h-[46px] px-6 rounded-full bg-[#0F3D2E] hover:bg-[#0B2E22] text-white text-sm font-semibold disabled:opacity-50"
          >
            {loading ? "Closing..." : "Resolved & Closed"}
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}

export function LateNotePanel({
  open,
  vehicleName,
  initialNote = "",
  initialEscalated = false,
  loading,
  onClose,
  onSubmit,
}: {
  open: boolean;
  vehicleName: string;
  initialNote?: string;
  initialEscalated?: boolean;
  loading: boolean;
  onClose: () => void;
  onSubmit: (payload: { note: string; escalated: boolean }) => void;
}) {
  const [note, setNote] = useState(initialNote);
  const [escalated, setEscalated] = useState(initialEscalated);

  useEffect(() => {
    if (open) {
      setNote(initialNote);
      setEscalated(initialEscalated);
    }
  }, [open, initialNote, initialEscalated]);

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      kicker="Overdue Follow-up"
      title="Late-return note"
      maxWidthClass="md:max-w-md"
    >
      <p className="text-sm text-[#64748B] mb-4">
        Add a short note for <strong className="text-[#14171A]">{vehicleName}</strong>.
      </p>

      <div className="space-y-4">
        <textarea
          rows={3}
          maxLength={500}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g., Called customer, awaiting return..."
          className="w-full p-3.5 rounded-[14px] border border-[#E5E7EB] bg-white text-sm resize-none"
        />

        <label className="flex items-start gap-2.5 cursor-pointer bg-[#FEE2E2]/60 rounded-[14px] p-3.5">
          <input
            type="checkbox"
            checked={escalated}
            onChange={(e) => setEscalated(e.target.checked)}
            className="mt-0.5 w-4 h-4 accent-[#DC2626]"
          />
          <span className="text-sm font-semibold text-[#991B1B]">
            Mark as escalated
          </span>
        </label>

        <div className="flex flex-col-reverse sm:flex-row gap-2.5 sm:justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="min-h-[46px] px-5 rounded-full border border-[#E5E7EB] text-sm font-semibold"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => onSubmit({ note: note.trim(), escalated })}
            className="min-h-[46px] px-6 rounded-full bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-semibold disabled:opacity-50"
          >
            {loading ? "Saving..." : "Save Note"}
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}

export function ReviewPanel({
  open,
  vehicleName,
  initialRating = 5,
  initialReview = "",
  loading,
  onClose,
  onSubmit,
}: {
  open: boolean;
  vehicleName: string;
  initialRating?: number;
  initialReview?: string;
  loading: boolean;
  onClose: () => void;
  onSubmit: (payload: { rating: number; review: string }) => void;
}) {
  const [rating, setRating] = useState(initialRating);
  const [review, setReview] = useState(initialReview);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (open) {
      setRating(initialRating || 5);
      setReview(initialReview || "");
      setErr("");
    }
  }, [open, initialRating, initialReview]);

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      kicker="Optional Feedback"
      title="Leave a Review"
      maxWidthClass="md:max-w-md"
    >
      <p className="text-sm text-[#64748B] mb-4">
        Share your experience with <strong className="text-[#14171A]">{vehicleName}</strong>.
      </p>

      <div className="space-y-4">
        <div className="flex items-center gap-1.5">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              type="button"
              key={n}
              onClick={() => setRating(n)}
              aria-label={`Rate ${n} star${n === 1 ? "" : "s"}`}
              className="p-1.5 rounded-full hover:bg-[#F6F5F2] transition-colors"
            >
              <Star
                className={`w-6 h-6 ${
                  n <= rating ? "fill-[#0F3D2E] text-[#0F3D2E]" : "text-[#CBD5E1]"
                }`}
              />
            </button>
          ))}
        </div>

        <textarea
          rows={3}
          maxLength={1000}
          value={review}
          onChange={(e) => {
            setReview(e.target.value);
            setErr("");
          }}
          placeholder="How was the vehicle and handover?"
          className="w-full p-3.5 rounded-[14px] border border-[#E5E7EB] bg-white text-sm resize-none"
        />
        {err && <p className="text-xs text-[#DC2626]">{err}</p>}

        <div className="flex flex-col-reverse sm:flex-row gap-2.5 sm:justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="min-h-[46px] px-5 rounded-full border border-[#E5E7EB] text-sm font-semibold"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              if (review.trim().length < 3) {
                setErr("Please write a brief review.");
                return;
              }
              onSubmit({ rating, review: review.trim() });
            }}
            className="min-h-[46px] px-6 rounded-full bg-[#0F3D2E] text-white text-sm font-semibold disabled:opacity-50"
          >
            {loading ? "Saving..." : "Submit Review"}
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}
