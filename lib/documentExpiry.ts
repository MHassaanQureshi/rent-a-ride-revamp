export type DocumentLike =
  | string
  | {
      url?: string;
      expiryDate?: string | Date;
      status?: "valid" | "pending_review" | "expired" | "rejected";
    };

export function startOfToday(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function isFutureDateOnly(value: string | Date | undefined | null) {
  if (!value) return false;
  let date: Date;
  if (value instanceof Date) {
    date = value;
  } else {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
    date = match
      ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
      : new Date(value);
  }
  if (Number.isNaN(date.getTime())) return false;
  return startOfToday(date).getTime() > startOfToday().getTime();
}

export function validateFutureExpiry(value: unknown) {
  return typeof value === "string" && isFutureDateOnly(value);
}

export function getDocumentRecord(document: DocumentLike | undefined | null) {
  if (!document) return null;
  if (typeof document === "string") {
    return document ? { url: document, expiryDate: null, status: "valid" as const } : null;
  }
  return {
    url: document.url || "",
    expiryDate: document.expiryDate ? new Date(document.expiryDate) : null,
    status: document.status || "pending_review",
  };
}

export function isDocumentExpired(document: DocumentLike | undefined | null, now = new Date()) {
  const record = getDocumentRecord(document);
  if (!record?.expiryDate) return false;
  return record.expiryDate.getTime() < startOfToday(now).getTime();
}

export function getProviderExpiredDocuments(provider: any) {
  const docs = provider?.verificationDocs || {};
  const labels: Record<string, string> = {
    cnicFront: "CNIC Front",
    cnicBack: "CNIC Back",
    licenseFront: "Driving License Front",
    licenseBack: "Driving License Back",
  };
  return Object.keys(labels)
    .filter((key) => isDocumentExpired(docs[key]))
    .map((key) => labels[key]);
}

export function getVehicleExpiredDocuments(vehicle: any) {
  const docs = Array.isArray(vehicle?.registrationDocs) ? vehicle.registrationDocs : [];
  return docs
    .map((document: DocumentLike, index: number) => ({
      label: `Registration document ${index + 1}`,
      expired: isDocumentExpired(document),
    }))
    .filter((item: { label: string; expired: boolean }) => item.expired)
    .map((item: { label: string; expired: boolean }) => item.label);
}

export function getVehicleVisibilityStatus(vehicle: any, provider?: any) {
  if (vehicle?.isSuspended) return "Suspended";
  if (getProviderExpiredDocuments(provider).length) return "Expired";
  if (getVehicleExpiredDocuments(vehicle).length) return "Expired";
  if (vehicle?.docVerificationStatus && vehicle.docVerificationStatus !== "verified") {
    return vehicle.docVerificationStatus === "pending_review" ? "Under review" : "Unverified";
  }
  return "Active";
}
