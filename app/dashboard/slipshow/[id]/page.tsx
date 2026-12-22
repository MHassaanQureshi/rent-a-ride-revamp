import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import Slipview from "@/app/components/ShowDoc";
import { connectDataBase } from "@/lib/db";
import { isValidObjectId } from "@/lib/api";
import Slip from "@/models/documents";
import bookings from "@/models/booking";
import { ArrowLeft } from "lucide-react";

interface SlipDoc {
  booking_id: string;
  image: string[];
}

export default async function SlipPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect(`/auth/login?callbackUrl=${encodeURIComponent(`/dashboard/slipshow/${id}`)}`);
  }

  if (!isValidObjectId(id)) {
    return (
      <div className="min-h-[85vh] bg-[#0D0F12] text-[#F4F1EA] pt-28 pb-20 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-[#161A1F] border border-[#2C323A] rounded-[6px] p-10 text-center">
          <h1 className="poster-h3 mb-3">NO SLIP AVAILABLE FOR PREVIEW</h1>
          <Link href="/dashboard/user" className="min-h-[44px] px-6 bg-[#F5C518] text-[#0D0F12] rounded-[6px] text-sm font-bold inline-flex items-center">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  let slipData: SlipDoc | null = null;
  let forbidden = false;
  let dbFailed = false;

  try {
    await connectDataBase();
    const targetBooking = await bookings
      .findById(id)
      .select("user_id provider_id vehicle_name")
      .lean<{
        user_id?: { toString(): string };
        provider_id?: { toString(): string };
      } | null>();

    if (!targetBooking) {
      slipData = null;
    } else {
      const isRenter = targetBooking.user_id?.toString() === session.user.id;
      const isProvider = targetBooking.provider_id?.toString() === session.user.id;
      if (!isRenter && !isProvider) {
        forbidden = true;
      } else {
        const slip = await Slip.findOne({ booking_id: id }).lean<SlipDoc | null>();
        if (slip) slipData = JSON.parse(JSON.stringify(slip)) as SlipDoc;
      }
    }
  } catch (err) {
    console.error("Slip view DB error:", err);
    dbFailed = true;
  }

  const backHref =
    session.user.role === "provider" ? "/dashboard/provider" : "/dashboard/user";

  return (
    <div className="min-h-screen bg-[#0D0F12] text-[#F4F1EA] pt-28 pb-20">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <Link
          href={backHref}
          className="poster-kicker text-[#A7ADB6] hover:text-[#F5C518] inline-flex items-center gap-1.5 mb-4 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Dashboard
        </Link>
        <h1 className="poster-h1 text-[#F4F1EA] mb-10">Uploaded Documents</h1>

        {dbFailed ? (
          <div className="bg-[#161A1F] border border-[#2C323A] rounded-[6px] p-12 text-center">
            <h2 className="poster-h3 text-[#C2412D]">Unable to load documents right now</h2>
          </div>
        ) : forbidden ? (
          <div className="bg-[#161A1F] border border-[#C2412D]/50 rounded-[6px] p-12 text-center">
            <p className="poster-kicker text-[#C2412D] mb-2">Forbidden</p>
            <h2 className="poster-h3 text-[#F4F1EA]">
              You do not have permission to view these documents.
            </h2>
          </div>
        ) : slipData ? (
          <Slipview car={slipData} />
        ) : (
          <div className="bg-[#161A1F] border border-dashed border-[#2C323A] rounded-[6px] p-12 text-center">
            <h2 className="poster-h3 text-[#F4F1EA]">NO SLIP AVAILABLE FOR PREVIEW</h2>
          </div>
        )}
      </div>
    </div>
  );
}
