"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Car } from "lucide-react";
import PriceTag from "./PriceTag";
import VerifiedBadge from "./VerifiedBadge";

export interface VehicleCardData {
  _id: string;
  name: string;
  model: string;
  fuel_type: string;
  color: string;
  description?: string;
  price: number | string;
  image: string[];
  availability?: string;
  city?: string;
  Vehicletype: string;
  docVerificationStatus?: string;
  featured?: boolean;
}

export default function VehicleCard({ vehicle }: { vehicle: VehicleCardData }) {
  const [imgErr, setImgErr] = useState(false);
  const images = Array.isArray(vehicle.image) ? vehicle.image.filter(Boolean) : [];
  const firstImg = images[0] || "";
  const isPaused = vehicle.availability === "No";

  return (
    <Link
      href={`/listing/${vehicle._id}`}
      className="group flex flex-col h-full bg-white border border-[#E5E7EB] rounded-[24px] overflow-hidden shadow-[0_6px_18px_rgba(20,23,26,0.05)] hover:shadow-[0_14px_30px_rgba(20,23,26,0.09)] hover:-translate-y-1 transition-all duration-300"
    >
      {/* 16:10 Photo Frame */}
      <div className="relative aspect-[16/10] w-full bg-[#F6F5F2] overflow-hidden">
        {!imgErr && firstImg ? (
          <img
            src={firstImg}
            alt={vehicle.name}
            onError={() => setImgErr(true)}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[#64748B]">
            <Car className="w-12 h-12" />
          </div>
        )}

        {/* Top-left Availability Pill */}
        <div className="absolute top-3 left-3">
          {vehicle.featured && (
            <span className="mr-2 inline-flex items-center px-2.5 py-1 rounded-full bg-[#F97316] text-white text-[11px] font-bold">
              Featured
            </span>
          )}
          {isPaused ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEE2E2] text-[#DC2626] text-xs font-semibold border border-[#DC2626]/20">
              <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]" />
              Paused
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ECFDF5] text-[#059669] text-xs font-semibold border border-[#059669]/20">
              <span className="w-1.5 h-1.5 rounded-full bg-[#059669]" />
              Available
            </span>
          )}
        </div>

        {/* Bottom-right Photo Count */}
        {images.length > 1 && (
          <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-[#14171A]/70 text-white text-[11px] font-semibold backdrop-blur-sm">
            {images.length} photos
          </div>
        )}
      </div>

      {/* Details */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          <p className="showroom-kicker text-[11px] mb-1">
            {vehicle.Vehicletype}
            {vehicle.city ? ` · ${vehicle.city}` : ""}
          </p>
          <h2 className="font-display text-xl sm:text-[22px] text-[#14171A] leading-snug capitalize">
            {vehicle.name}
            {" "}
            <VerifiedBadge status={vehicle.docVerificationStatus} compact />
          </h2>
          <p className="text-sm text-[#64748B] mt-1">
            {vehicle.model} · {vehicle.fuel_type}
            {vehicle.city ? ` · ${vehicle.city}` : ""}
          </p>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#E5E7EB]/80">
          <PriceTag amount={vehicle.price} size="md" />
          <span className="text-sm font-semibold text-[#0F3D2E] group-hover:underline whitespace-nowrap">
            View Details
          </span>
        </div>
      </div>
    </Link>
  );
}
