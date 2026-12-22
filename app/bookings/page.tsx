import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { ArrowRight } from "lucide-react";

export default async function BookingsPage() {
  const session = await getServerSession(authOptions);
  if (session?.user?.id) {
    redirect("/dashboard/user");
  }

  return (
    <div className="min-h-[80vh] bg-white text-[#14171A] pt-24 pb-24 px-4 flex items-center justify-center">
      <div className="max-w-md w-full bg-[#F6F5F2] border border-[#E5E7EB] rounded-[28px] p-10 text-center">
        <p className="showroom-kicker mb-2">Bookings</p>
        <h1 className="showroom-h3 text-[#14171A] mb-2">Please Sign In</h1>
        <p className="text-sm text-[#64748B] mb-7">
          Sign in to view and manage your bookings.
        </p>
        <Link
          href="/auth/login?callbackUrl=/dashboard/user"
          className="w-full sm:w-auto min-h-[48px] px-7 bg-[#0F3D2E] hover:bg-[#0B2E22] text-white rounded-full font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
        >
          Sign In to Continue
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
