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
      <div className="bg-[#161A1F] border border-dashed border-[#2C323A] rounded-[6px] p-12 text-center">
        <h2 className="poster-h3 text-[#F4F1EA]">NO SLIP AVAILABLE FOR PREVIEW</h2>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {images.map((imgSrc, i) => (
        <div
          key={i}
          className="bg-[#161A1F] border border-[#2C323A] rounded-[6px] overflow-hidden p-3"
        >
          <p className="poster-kicker text-[#A7ADB6] mb-2">Document 0{i + 1}</p>
          <a href={imgSrc} target="_blank" rel="noopener noreferrer" className="block">
            <img
              src={imgSrc}
              alt={`Uploaded document ${i + 1}`}
              className="w-full h-72 object-contain bg-[#0D0F12] rounded-[4px]"
            />
          </a>
        </div>
      ))}
    </div>
  );
}
