"use client";

import React, { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Upload, X } from "lucide-react";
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
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className="min-h-[42px] px-4 py-2 bg-[#F5C518] hover:bg-[#FFD84A] text-[#0D0F12] rounded-[4px] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer">
        <Upload className="w-3.5 h-3.5" />
        Upload Documents
      </PopoverTrigger>
      <PopoverContent className="w-80 bg-[#F4F1EA] text-[#111418] border border-[#D8D2C4] rounded-[6px] p-4 shadow-xl">
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-xs font-medium leading-relaxed bg-[#0D0F12] text-[#F4F1EA] p-3 rounded-[4px]">
            Please upload the 50% paid slip, driving License and Identity card Image Front and back
          </p>

          <input
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp"
            onChange={handleFiles}
            className="w-full text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-[4px] file:border-0 file:bg-[#0D0F12] file:text-[#F4F1EA] file:font-semibold"
            required={images.length === 0}
          />

          {previews.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {previews.map((src, i) => (
                <div key={i} className="relative">
                  <img
                    src={src}
                    alt={`Document preview ${i + 1}`}
                    className="w-full h-16 object-cover rounded-[3px] border border-[#D8D2C4]"
                  />
                  <button
                    type="button"
                    onClick={() => removeFile(i)}
                    aria-label="Remove file"
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#C2412D] text-white flex items-center justify-center"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || images.length === 0}
            className="w-full min-h-[40px] bg-[#1F7A4D] hover:bg-[#175C3A] text-[#F4F1EA] rounded-[4px] text-xs font-bold uppercase tracking-wider disabled:opacity-50 transition-colors"
          >
            {submitting ? "Uploading..." : "Submit"}
          </button>
        </form>
      </PopoverContent>
    </Popover>
  );
}
