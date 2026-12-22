"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Car, Check, CheckCircle, Eye, EyeOff, User } from "lucide-react";
import { useToast } from "@/app/components/ToastProvider";

export default function Register() {
  const router = useRouter();
  const prefersReduced = useReducedMotion();
  const { data: session } = useSession();
  const { success } = useToast();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    role: "",
    password: "",
    address: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setFieldErrors((prev) => ({ ...prev, [e.target.name]: "" }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    setIsLoading(true);

    try {
      const res = await fetch("/api/user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json().catch(() => null);

      if (res.ok) {
        success("Account created! Please sign in to continue.");
        if (formData.role === "provider") {
          router.push("/auth/login?callbackUrl=/add-vehicles");
        } else {
          router.push("/auth/login");
        }
      } else {
        if (data?.error?.fields) setFieldErrors(data.error.fields);
        setError(data?.error?.message || data?.message || "Registration failed. Please try again.");
      }
    } catch {
      setError("An error occurred. Please try again later.");
    } finally {
      setIsLoading(false);
    }
  };

  if (session?.user?.role === "provider") {
    return (
      <div className="min-h-screen bg-[#F6F5F2] text-[#14171A] pt-24 pb-16 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-white border border-[#E5E7EB] rounded-[28px] p-8 sm:p-10 text-center">
          <CheckCircle className="w-12 h-12 text-[#059669] mx-auto mb-4" />
          <h1 className="showroom-h3 mb-2">Already Registered</h1>
          <p className="text-[#64748B] mb-7">
            You&apos;re already registered as a provider!
          </p>
          <Link
            href="/dashboard/provider"
            className="min-h-[48px] bg-[#0F3D2E] hover:bg-[#0B2E22] text-white rounded-full font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            Go to Dashboard
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F5F2] text-[#14171A] pt-24 md:pt-28 pb-16 px-4 flex flex-col items-center justify-center">
      <div className="text-center max-w-md mx-auto mb-7">
        <p className="font-display text-2xl text-[#0F3D2E] mb-3">Rent A Ride</p>
        <h1 className="showroom-h2 text-[#14171A]">Join Our Growing Community</h1>
        <p className="text-sm sm:text-base text-[#64748B] mt-2">
          Create your account and start your journey with us. Rent vehicles or become a provider today!
        </p>
      </div>

      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1] }}
        className="w-full max-w-[480px] bg-white border border-[#E5E7EB] rounded-[24px] p-6 sm:p-8 shadow-[0_8px_24px_rgba(20,23,26,0.06)]"
      >
        <div className="mb-6">
          <h2 className="showroom-h3 text-[#14171A]">Create Account</h2>
          <p className="text-sm text-[#64748B] mt-0.5">Fill in your details to get started</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-semibold text-[#64748B] mb-1.5">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              name="name"
              autoComplete="name"
              placeholder="Full Name"
              value={formData.name}
              onChange={handleChange}
              className="w-full h-[52px] px-4 rounded-[14px] border border-[#E5E7EB] bg-white focus:border-[#0F3D2E] focus:ring-2 focus:ring-[#0F3D2E]/15 outline-none"
              required
            />
            {fieldErrors.name && <p className="text-xs text-[#DC2626] mt-1">{fieldErrors.name}</p>}
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-semibold text-[#64748B] mb-1.5">
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="your@email.com"
              value={formData.email}
              onChange={handleChange}
              className="w-full h-[52px] px-4 rounded-[14px] border border-[#E5E7EB] bg-white focus:border-[#0F3D2E] focus:ring-2 focus:ring-[#0F3D2E]/15 outline-none"
              required
            />
            {fieldErrors.email && <p className="text-xs text-[#DC2626] mt-1">{fieldErrors.email}</p>}
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-xs font-semibold text-[#64748B] mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                id="reg-password"
                type={showPassword ? "text" : "password"}
                name="password"
                autoComplete="new-password"
                placeholder="Create a strong password"
                value={formData.password}
                onChange={handleChange}
                minLength={6}
                className="w-full h-[52px] pl-4 pr-12 rounded-[14px] border border-[#E5E7EB] bg-white focus:border-[#0F3D2E] focus:ring-2 focus:ring-[#0F3D2E]/15 outline-none"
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
            {fieldErrors.password && (
              <p className="text-xs text-[#DC2626] mt-1">{fieldErrors.password}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-phone" className="block text-xs font-semibold text-[#64748B] mb-1.5">
                Phone Number
              </label>
              <input
                id="reg-phone"
                type="tel"
                name="phone"
                placeholder="+92 300 0000000"
                value={formData.phone}
                onChange={handleChange}
                className="w-full h-[52px] px-4 rounded-[14px] border border-[#E5E7EB] bg-white focus:border-[#0F3D2E] focus:ring-2 focus:ring-[#0F3D2E]/15 outline-none"
                required
              />
              {fieldErrors.phone && (
                <p className="text-xs text-[#DC2626] mt-1">{fieldErrors.phone}</p>
              )}
            </div>

            <div>
              <label htmlFor="reg-address" className="block text-xs font-semibold text-[#64748B] mb-1.5">
                Address
              </label>
              <input
                id="reg-address"
                type="text"
                name="address"
                placeholder="Street, Area, City"
                value={formData.address}
                onChange={handleChange}
                className="w-full h-[52px] px-4 rounded-[14px] border border-[#E5E7EB] bg-white focus:border-[#0F3D2E] focus:ring-2 focus:ring-[#0F3D2E]/15 outline-none"
                required
              />
              {fieldErrors.address && (
                <p className="text-xs text-[#DC2626] mt-1">{fieldErrors.address}</p>
              )}
            </div>
          </div>

          {/* Register As */}
          <div>
            <p className="text-xs font-semibold text-[#64748B] mb-2">Register As</p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFormData({ ...formData, role: "user" })}
                aria-pressed={formData.role === "user"}
                className={`relative p-4 rounded-[18px] border-2 text-left transition-colors ${
                  formData.role === "user"
                    ? "border-[#0F3D2E] bg-[#ECFDF5] text-[#0F3D2E]"
                    : "border-[#E5E7EB] bg-white text-[#14171A] hover:border-[#0F3D2E]/50"
                }`}
              >
                {formData.role === "user" && (
                  <Check className="w-4 h-4 text-[#0F3D2E] absolute top-3 right-3" />
                )}
                <User className="w-5 h-5 mb-2" />
                <div className="font-bold text-sm">User</div>
                <div className="text-xs text-[#64748B] mt-0.5">Rent vehicles</div>
              </button>

              <button
                type="button"
                onClick={() => setFormData({ ...formData, role: "provider" })}
                aria-pressed={formData.role === "provider"}
                className={`relative p-4 rounded-[18px] border-2 text-left transition-colors ${
                  formData.role === "provider"
                    ? "border-[#0F3D2E] bg-[#ECFDF5] text-[#0F3D2E]"
                    : "border-[#E5E7EB] bg-white text-[#14171A] hover:border-[#0F3D2E]/50"
                }`}
              >
                {formData.role === "provider" && (
                  <Check className="w-4 h-4 text-[#0F3D2E] absolute top-3 right-3" />
                )}
                <Car className="w-5 h-5 mb-2" />
                <div className="font-bold text-sm">Provider</div>
                <div className="text-xs text-[#64748B] mt-0.5">List vehicles</div>
              </button>
            </div>
            {fieldErrors.role && <p className="text-xs text-[#DC2626] mt-1">{fieldErrors.role}</p>}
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
            disabled={isLoading || !formData.role}
            className="w-full min-h-[52px] bg-[#0F3D2E] hover:bg-[#0B2E22] text-white rounded-full font-semibold text-base flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            {isLoading ? "Creating Account..." : "Create Account"}
            {!isLoading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-[#E5E7EB] text-center">
          <p className="text-sm text-[#64748B] mb-3">Already have an account?</p>
          <Link
            href="/auth/login"
            className="w-full min-h-[48px] border border-[#0F3D2E] text-[#0F3D2E] hover:bg-[#ECFDF5] rounded-full font-semibold text-sm flex items-center justify-center transition-colors"
          >
            Sign In
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
