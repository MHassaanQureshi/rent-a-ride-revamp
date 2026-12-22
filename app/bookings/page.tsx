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
    <div className="min-h-[80vh] bg-[#0D0F12] text-[#F4F1EA] pt-28 pb-20 px-4 flex items-center justify-center">
      <div className="max-w-md w-full bg-[#161A1F] border border-[#2C323A] rounded-[6px] p-10 text-center">
        <p className="poster-kicker text-[#F5C518] mb-2">Bookings</p>
        <h1 className="poster-h3 text-[#F4F1EA] mb-3">Please Sign In</h1>
        <p className="text-sm text-[#A7ADB6] mb-7">
          Sign in to view and manage your bookings.
        </p>
        <Link
          href="/auth/login?callbackUrl=/dashboard/user"
          className="min-h-[46px] px-6 bg-[#F5C518] hover:bg-[#FFD84A] text-[#0D0F12] rounded-[6px] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
        >
          Sign In to Continue
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
