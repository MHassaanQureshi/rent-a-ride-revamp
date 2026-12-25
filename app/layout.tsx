import type { Metadata } from "next";
import { Fraunces, Manrope } from "next/font/google";
import "./globals.css";
import SiteHeader from "@/app/components/motion/SiteHeader";
import BottomTabBar from "@/app/components/motion/BottomTabBar";
import Footer from "@/app/components/Footer";
import { Provider } from "./Providers";
import AiAgent from "./components/AiAgent";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXTAUTH_URL || "https://rent-a-ride-updated.vercel.app"),
  title: {
    default: "Rent A Ride — Cars, Bikes & Pickups",
    template: "%s | Rent A Ride",
  },
  description:
    "Experience the freedom of the open road with our premium fleet of vehicles. Browse cars, bikes, and pickups, book online, or list your vehicle.",
  openGraph: {
    title: "Rent A Ride",
    description:
      "Experience the freedom of the open road with our premium fleet of vehicles. From economy to luxury, we've got you covered.",
    type: "website",
    siteName: "Rent A Ride",
  },
  twitter: {
    card: "summary_large_image",
    title: "Rent A Ride",
    description:
      "Experience the freedom of the open road with our premium fleet of vehicles.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${fraunces.variable} ${manrope.variable}`}>
      <head>
        <noscript>
          <style>{`[style*="opacity:0"],[style*="opacity: 0"]{opacity:1!important;transform:none!important;clip-path:none!important;}`}</style>
        </noscript>
      </head>
      <body className="antialiased bg-white text-[#14171A] min-h-screen flex flex-col overflow-x-clip">
        <Provider>
          <SiteHeader />
          <main className="flex-1 flex flex-col">{children}</main>
          <Footer />
          <BottomTabBar />
          <AiAgent enabled={process.env.AI_AGENT_ENABLED !== "false"} />
        </Provider>
      </body>
    </html>
  );
}
