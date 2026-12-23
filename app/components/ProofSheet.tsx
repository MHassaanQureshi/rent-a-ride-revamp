"use client";

import React, { useEffect, useState } from "react";
import BottomSheet from "./motion/BottomSheet";
import { Upload } from "lucide-react";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp"];

export type ProofAngle = "front" | "back" | "left" | "right";
export type FuelLevel = "empty" | "quarter" | "half" | "three_quarter" | "full";

export interface ProofPayload {
  photos: Record<ProofAngle, string>;
  fuelLevel: FuelLevel;
  odometerKm: number;
  note: string;
}

const angles: Array<{ key: ProofAngle; label: string }> = [
  { key: "front", label: "Front" },
  { key: "back", label: "Back" },
  { key: "left", label: "Left" },
  { key: "right", label: "Right" },
];

export default function ProofSheet({
  open,
  mode,
  vehicleName,
  loading,
  onClose,
  onSubmit,
}: {
  open: boolean;
  mode: "pickup" | "return";
  vehicleName: string;
  loading: boolean;
  onClose: () => void;
  onSubmit: (proof: ProofPayload) => void;
}) {
  const [photos, setPhotos] = useState<Record<ProofAngle, string>>({
    front: "",
    back: "",
    left: "",
    right: "",
  });
  const [fuelLevel, setFuelLevel] = useState<FuelLevel>("half");
  const [odometerKm, setOdometerKm] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setPhotos({ front: "", back: "", left: "", right: "" });
    setFuelLevel("half");
    setOdometerKm("");
    setNote("");
    setError("");
  }, [open]);

  const readImage = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      if (!ALLOWED_TYPES.includes(file.type)) {
        reject(new Error("Only PNG, JPG or WEBP photos are allowed."));
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        reject(new Error("Each photo must be 5MB or smaller."));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Could not read the photo."));
      reader.readAsDataURL(file);
    });

  const handlePhoto = async (key: ProofAngle, file?: File) => {
    if (!file) return;
    try {
      const image = await readImage(file);
      setPhotos((current) => ({ ...current, [key]: image }));
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add photo.");
    }
  };

  const complete =
    angles.every(({ key }) => Boolean(photos[key])) &&
    odometerKm.trim().length > 0 &&
    Number.isFinite(Number(odometerKm)) &&
    Number(odometerKm) >= 0;

  const submit = () => {
    if (!complete) {
      setError("Add all 4 photos and an odometer reading.");
      return;
    }
    onSubmit({
      photos,
      fuelLevel,
      odometerKm: Number(odometerKm),
      note: note.trim(),
    });
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      kicker={mode === "pickup" ? "Pickup proof" : "Return proof"}
      title={mode === "pickup" ? "Confirm Pickup" : "Confirm Return"}
      maxWidthClass="md:max-w-[620px]"
    >
      <p className="text-sm text-[#64748B] mb-4">{vehicleName}</p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {angles.map(({ key, label }) => (
          <label
            key={key}
            className={`relative h-28 rounded-[16px] border border-dashed overflow-hidden cursor-pointer flex flex-col items-center justify-center gap-2 text-xs font-bold ${
              photos[key] ? "border-[#059669] bg-[#ECFDF5]" : "border-[#CBD5E1] bg-[#F6F5F2]"
            }`}
          >
            {photos[key] ? (
              <img src={photos[key]} alt={`${label} proof`} className="absolute inset-0 h-full w-full object-cover" />
            ) : (
              <>
                <Upload className="h-5 w-5 text-[#0F3D2E]" />
                <span>{label}</span>
              </>
            )}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              onChange={(event) => handlePhoto(key, event.target.files?.[0])}
            />
          </label>
        ))}
      </div>

      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
          Fuel level
          <select
            value={fuelLevel}
            onChange={(event) => setFuelLevel(event.target.value as FuelLevel)}
            className="mt-1 h-[52px] w-full rounded-[14px] border border-[#E5E7EB] px-3 text-sm normal-case text-[#14171A]"
          >
            <option value="empty">Empty</option>
            <option value="quarter">1/4</option>
            <option value="half">1/2</option>
            <option value="three_quarter">3/4</option>
            <option value="full">Full</option>
          </select>
        </label>
        <label className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
          Odometer (km)
          <input
            type="number"
            min={0}
            value={odometerKm}
            onChange={(event) => setOdometerKm(event.target.value)}
            placeholder="0"
            className="mt-1 h-[52px] w-full rounded-[14px] border border-[#E5E7EB] px-3 text-sm normal-case text-[#14171A]"
          />
        </label>
      </div>

      <label className="mt-4 block text-xs font-bold uppercase tracking-wider text-[#64748B]">
        Optional note
        <textarea
          rows={3}
          maxLength={500}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Example: small scratch on the left door"
          className="mt-1 w-full rounded-[14px] border border-[#E5E7EB] px-3 py-3 text-sm normal-case text-[#14171A] resize-none"
        />
      </label>

      {error && <p className="mt-3 text-sm font-medium text-[#DC2626]">{error}</p>}
      <button
        type="button"
        disabled={!complete || loading}
        onClick={submit}
        className="mt-5 min-h-[52px] w-full rounded-full bg-[#0F3D2E] text-sm font-bold text-white disabled:opacity-50"
      >
        {loading ? "Saving..." : mode === "pickup" ? "Confirm Pickup" : "Confirm Return"}
      </button>
    </BottomSheet>
  );
}
