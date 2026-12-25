import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/authz";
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
  const sessionUser = await getSessionUser();
  const session = sessionUser ? { user: sessionUser } : null;

  if (!session?.user?.id) {
    redirect(`/auth/login?callbackUrl=${encodeURIComponent(`/dashboard/slipshow/${id}`)}`);
  }

  const backHref =
    session.user.role === "provider" ? "/dashboard/provider" : "/dashboard/user";

  if (!isValidObjectId(id)) {
    return (
      <div className="min-h-[82vh] bg-white text-[#14171A] pt-24 pb-20 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-[#F6F5F2] border border-[#E5E7EB] rounded-[28px] p-10 text-center">
          <h1 className="showroom-h3 mb-4">NO SLIP AVAILABLE FOR PREVIEW</h1>
          <Link href={backHref} className="min-h-[46px] px-6 bg-[#0F3D2E] text-white rounded-full text-sm font-semibold inline-flex items-center">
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
      .select("user_id provider_id")
      .lean<{
        user_id?: { toString(): string };
        provider_id?: { toString(): string };
      } | null>();

    if (targetBooking) {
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

  return (
    <div className="min-h-screen bg-white text-[#14171A] pt-24 md:pt-28 pb-24">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-10">
        <Link
          href={backHref}
          className="showroom-kicker hover:text-[#0F3D2E] inline-flex items-center gap-1.5 mb-3 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Dashboard
        </Link>
        <h1 className="showroom-h1 text-[#14171A] mb-8">Uploaded Documents</h1>

        {dbFailed ? (
          <div className="bg-[#FEE2E2] border border-[#DC2626]/25 rounded-[24px] p-12 text-center">
            <h2 className="showroom-h3 text-[#991B1B]">Unable to load documents right now</h2>
          </div>
        ) : forbidden ? (
          <div className="bg-[#FEE2E2] border border-[#DC2626]/25 rounded-[24px] p-12 text-center">
            <p className="showroom-kicker text-[#DC2626] mb-2">Forbidden</p>
            <h2 className="showroom-h3 text-[#991B1B]">
              You do not have permission to view these documents.
            </h2>
          </div>
        ) : slipData ? (
          <Slipview car={slipData} />
        ) : (
          <div className="bg-[#F6F5F2] border border-[#E5E7EB] rounded-[24px] p-12 text-center">
            <h2 className="showroom-h3 text-[#14171A]">NO SLIP AVAILABLE FOR PREVIEW</h2>
          </div>
        )}
      </div>
    </div>
  );
}
