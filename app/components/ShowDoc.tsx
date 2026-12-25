import React from "react";

interface SlipProp {
  car: {
    booking_id: string;
    image?: string[];
  };
}

export default function Slipview({ car }: SlipProp) {
  const images = Array.isArray(car.image) ? car.image.filter(Boolean) : [];

  if (images.length === 0) {
    return (
      <div className="bg-[#F6F5F2] border border-[#E5E7EB] rounded-[24px] p-12 text-center">
        <h2 className="showroom-h3 text-[#14171A]">NO SLIP AVAILABLE FOR PREVIEW</h2>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {images.map((imgSrc, i) => (
        <div
          key={i}
          className="bg-white border border-[#E5E7EB] rounded-[24px] overflow-hidden p-3 shadow-[0_6px_18px_rgba(20,23,26,0.05)]"
        >
          <p className="showroom-kicker mb-2 px-1">Document 0{i + 1}</p>
          <a href={imgSrc} target="_blank" rel="noopener noreferrer" className="block">
            <img
              src={imgSrc}
              alt={`Uploaded document ${i + 1}`}
              className="w-full h-72 object-contain bg-[#F6F5F2] rounded-[16px]"
            />
          </a>
        </div>
      ))}
    </div>
  );
}
