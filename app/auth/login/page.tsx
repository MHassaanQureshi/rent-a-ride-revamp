"use client";

import React, { Suspense, useEffect, useState } from "react";
import { signIn, signOut, useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, CheckCircle, Eye, EyeOff } from "lucide-react";
import { safeRedirectPath } from "@/lib/safeRedirect";

function LoginFormInner() {
  const { data: session } = useSession();
  const router = useRouter();
  const prefersReduced = useReducedMotion();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/listing";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!session) return;
    const safeTarget = safeRedirectPath(callbackUrl);
    if (safeTarget !== "/auth/login") {
      router.replace(safeTarget);
    }
  }, [session, callbackUrl, router]);

  if (session) {
    return (
      <div className="min-h-screen bg-[#F6F5F2] text-[#14171A] pt-24 pb-16 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-white border border-[#E5E7EB] rounded-[28px] p-8 sm:p-10 text-center shadow-[0_6px_18px_rgba(20,23,26,0.05)]">
          <CheckCircle className="w-12 h-12 text-[#059669] mx-auto mb-4" />
          <h1 className="showroom-h3 text-[#14171A] mb-2">Already Logged In</h1>
          <p className="text-[#64748B] mb-7">Welcome back, {session.user.name}!</p>
          <div className="flex flex-col gap-3">
            <Link
              href="/listing"
              className="min-h-[48px] bg-[#0F3D2E] hover:bg-[#0B2E22] text-white rounded-full font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              Explore Vehicles
              <ArrowRight className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/" })}
              className="min-h-[48px] border border-[#E5E7EB] hover:bg-[#F6F5F2] text-[#14171A] rounded-full font-semibold transition-colors"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const res = await signIn("credentials", {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      });

      if (res?.error) {
        if (res.error === "CredentialsSignin" || res.error.includes("Invalid")) {
          setError("Invalid email or password. Please try again.");
        } else if (res.error === "Configuration") {
          setError("Authentication configuration error. Please contact support.");
        } else if (res.error === "AccessDenied") {
          setError("Access denied. Please verify your credentials.");
        } else {
          setError(res.error || "Authentication failed. Please try again.");
        }
        return;
      }

      if (res?.ok) {
        const safeTarget = safeRedirectPath(callbackUrl);
        router.push(safeTarget);
        router.refresh();
      }
    } catch {
      setError("An error occurred. Please try again later.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F5F2] text-[#14171A] pt-24 md:pt-28 pb-16 px-4 flex flex-col items-center justify-center">
      <div className="text-center max-w-md mx-auto mb-7">
        <p className="font-display text-2xl text-[#0F3D2E] mb-3">Rent A Ride</p>
        <h1 className="showroom-h2 text-[#14171A]">Welcome Back to Your Journey</h1>
        <p className="text-sm sm:text-base text-[#64748B] mt-2">
          Sign in to access your account and continue exploring our premium fleet of vehicles.
        </p>
      </div>

      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1] }}
        className="w-full max-w-[460px] bg-white border border-[#E5E7EB] rounded-[24px] p-6 sm:p-8 shadow-[0_8px_24px_rgba(20,23,26,0.06)]"
      >
        <div className="mb-6">
          <h2 className="showroom-h3 text-[#14171A]">Sign In</h2>
          <p className="text-sm text-[#64748B] mt-0.5">Enter your credentials to continue</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold text-[#64748B] mb-1.5">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="your@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-[52px] px-4 rounded-[14px] border border-[#E5E7EB] bg-white text-[#14171A] focus:border-[#0F3D2E] focus:ring-2 focus:ring-[#0F3D2E]/15 outline-none"
              required
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-semibold text-[#64748B] mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-[52px] pl-4 pr-12 rounded-[14px] border border-[#E5E7EB] bg-white text-[#14171A] focus:border-[#0F3D2E] focus:ring-2 focus:ring-[#0F3D2E]/15 outline-none"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#14171A] p-2"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="bg-[#FEE2E2] border border-[#DC2626]/25 px-4 py-3 rounded-[14px]"
            >
              <p className="text-sm font-medium text-[#991B1B]">{error}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full min-h-[52px] bg-[#0F3D2E] hover:bg-[#0B2E22] text-white rounded-full font-semibold text-base flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            {isLoading ? "Signing In..." : "Sign In"}
            {!isLoading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-[#E5E7EB] text-center">
          <p className="text-sm text-[#64748B] mb-3">Don&apos;t have an account?</p>
          <Link
            href="/auth/register"
            className="w-full min-h-[48px] border border-[#0F3D2E] text-[#0F3D2E] hover:bg-[#ECFDF5] rounded-full font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            Create Account
          </Link>
        </div>
      </motion.div>
    </div>
  );
}

export default function Login() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F6F5F2]" />}>
      <LoginFormInner />
    </Suspense>
  );
}
