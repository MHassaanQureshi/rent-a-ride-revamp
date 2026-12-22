"use client";

import React, { Suspense, useState } from "react";
import { signIn, signOut, useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight, CheckCircle, Eye, EyeOff, Lock, Mail } from "lucide-react";

function LoginFormInner() {
  const { data: session } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/listing";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  if (session) {
    return (
      <div className="min-h-screen bg-[#0D0F12] text-[#F4F1EA] pt-28 pb-16 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-[#161A1F] border border-[#2C323A] rounded-[6px] p-8 sm:p-10 text-center">
          <CheckCircle className="w-12 h-12 text-[#F5C518] mx-auto mb-4" />
          <h1 className="poster-h3 text-[#F4F1EA] mb-2">Already Logged In</h1>
          <p className="text-[#A7ADB6] mb-7">Welcome back, {session.user.name}!</p>
          <div className="flex flex-col gap-3">
            <Link
              href="/listing"
              className="min-h-[46px] bg-[#F5C518] hover:bg-[#FFD84A] text-[#0D0F12] rounded-[6px] font-bold flex items-center justify-center gap-2 transition-colors"
            >
              Explore Vehicles
              <ArrowRight className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/" })}
              className="min-h-[46px] border border-[#434A54] hover:border-[#F5C518] text-[#F4F1EA] rounded-[6px] font-semibold transition-colors"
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
        const safeTarget = callbackUrl.startsWith("/") ? callbackUrl : "/listing";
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
    <div className="min-h-screen bg-[#0D0F12] text-[#F4F1EA] pt-24 pb-16 px-4 sm:px-6 lg:px-10 flex items-center">
      <div className="max-w-[1280px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-0 items-center">
        {/* Left ~40% */}
        <div className="lg:col-span-5 lg:pr-12">
          <p className="poster-kicker text-[#F5C518] mb-3">Sign In</p>
          <h1 className="poster-h1 text-[#F4F1EA] leading-[0.95]">
            Welcome Back to Your{" "}
            <span className="text-[#F5C518]">Journey</span>
          </h1>
          <p className="mt-4 text-base text-[#A7ADB6] leading-relaxed max-w-md">
            Sign in to access your account and continue exploring our premium fleet of vehicles.
          </p>

          <div className="mt-8 divide-y divide-[#2C323A] border-t border-b border-[#2C323A]">
            {[
              { num: "01", text: "Access exclusive vehicle deals" },
              { num: "02", text: "Manage your bookings easily" },
              { num: "03", text: "Track your rental history" },
            ].map((item) => (
              <div key={item.num} className="py-3.5 flex items-baseline gap-4">
                <span className="poster-kicker text-[#F5C518]">{item.num}</span>
                <span className="text-sm text-[#D4D8DF]">{item.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right ~60%: Warm Paper Ticket separated by vertical dashed road line */}
        <div className="lg:col-span-7 lg:pl-12 lg:border-l lg:border-dashed lg:border-[#2C323A]">
          <div className="bg-[#F4F1EA] text-[#111418] border border-[#D8D2C4] rounded-[6px] p-6 sm:p-10 max-w-xl mx-auto">
            <div className="mb-7">
              <h2 className="poster-h2 text-[#111418]">Sign In</h2>
              <p className="text-sm text-[#5B616B] mt-1">
                Enter your credentials to continue
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="login-email"
                  className="block poster-kicker text-[#5B616B] mb-2"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#5B616B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    placeholder="your@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full min-h-[46px] pl-10 pr-4 rounded-[4px] border border-[#D8D2C4] bg-white text-[#111418] focus:border-[#0D0F12] outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block poster-kicker text-[#5B616B] mb-2"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#5B616B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full min-h-[46px] pl-10 pr-11 rounded-[4px] border border-[#D8D2C4] bg-white text-[#111418] focus:border-[#0D0F12] outline-none"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5B616B] hover:text-[#111418] p-1"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="border-l-4 border-[#C2412D] bg-[#C2412D]/10 px-4 py-3 rounded-[4px]"
                >
                  <p className="text-sm font-medium text-[#9A3120]">{error}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full min-h-[50px] bg-[#F5C518] hover:bg-[#FFD84A] text-[#0D0F12] rounded-[6px] font-bold text-base flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                {isLoading ? "Signing In..." : "Sign In"}
                {!isLoading && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>

            <div className="ticket-divider mt-7 pt-6 text-center">
              <p className="text-sm text-[#5B616B] mb-3">Don&apos;t have an account?</p>
              <Link
                href="/auth/register"
                className="w-full min-h-[46px] border border-[#111418] hover:bg-[#0D0F12] hover:text-[#F4F1EA] text-[#111418] rounded-[6px] font-bold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                Create Account
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Login() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0D0F12]" />}>
      <LoginFormInner />
    </Suspense>
  );
}
