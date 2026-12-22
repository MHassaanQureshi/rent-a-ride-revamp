import type { Metadata } from "next";
import { Suspense } from "react";
import ListingClient from "../components/ListingClient";
import Loader from "../components/Loader";

export const metadata: Metadata = {
  title: "Explore Our Fleet",
  description:
    "Find the perfect vehicle for your journey from our diverse collection of cars, bikes, and pickups.",
};

export default function ListingPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F4F1EA] pt-28"><Loader /></div>}>
      <ListingClient />
    </Suspense>
  );
}
