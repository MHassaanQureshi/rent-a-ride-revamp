"use client";

import React, { useState } from "react";
import { AnimatePresence, motion, PanInfo, useReducedMotion } from "motion/react";
import { Car, ChevronLeft, ChevronRight } from "lucide-react";

interface PhotoGalleryProps {
  images: string[];
  altBase: string;
  overlayTopLeft?: React.ReactNode;
  overlayTopRight?: React.ReactNode;
}

const EASE: [number, number, number, number] = [0.2, 0.7, 0.2, 1];

export default function PhotoGallery({
  images,
  altBase,
  overlayTopLeft,
  overlayTopRight,
}: PhotoGalleryProps) {
  const safeImages = Array.isArray(images) ? images.filter(Boolean) : [];
  const [[index, direction], setSlide] = useState<[number, number]>([0, 0]);
  const prefersReduced = useReducedMotion();

  const count = safeImages.length;
  const current = count > 0 ? ((index % count) + count) % count : 0;

  const paginate = (newDir: number) => {
    if (count <= 1) return;
    setSlide(([prev]) => [prev + newDir, newDir]);
  };

  const jumpTo = (target: number) => {
    if (target === current) return;
    setSlide([target, target > current ? 1 : -1]);
  };

  const handleDragEnd = (_e: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (count <= 1) return;
    if (info.offset.x < -60 || info.velocity.x < -450) {
      paginate(1);
    } else if (info.offset.x > 60 || info.velocity.x > 450) {
      paginate(-1);
    }
  };

  return (
    <div className="space-y-3">
      {/* Main Gallery Viewport */}
      <div className="relative w-full h-[330px] sm:h-[400px] lg:h-[460px] bg-[#F6F5F2] md:rounded-[24px] md:border md:border-[#E5E7EB] overflow-hidden select-none touch-pan-y">
        {count === 0 ? (
          <div className="w-full h-full flex items-center justify-center text-[#64748B]">
            <Car className="w-16 h-16" />
          </div>
        ) : (
          <AnimatePresence initial={false} mode="popLayout" custom={direction}>
            <motion.img
              key={current}
              src={safeImages[current]}
              alt={`${altBase} photo ${current + 1}`}
              custom={direction}
              initial={
                prefersReduced
                  ? { opacity: 1 }
                  : { x: direction >= 0 ? 40 : -40, opacity: 0 }
              }
              animate={{ x: 0, opacity: 1 }}
              exit={
                prefersReduced
                  ? { opacity: 0 }
                  : { x: direction >= 0 ? -40 : 40, opacity: 0 }
              }
              transition={{ duration: prefersReduced ? 0.01 : 0.3, ease: EASE }}
              drag={count > 1 && !prefersReduced ? "x" : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.22}
              onDragEnd={handleDragEnd}
              className="absolute inset-0 w-full h-full object-cover cursor-grab active:cursor-grabbing"
              draggable={false}
            />
          </AnimatePresence>
        )}

        {/* Top Overlay Slot (back/share buttons on mobile) */}
        {overlayTopLeft && (
          <div className="absolute top-4 left-4 z-20 flex items-center gap-2">
            {overlayTopLeft}
          </div>
        )}
        {overlayTopRight && (
          <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
            {overlayTopRight}
          </div>
        )}

        {/* Prev / Next Arrows */}
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => paginate(-1)}
              aria-label="Previous photo"
              className="absolute left-3.5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/90 hover:bg-white text-[#14171A] border border-[#E5E7EB] shadow-md flex items-center justify-center transition-transform active:scale-95"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => paginate(1)}
              aria-label="Next photo"
              className="absolute right-3.5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/90 hover:bg-white text-[#14171A] border border-[#E5E7EB] shadow-md flex items-center justify-center transition-transform active:scale-95"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        {/* Photo Counter Pill */}
        {count > 0 && (
          <div className="absolute bottom-3.5 right-3.5 z-20 px-3 py-1 rounded-full bg-[#14171A]/75 text-white text-xs font-semibold backdrop-blur-sm">
            {current + 1} / {count}
          </div>
        )}
      </div>

      {/* Thumbnail Strip (hidden if only 1 photo) */}
      {count > 1 && (
        <div className="flex gap-2.5 overflow-x-auto no-scrollbar px-4 md:px-0 pb-1">
          {safeImages.map((src, i) => {
            const active = i === current;
            return (
              <button
                type="button"
                key={i}
                onClick={() => jumpTo(i)}
                aria-label={`View photo ${i + 1}`}
                aria-pressed={active}
                className={`relative w-[76px] h-[56px] shrink-0 rounded-[12px] overflow-hidden border-2 transition-all duration-200 ${
                  active
                    ? "border-[#0F3D2E] opacity-100 shadow-sm"
                    : "border-transparent opacity-65 hover:opacity-100"
                }`}
              >
                <img src={src} alt={`${altBase} angle ${i + 1}`} className="w-full h-full object-cover" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
