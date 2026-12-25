import React from "react";
import { notFound, redirect } from "next/navigation";
import { getSessionUser, isAdminEmail } from "@/lib/authz";

export default async function PrivateAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const sessionUser = await getSessionUser();
  const session = sessionUser ? { user: sessionUser } : null;
  if (!session?.user) {
    redirect("/auth/login?callbackUrl=/ops-7a9d");
  }
  if (!session.user.email || !isAdminEmail(session.user.email)) {
    notFound();
  }
  return (
    <div className="min-h-screen bg-[#F6F5F2] text-[#14171A] pt-20 md:pt-[72px]">
      {children}
    </div>
  );
}
