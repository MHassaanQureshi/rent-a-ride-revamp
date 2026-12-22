"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import {
  ArrowRight,
  Car,
  Check,
  CheckCircle,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  Phone,
  User,
} from "lucide-react";
import { useToast } from "@/app/components/ToastProvider";

export default function Register() {
  const router = useRouter();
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
        if (data?.error?.fields) {
          setFieldErrors(data.error.fields);
        }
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
      <div className="min-h-screen bg-[#0D0F12] text-[#F4F1EA] pt-28 pb-16 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-[#161A1F] border border-[#2C323A] rounded-[6px] p-8 sm:p-10 text-center">
          <CheckCircle className="w-12 h-12 text-[#F5C518] mx-auto mb-4" />
          <h1 className="poster-h3 mb-2">Already Registered</h1>
          <p className="text-[#A7ADB6] mb-7">
            You&apos;re already registered as a provider!
          </p>
          <Link
            href="/dashboard/provider"
            className="min-h-[46px] bg-[#F5C518] hover:bg-[#FFD84A] text-[#0D0F12] rounded-[6px] font-bold flex items-center justify-center gap-2 transition-colors"
          >
            Go to Dashboard
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0D0F12] text-[#F4F1EA] pt-24 pb-16 px-4 sm:px-6 lg:px-10 flex items-center">
      <div className="max-w-[1280px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-0 items-start">
        {/* Left ~40% */}
        <div className="lg:col-span-5 lg:pr-12 lg:pt-8">
          <p className="poster-kicker text-[#F5C518] mb-3">Create Account</p>
          <h1 className="poster-h1 text-[#F4F1EA] leading-[0.95]">
            Join Our Growing{" "}
            <span className="text-[#F5C518]">Community</span>
          </h1>
          <p className="mt-4 text-base text-[#A7ADB6] leading-relaxed max-w-md">
            Create your account and start your journey with us. Rent vehicles or become a provider today!
          </p>

          <div className="mt-8 divide-y divide-[#2C323A] border-t border-b border-[#2C323A]">
            {[
              { num: "01", text: "Quick and easy registration" },
              { num: "02", text: "Access to premium vehicles" },
              { num: "03", text: "Flexible rental options" },
              { num: "04", text: "24/7 customer support" },
            ].map((item) => (
              <div key={item.num} className="py-3.5 flex items-baseline gap-4">
                <span className="poster-kicker text-[#F5C518]">{item.num}</span>
                <span className="text-sm text-[#D4D8DF]">{item.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right ~60% */}
        <div className="lg:col-span-7 lg:pl-12 lg:border-l lg:border-dashed lg:border-[#2C323A]">
          <div className="bg-[#F4F1EA] text-[#111418] border border-[#D8D2C4] rounded-[6px] p-6 sm:p-10 max-w-xl mx-auto">
            <div className="mb-6">
              <h2 className="poster-h2 text-[#111418]">Create Account</h2>
              <p className="text-sm text-[#5B616B] mt-1">
                Fill in your details to get started
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="reg-name" className="block poster-kicker text-[#5B616B] mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#5B616B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="reg-name"
                    type="text"
                    name="name"
                    autoComplete="name"
                    placeholder="John Doe"
                    value={formData.name}
                    onChange={handleChange}
                    aria-invalid={Boolean(fieldErrors.name)}
                    className="w-full min-h-[46px] pl-10 pr-4 rounded-[4px] border border-[#D8D2C4] bg-white text-[#111418] outline-none focus:border-[#0D0F12]"
                    required
                  />
                </div>
                {fieldErrors.name && (
                  <p className="text-xs text-[#C2412D] mt-1">{fieldErrors.name}</p>
                )}
              </div>

              <div>
                <label htmlFor="reg-email" className="block poster-kicker text-[#5B616B] mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#5B616B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="reg-email"
                    type="email"
                    name="email"
                    autoComplete="email"
                    placeholder="your@email.com"
                    value={formData.email}
                    onChange={handleChange}
                    aria-invalid={Boolean(fieldErrors.email)}
                    className="w-full min-h-[46px] pl-10 pr-4 rounded-[4px] border border-[#D8D2C4] bg-white text-[#111418] outline-none focus:border-[#0D0F12]"
                    required
                  />
                </div>
                {fieldErrors.email && (
                  <p className="text-xs text-[#C2412D] mt-1">{fieldErrors.email}</p>
                )}
              </div>

              <div>
                <label htmlFor="reg-password" className="block poster-kicker text-[#5B616B] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#5B616B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="reg-password"
                    type={showPassword ? "text" : "password"}
                    name="password"
                    autoComplete="new-password"
                    placeholder="Create a strong password"
                    value={formData.password}
                    onChange={handleChange}
                    minLength={6}
                    aria-invalid={Boolean(fieldErrors.password)}
                    className="w-full min-h-[46px] pl-10 pr-11 rounded-[4px] border border-[#D8D2C4] bg-white text-[#111418] outline-none focus:border-[#0D0F12]"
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
                {fieldErrors.password && (
                  <p className="text-xs text-[#C2412D] mt-1">{fieldErrors.password}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="reg-phone" className="block poster-kicker text-[#5B616B] mb-1.5">
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#5B616B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="reg-phone"
                      type="tel"
                      name="phone"
                      placeholder="+1 (555) 000-0000"
                      value={formData.phone}
                      onChange={handleChange}
                      aria-invalid={Boolean(fieldErrors.phone)}
                      className="w-full min-h-[46px] pl-10 pr-3 rounded-[4px] border border-[#D8D2C4] bg-white text-[#111418] outline-none focus:border-[#0D0F12]"
                      required
                    />
                  </div>
                  {fieldErrors.phone && (
                    <p className="text-xs text-[#C2412D] mt-1">{fieldErrors.phone}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="reg-address" className="block poster-kicker text-[#5B616B] mb-1.5">
                    Address
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-[#5B616B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="reg-address"
                      type="text"
                      name="address"
                      placeholder="123 Main St, City, State"
                      value={formData.address}
                      onChange={handleChange}
                      aria-invalid={Boolean(fieldErrors.address)}
                      className="w-full min-h-[46px] pl-10 pr-3 rounded-[4px] border border-[#D8D2C4] bg-white text-[#111418] outline-none focus:border-[#0D0F12]"
                      required
                    />
                  </div>
                  {fieldErrors.address && (
                    <p className="text-xs text-[#C2412D] mt-1">{fieldErrors.address}</p>
                  )}
                </div>
              </div>

              {/* Register As tiles */}
              <div>
                <p className="poster-kicker text-[#5B616B] mb-2">Register As</p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, role: "user" })}
                    aria-pressed={formData.role === "user"}
                    className={`relative p-4 rounded-[6px] border-2 text-left transition-colors ${
                      formData.role === "user"
                        ? "border-[#F5C518] bg-[#0D0F12] text-[#F4F1EA]"
                        : "border-[#D8D2C4] bg-white text-[#111418] hover:border-[#111418]"
                    }`}
                  >
                    {formData.role === "user" && (
                      <Check className="w-4 h-4 text-[#F5C518] absolute top-3 right-3" />
                    )}
                    <User className={`w-5 h-5 mb-2 ${formData.role === "user" ? "text-[#F5C518]" : "text-[#5B616B]"}`} />
                    <div className="font-bold text-sm">User</div>
                    <div className={`text-xs mt-0.5 ${formData.role === "user" ? "text-[#A7ADB6]" : "text-[#5B616B]"}`}>
                      Rent vehicles
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, role: "provider" })}
                    aria-pressed={formData.role === "provider"}
                    className={`relative p-4 rounded-[6px] border-2 text-left transition-colors ${
                      formData.role === "provider"
                        ? "border-[#F5C518] bg-[#0D0F12] text-[#F4F1EA]"
                        : "border-[#D8D2C4] bg-white text-[#111418] hover:border-[#111418]"
                    }`}
                  >
                    {formData.role === "provider" && (
                      <Check className="w-4 h-4 text-[#F5C518] absolute top-3 right-3" />
                    )}
                    <Car className={`w-5 h-5 mb-2 ${formData.role === "provider" ? "text-[#F5C518]" : "text-[#5B616B]"}`} />
                    <div className="font-bold text-sm">Provider</div>
                    <div className={`text-xs mt-0.5 ${formData.role === "provider" ? "text-[#A7ADB6]" : "text-[#5B616B]"}`}>
                      List vehicles
                    </div>
                  </button>
                </div>
                {fieldErrors.role && (
                  <p className="text-xs text-[#C2412D] mt-1">{fieldErrors.role}</p>
                )}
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
                disabled={isLoading || !formData.role}
                className="w-full min-h-[50px] bg-[#F5C518] hover:bg-[#FFD84A] text-[#0D0F12] rounded-[6px] font-bold text-base flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                {isLoading ? "Creating Account..." : "Create Account"}
                {!isLoading && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>

            <div className="ticket-divider mt-6 pt-5 text-center">
              <p className="text-sm text-[#5B616B] mb-3">Already have an account?</p>
              <Link
                href="/auth/login"
                className="w-full min-h-[46px] border border-[#111418] hover:bg-[#0D0F12] hover:text-[#F4F1EA] text-[#111418] rounded-[6px] font-bold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                Sign In
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
