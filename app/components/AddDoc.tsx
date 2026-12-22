"use client";

import React, { useState } from "react";
import { Upload, X } from "lucide-react";
import BottomSheet from "./motion/BottomSheet";
import { useToast } from "./ToastProvider";

interface AddSlipProps {
  Vehicle_id: string;
  booking_id: string;
  onUploaded?: () => void;
}

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp"];

export default function AddSlip({ booking_id, Vehicle_id, onUploaded }: AddSlipProps) {
  const { success: toastSuccess, error: toastError } = useToast();
  const [open, setOpen] = useState(false);
  const [images, setImages] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const toBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (err) => reject(err);
    });

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const incoming = Array.from(e.target.files || []);
    const valid: File[] = [];
    const nextPreviews: string[] = [];

    for (const file of incoming) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        toastError(`${file.name}: Only PNG, JPG or WEBP allowed.`);
        continue;
      }
      if (file.size > MAX_FILE_SIZE) {
        toastError(`${file.name}: Max file size is 5MB.`);
        continue;
      }
      valid.push(file);
      nextPreviews.push(URL.createObjectURL(file));
    }

    setImages((prev) => [...prev, ...valid]);
    setPreviews((prev) => [...prev, ...nextPreviews]);
  };

  const removeFile = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
    setPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (images.length === 0) {
      toastError("Please select at least 1 document image.");
      return;
    }

    setSubmitting(true);
    try {
      const base64Images = await Promise.all(images.map((f) => toBase64(f)));
      const res = await fetch("/api/slip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ booking_id, Vehicle_id, image: base64Images }),
      });

      const data = await res.json().catch(() => null);
      if (res.ok) {
        toastSuccess("Documents uploaded successfully!");
        setImages([]);
        setPreviews([]);
        setOpen(false);
        onUploaded?.();
      } else {
        toastError(data?.error?.message || "Failed to upload documents.");
      }
    } catch {
      toastError("Unable to upload documents. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full sm:w-auto min-h-[44px] px-5 bg-[#0F3D2E] hover:bg-[#0B2E22] text-white rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
      >
        <Upload className="w-4 h-4" />
        Upload Documents
      </button>

      <BottomSheet
        open={open}
        onClose={() => setOpen(false)}
        kicker="Payment Verification"
        title="Upload Documents"
        maxWidthClass="md:max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-sm leading-relaxed bg-[#F6F5F2] border border-[#E5E7EB] text-[#14171A] p-4 rounded-[14px]">
            Please upload the 50% paid slip, driving License and Identity card Image Front and back
          </p>

          <label className="w-full min-h-[52px] px-4 rounded-[14px] border-2 border-dashed border-[#E5E7EB] hover:border-[#0F3D2E] bg-white text-sm font-semibold text-[#0F3D2E] flex items-center justify-center gap-2 cursor-pointer transition-colors">
            <Upload className="w-4 h-4" />
            Choose images
            <input
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFiles}
              className="hidden"
            />
          </label>

          {previews.length > 0 && (
            <div className="grid grid-cols-3 gap-2.5">
              {previews.map((src, i) => (
                <div key={i} className="relative">
                  <img
                    src={src}
                    alt={`Document preview ${i + 1}`}
                    className="w-full h-20 object-cover rounded-[12px] border border-[#E5E7EB]"
                  />
                  <button
                    type="button"
                    onClick={() => removeFile(i)}
                    aria-label="Remove file"
                    className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#DC2626] text-white flex items-center justify-center shadow"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || images.length === 0}
            className="w-full min-h-[50px] bg-[#0F3D2E] hover:bg-[#0B2E22] text-white rounded-full text-sm font-semibold disabled:opacity-50 transition-colors"
          >
            {submitting ? "Uploading..." : "Upload"}
          </button>
        </form>
      </BottomSheet>
    </>
  );
}
