"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { CheckCircle2, ShieldAlert, Trash2 } from "lucide-react";
import ConfirmModal from "@/app/components/ConfirmModal";
import { useToast } from "@/app/components/ToastProvider";
import BottomSheet from "@/app/components/motion/BottomSheet";
import VerifiedBadge from "@/app/components/VerifiedBadge";

interface ProfileData {
  name: string;
  email: string;
  phone: string;
  address: string;
  role: string;
  documentsUploaded?: boolean;
  documentsCount?: number;
  verificationStatus?: "unverified" | "pending_review" | "verified" | "rejected";
  verificationNote?: string;
  providerApprovalStatus?: "unapproved" | "pending" | "approved" | "rejected";
  providerApprovalNote?: string;
}

export default function ProfilePage() {
  const { data: session, status, update } = useSession();
  const router = useRouter();
  const { success: toastSuccess, error: toastError } = useToast();

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<ProfileData>({
    name: "",
    email: "",
    phone: "",
    address: "",
    role: "",
    documentsUploaded: false,
    documentsCount: 0,
    verificationStatus: "unverified",
    verificationNote: "",
    providerApprovalStatus: "unapproved",
    providerApprovalNote: "",
  });

  const [savingDetails, setSavingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [verificationOpen, setVerificationOpen] = useState(false);
  const [verificationLoading, setVerificationLoading] = useState(false);
  const [verificationFiles, setVerificationFiles] = useState<Record<string, File | null>>({
    cnicFront: null,
    cnicBack: null,
    licenseFront: null,
    licenseBack: null,
  });
  const [verificationExpiry, setVerificationExpiry] = useState<Record<string, string>>({
    cnicFront: "",
    cnicBack: "",
    licenseFront: "",
    licenseBack: "",
  });

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login?callbackUrl=/profile");
    }
  }, [status, router]);

  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/user/my");
        const data = await res.json().catch(() => null);
        if (res.ok && data) {
          setProfile({
            name: data.name || "",
            email: data.email || "",
            phone: data.phone || "",
            address: data.address || "",
            role: data.role || "user",
            documentsUploaded: Boolean(data.documentsUploaded),
            documentsCount: Number(data.documentsCount || 0),
            verificationStatus: data.verificationStatus || "unverified",
            verificationNote: data.verificationNote || "",
            providerApprovalStatus: data.providerApprovalStatus || (data.role === "provider" ? "approved" : "unapproved"),
            providerApprovalNote: data.providerApprovalNote || "",
          });
        } else if (res.status === 401) {
          router.push("/auth/login?callbackUrl=/profile");
        }
      } catch {
        toastError("Unable to load profile details.");
      } finally {
        setLoading(false);
      }
    };

    if (status === "authenticated") {
      loadProfile();
    }
  }, [status, router, toastError]);

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setDetailsError("");
    setSavingDetails(true);
    try {
      const res = await fetch("/api/user/my", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: profile.name,
          phone: profile.phone,
          address: profile.address,
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        await update({ name: profile.name });
        toastSuccess("Profile details saved.");
      } else {
        setDetailsError(data?.error?.message || "Failed to update profile.");
      }
    } catch {
      setDetailsError("Network error while saving details.");
    } finally {
      setSavingDetails(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");
    if (newPassword.length < 6) {
      setPasswordError("New password must be at least 6 characters.");
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetch("/api/user/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        setCurrentPassword("");
        setNewPassword("");
        toastSuccess("Password changed successfully.");
      } else {
        setPasswordError(data?.error?.message || "Failed to change password.");
      }
    } catch {
      setPasswordError("Network error while updating password.");
    } finally {
      setSavingPassword(false);
    }
  };

  const toBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Could not read document."));
      reader.readAsDataURL(file);
    });

  const submitVerification = async () => {
    if (!verificationFiles.cnicFront || !verificationFiles.cnicBack) {
      toastError("CNIC front and back are required.");
      return;
    }
    if (profile.role === "user" && (!verificationFiles.licenseFront || !verificationFiles.licenseBack)) {
      toastError("Driving license front and back are required.");
      return;
    }
    const requiredKeys =
      profile.role === "user"
        ? ["cnicFront", "cnicBack", "licenseFront", "licenseBack"]
        : ["cnicFront", "cnicBack"];
    const today = new Date();
    const todayValue = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    for (const key of requiredKeys) {
      if (!verificationExpiry[key]) {
        toastError(`Expiry date is required for ${key.replace(/([A-Z])/g, " $1").trim()}.`);
        return;
      }
      if (verificationExpiry[key] <= todayValue) {
        toastError("Document expiry must be later than today.");
        return;
      }
    }
    setVerificationLoading(true);
    try {
      const payload: Record<string, { url: string; expiryDate: string }> = {
        cnicFront: {
          url: await toBase64(verificationFiles.cnicFront),
          expiryDate: verificationExpiry.cnicFront,
        },
        cnicBack: {
          url: await toBase64(verificationFiles.cnicBack),
          expiryDate: verificationExpiry.cnicBack,
        },
      };
      if (verificationFiles.licenseFront) {
        payload.licenseFront = {
          url: await toBase64(verificationFiles.licenseFront),
          expiryDate: verificationExpiry.licenseFront,
        };
      }
      if (verificationFiles.licenseBack) {
        payload.licenseBack = {
          url: await toBase64(verificationFiles.licenseBack),
          expiryDate: verificationExpiry.licenseBack,
        };
      }
      const res = await fetch("/api/verification/me", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toastError(data?.error?.message || "Verification upload failed.");
        return;
      }
      setProfile((current) => ({
        ...current,
        verificationStatus: data.verificationStatus || "pending_review",
        verificationNote: "",
      }));
      setVerificationOpen(false);
      toastSuccess("Verification papers submitted for review.");
    } catch {
      toastError("Could not upload verification papers.");
    } finally {
      setVerificationLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      const res = await fetch("/api/user", { method: "DELETE" });
      if (res.ok) {
        toastSuccess("Account deleted.");
        signOut({ callbackUrl: "/" });
      } else {
        toastError("Unable to delete your account.");
      }
    } catch {
      toastError("Failed to delete account.");
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-[#F4F1EA] text-[#111418] pb-20">
      <section className="bg-[#0D0F12] text-[#F4F1EA] pt-28 pb-12 border-b border-[#2C323A]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="poster-kicker text-[#F5C518] mb-2">
            {session?.user?.name ? `Logged in as ${session.user.name}` : "Account"}
          </p>
          <h1 className="poster-h1 text-[#F4F1EA]">Profile</h1>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-6">
        {loading ? (
          <div className="h-64 bg-white border border-[#D8D2C4] rounded-[6px] animate-pulse" />
        ) : (
          <>
            {/* 01 Your Details */}
            <section className="bg-white border border-[#D8D2C4] rounded-[6px] p-6 sm:p-8">
              <p className="poster-kicker text-[#5B616B] mb-1">01 / Your details</p>
              <h2 className="poster-h3 text-[#111418] mb-6">Account Information</h2>

              <form onSubmit={handleSaveDetails} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="pf-name" className="block poster-kicker text-[#5B616B] mb-1.5">
                      Full Name
                    </label>
                    <input
                      id="pf-name"
                      type="text"
                      value={profile.name}
                      onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                      className="w-full min-h-[46px] px-3.5 rounded-[4px] border border-[#D8D2C4] bg-[#F4F1EA]/40"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="pf-email" className="block poster-kicker text-[#5B616B] mb-1.5">
                      Email Address
                    </label>
                    <input
                      id="pf-email"
                      type="email"
                      value={profile.email}
                      readOnly
                      className="w-full min-h-[46px] px-3.5 rounded-[4px] border border-[#D8D2C4] bg-[#E9E4D8] text-[#5B616B] cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label htmlFor="pf-phone" className="block poster-kicker text-[#5B616B] mb-1.5">
                      Phone Number
                    </label>
                    <input
                      id="pf-phone"
                      type="tel"
                      value={profile.phone}
                      onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                      className="w-full min-h-[46px] px-3.5 rounded-[4px] border border-[#D8D2C4] bg-[#F4F1EA]/40"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="pf-address" className="block poster-kicker text-[#5B616B] mb-1.5">
                      Address
                    </label>
                    <input
                      id="pf-address"
                      type="text"
                      value={profile.address}
                      onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                      className="w-full min-h-[46px] px-3.5 rounded-[4px] border border-[#D8D2C4] bg-[#F4F1EA]/40"
                      required
                    />
                  </div>
                </div>

                {detailsError && (
                  <p role="alert" className="text-sm text-[#C2412D]">
                    {detailsError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={savingDetails}
                  className="min-h-[46px] px-7 bg-[#F5C518] hover:bg-[#FFD84A] text-[#0D0F12] rounded-[6px] font-bold text-sm transition-colors disabled:opacity-50"
                >
                  {savingDetails ? "Saving..." : "Save Changes"}
                </button>
              </form>
            </section>

            {/* 02 Security */}
            <section className="bg-white border border-[#D8D2C4] rounded-[6px] p-6 sm:p-8">
              <p className="poster-kicker text-[#5B616B] mb-1">02 / Security</p>
              <h2 className="poster-h3 text-[#111418] mb-6">Change Password</h2>

              <form onSubmit={handleChangePassword} className="space-y-5 max-w-md">
                <div>
                  <label htmlFor="pf-curr-pw" className="block poster-kicker text-[#5B616B] mb-1.5">
                    Current Password
                  </label>
                  <input
                    id="pf-curr-pw"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full min-h-[46px] px-3.5 rounded-[4px] border border-[#D8D2C4] bg-[#F4F1EA]/40"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="pf-new-pw" className="block poster-kicker text-[#5B616B] mb-1.5">
                    New Password
                  </label>
                  <input
                    id="pf-new-pw"
                    type="password"
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full min-h-[46px] px-3.5 rounded-[4px] border border-[#D8D2C4] bg-[#F4F1EA]/40"
                    required
                  />
                </div>
                {passwordError && (
                  <p role="alert" className="text-sm text-[#C2412D]">
                    {passwordError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="min-h-[46px] px-7 bg-[#0D0F12] hover:bg-[#2A2F36] text-[#F4F1EA] rounded-[6px] font-bold text-sm transition-colors disabled:opacity-50"
                >
                  {savingPassword ? "Updating..." : "Update Password"}
                </button>
              </form>
            </section>

            {/* 03 Verification */}
            <section className="bg-white border border-[#E5E7EB] rounded-[24px] p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="showroom-kicker mb-1">03 / Verification</p>
                  <h2 className="showroom-h3 text-[#14171A] mb-2">Identity Papers</h2>
                </div>
                <VerifiedBadge status={profile.verificationStatus} />
              </div>
              {profile.verificationStatus === "pending_review" && (
                <p className="text-sm text-[#D97706]">Under review — we are checking your papers.</p>
              )}
              {profile.verificationStatus === "rejected" && (
                <p className="text-sm text-[#C2410C]">
                  Rejected: {profile.verificationNote || "Please upload clearer documents."}
                </p>
              )}
              {profile.verificationStatus === "unverified" && (
                <p className="text-sm text-[#64748B]">Not verified. Upload your CNIC and {profile.role === "user" ? "driving license" : "provider identity papers"}.</p>
              )}
              <button
                type="button"
                onClick={() => setVerificationOpen(true)}
                className="mt-5 min-h-[46px] px-6 rounded-full bg-[#0F3D2E] text-white text-sm font-bold"
              >
                {profile.verificationStatus === "rejected" || profile.verificationStatus === "unverified"
                  ? "Start Verification"
                  : "View or Update Papers"}
              </button>
            </section>

            {profile.role === "provider" && (
              <section className="bg-white border border-[#E5E7EB] rounded-[24px] p-6 sm:p-8">
                <p className="showroom-kicker mb-1">Provider approval</p>
                <h2 className="showroom-h3 text-[#14171A] mb-2">Listing access</h2>
                {profile.providerApprovalStatus === "approved" ? (
                  <p className="text-sm font-bold text-[#059669]">Approved — you can add and manage vehicles.</p>
                ) : profile.providerApprovalStatus === "rejected" ? (
                  <p className="text-sm text-[#DC2626]">
                    Rejected: {profile.providerApprovalNote || "Please update your application."}
                  </p>
                ) : (
                  <p className="text-sm text-[#D97706]">
                    Waiting for Super Admin approval. Complete your identity documents while you wait.
                  </p>
                )}
              </section>
            )}

            {/* 04 Danger Zone */}
            <section className="bg-white border border-[#C2412D]/40 rounded-[6px] p-6 sm:p-8">
              <p className="poster-kicker text-[#C2412D] mb-1">04 / Danger zone</p>
              <h2 className="poster-h3 text-[#111418] mb-2">Delete Account</h2>
              <p className="text-sm text-[#5B616B] mb-5">
                Permanently remove your account{profile.role === "provider" ? ", listed vehicles, and related bookings" : ""}.
              </p>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="min-h-[44px] px-6 bg-[#C2412D] hover:bg-[#A63523] text-[#F4F1EA] rounded-[6px] font-bold text-sm inline-flex items-center gap-2 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                Delete Account
              </button>
            </section>
          </>
        )}
      </div>

      <BottomSheet
        open={verificationOpen}
        onClose={() => setVerificationOpen(false)}
        title="Identity Verification"
        kicker="Trust & Safety"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            ["cnicFront", "CNIC front"],
            ["cnicBack", "CNIC back"],
            ...(profile.role === "user"
              ? [["licenseFront", "Driving license front"], ["licenseBack", "Driving license back"]] as Array<[string, string]>
              : []),
          ].map(([key, label]) => (
            <div
              key={key}
              className="rounded-[16px] border border-[#E5E7EB] bg-[#F6F5F2] p-3"
            >
              <label className="min-h-[100px] rounded-[14px] border border-dashed border-[#CBD5E1] bg-white p-3 text-sm font-bold text-[#14171A] flex flex-col items-center justify-center gap-2 cursor-pointer">
                <ShieldAlert className="h-5 w-5 text-[#0F3D2E]" />
                {verificationFiles[key]?.name || label}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  onChange={(event) =>
                    setVerificationFiles((current) => ({
                      ...current,
                      [key]: event.target.files?.[0] || null,
                    }))
                  }
                />
              </label>
              <label className="mt-3 block text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                Expiry date
                <input
                  type="date"
                  min={(() => {
                    const tomorrow = new Date();
                    tomorrow.setDate(tomorrow.getDate() + 1);
                    return `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, "0")}-${String(tomorrow.getDate()).padStart(2, "0")}`;
                  })()}
                  value={verificationExpiry[key]}
                  onChange={(event) =>
                    setVerificationExpiry((current) => ({
                      ...current,
                      [key]: event.target.value,
                    }))
                  }
                  className="mt-1 h-[48px] w-full rounded-[12px] border border-[#E5E7EB] bg-white px-3 text-sm normal-case"
                  required
                />
              </label>
            </div>
          ))}
        </div>
        <button
          type="button"
          disabled={verificationLoading}
          onClick={submitVerification}
          className="mt-5 min-h-[52px] w-full rounded-full bg-[#0F3D2E] text-white text-sm font-bold disabled:opacity-50"
        >
          {verificationLoading ? "Submitting..." : "Submit for Review"}
        </button>
      </BottomSheet>

      <ConfirmModal
        open={confirmDelete}
        title="Delete your account?"
        description="This action cannot be undone. All your account data will be permanently deleted."
        confirmLabel="Delete Account"
        danger
        loading={deleting}
        onConfirm={handleDeleteAccount}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
