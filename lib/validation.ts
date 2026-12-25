import { z } from "zod";
import { CURRENCIES, type CurrencyCode } from "@/lib/currency";
import { MAX_IMAGE_CHARS, isAllowedVehicleImage, isUploadedImage, totalChars } from "@/lib/imageValidation";

// Four photo sets (pickup, two return, damage) must fit in one 16 MB booking record.
const MAX_PROOF_CHARS = 3_500_000;

const phoneRegex = /^[0-9+\-()\s]{7,20}$/;

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Full name must be at least 2 characters.").max(100),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters.").max(128),
  phone: z
    .string()
    .trim()
    .regex(phoneRegex, "Please enter a valid phone number (7-20 digits)."),
  address: z.string().trim().min(4, "Please enter your address.").max(250),
  role: z.enum(["user", "provider"], {
    message: "Please choose User or Provider.",
  }),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2, "Full name must be at least 2 characters.").max(100),
  phone: z
    .string()
    .trim()
    .regex(phoneRegex, "Please enter a valid phone number (7-20 digits)."),
  address: z.string().trim().min(4, "Please enter your address.").max(250),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required."),
  newPassword: z.string().min(8, "New password must be at least 8 characters.").max(128),
});

const BAD_IMAGE = "Only PNG, JPG or WEBP images are allowed.";
const TOO_BIG = "This photo is too large. Please use a smaller one.";

/** A photo uploaded with the request. Links are refused: whoever hosts them could swap the picture later. */
const uploadedImage = z.string().max(MAX_IMAGE_CHARS, TOO_BIG).refine(isUploadedImage, BAD_IMAGE);
const vehicleImage = z.string().max(MAX_IMAGE_CHARS, TOO_BIG).refine(isAllowedVehicleImage, BAD_IMAGE);

const currencyField = z.enum(CURRENCIES.map((c) => c.code) as [CurrencyCode, ...CurrencyCode[]]).optional();

export const futureExpiryDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return false;
    const expiry = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    return expiry.getTime() > todayStart.getTime();
  }, "Expiry date must be later than today.");

export const documentUploadSchema = z.object({
  url: uploadedImage,
  expiryDate: futureExpiryDateSchema,
});

export const vehicleCreateSchema = z
  .object({
    name: z.string().trim().min(2, "Vehicle name is required.").max(120),
    model: z.string().trim().min(1, "Model is required.").max(60),
    fuel_type: z.string().trim().min(2, "Fuel type is required.").max(40),
    color: z.string().trim().min(2, "Color is required.").max(40),
    description: z.string().trim().min(5, "Please add a short description.").max(2000),
    price: z.coerce.number().positive("Daily rental price must be greater than 0.").max(1_000_000),
    Vehicletype: z.enum(["car", "bike", "pickup"], {
      message: "Please select Car, Bike, or Pickup.",
    }),
    fromavailabilityDate: z.string().trim().min(1, "Available From date is required."),
    toavailabilityDate: z.string().trim().min(1, "Available Till date is required."),
    availability: z.enum(["Yes", "No"]).optional().default("Yes"),
    address: z.string().trim().max(250).optional(),
    city: z.string().trim().max(100).optional(),
    image: z
      .array(vehicleImage)
      .min(1, "Please upload at least 1 vehicle image.")
      .max(10)
      .refine((images) => totalChars(images) <= 9_000_000, "These photos are too large together."),
    inputCurrency: currencyField,
    driverMode: z.enum(["self_drive", "with_driver", "both"]).optional().default("self_drive"),
    driverFeePerDay: z.coerce.number().min(0).max(1_000_000).optional().default(0),
    bookingMode: z.enum(["instant_book", "request_to_approve"]).optional().default("request_to_approve"),
    cancellationPolicy: z.enum(["flexible", "moderate", "strict"]).optional().default("moderate"),
    securityDeposit: z.coerce.number().min(0).max(10_000_000).optional(),
  })
  .refine(
    (data) => {
      const from = new Date(data.fromavailabilityDate);
      const to = new Date(data.toavailabilityDate);
      return !Number.isNaN(from.getTime()) && !Number.isNaN(to.getTime()) && to >= from;
    },
    {
      message: "Available Till date must be on or after Available From date.",
      path: ["toavailabilityDate"],
    }
  );

export const vehicleUpdateSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    model: z.string().trim().min(1).max(60).optional(),
    fuel_type: z.string().trim().min(2).max(40).optional(),
    color: z.string().trim().min(2).max(40).optional(),
    description: z.string().trim().min(5).max(2000).optional(),
    price: z.coerce.number().positive("Daily rental price must be greater than 0.").max(1_000_000).optional(),
    Vehicletype: z.enum(["car", "bike", "pickup"]).optional(),
    fromavailabilityDate: z.string().trim().min(1).optional(),
    toavailabilityDate: z.string().trim().min(1).optional(),
    availability: z.enum(["Yes", "No"]).optional(),
    address: z.string().trim().max(250).optional(),
    city: z.string().trim().max(100).optional(),
    image: z
      .array(vehicleImage)
      .min(1)
      .max(10)
      .refine((images) => totalChars(images) <= 9_000_000, "These photos are too large together.")
      .optional(),
    inputCurrency: currencyField,
    driverMode: z.enum(["self_drive", "with_driver", "both"]).optional(),
    driverFeePerDay: z.coerce.number().min(0).max(1_000_000).optional(),
    bookingMode: z.enum(["instant_book", "request_to_approve"]).optional(),
    cancellationPolicy: z.enum(["flexible", "moderate", "strict"]).optional(),
    securityDeposit: z.coerce.number().min(0).max(10_000_000).optional(),
  })
  .refine(
    (data) => {
      if (data.fromavailabilityDate && data.toavailabilityDate) {
        const from = new Date(data.fromavailabilityDate);
        const to = new Date(data.toavailabilityDate);
        return !Number.isNaN(from.getTime()) && !Number.isNaN(to.getTime()) && to >= from;
      }
      return true;
    },
    {
      message: "Available Till date must be on or after Available From date.",
      path: ["toavailabilityDate"],
    }
  );

export const bookingCreateSchema = z.object({
  Vehicle_id: z.string().trim().min(1, "Vehicle ID is required."),
  name: z.string().trim().min(2, "Full name is required.").max(100),
  email: z.string().trim().toLowerCase().email("Valid email is required.").optional(),
  phone: z
    .string()
    .trim()
    .regex(phoneRegex, "Please enter a valid phone number (7-20 digits)."),
  address: z.string().trim().min(4, "Address is required.").max(250),
  startDate: z.string().trim().min(1, "Start date is required."),
  endDate: z.string().trim().min(1, "End date is required."),
  paymentmethod: z.enum(["banktransfer", "online"], {
    message: "Please select a payment method.",
  }),
  driveMode: z.enum(["self_drive", "with_driver"]).optional().default("self_drive"),
});

export const slipUploadSchema = z.object({
  booking_id: z.string().trim().min(1, "Booking ID is required."),
  Vehicle_id: z.string().trim().optional(),
  image: z.array(uploadedImage).min(1, "Please upload at least 1 document image.").max(10),
});

export const completeBookingSchema = z.object({
  conditionNote: z.string().trim().max(500).optional().default(""),
  finalPaymentConfirmed: z.boolean().optional().default(false),
});

export const flagIssueSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, "Please provide a short reason for flagging this booking.")
    .max(500, "Reason must be 500 characters or less."),
});

export const resolveIssueSchema = z.object({
  resolutionNote: z.string().trim().max(500).optional().default(""),
  finalPaymentConfirmed: z.boolean().optional().default(true),
});

export const lateNoteSchema = z.object({
  note: z.string().trim().max(500).optional(),
  escalated: z.boolean().optional(),
});

export const balanceUpdateSchema = z.object({
  remainingBalanceStatus: z.enum(["due", "paid"]),
});

export const reviewCreateSchema = z.object({
  booking_id: z.string().trim().min(1, "Booking ID is required."),
  rating: z.coerce.number().int().min(1, "Select a rating from 1 to 5.").max(5),
  review: z.string().trim().min(3, "Please write a brief review.").max(1000),
});

export const damageReportSchema = z.object({
  description: z
    .string()
    .trim()
    .min(3, "Please describe what is damaged (at least 3 characters).")
    .max(1000, "Description must be 1000 characters or less."),
  photos: z
    .array(uploadedImage)
    .max(6, "Up to 6 damage photos allowed.")
    .refine((images) => totalChars(images) <= MAX_PROOF_CHARS, "These photos are too large together.")
    .optional()
    .default([]),
  repairNote: z.string().trim().max(500).optional().default(""),
});

export const clearBookingSchema = z.object({
  conditionNote: z.string().trim().max(500).optional().default(""),
  finalPaymentConfirmed: z.boolean().optional().default(true),
});

export const verificationUploadSchema = z.object({
  cnicFront: documentUploadSchema.optional(),
  cnicBack: documentUploadSchema.optional(),
  licenseFront: documentUploadSchema.optional(),
  licenseBack: documentUploadSchema.optional(),
}).refine(
  (data) => Boolean(data.cnicFront && data.cnicBack),
  { message: "CNIC front and back are required.", path: ["cnicFront"] }
);

export const vehicleDocumentsSchema = z.object({
  registrationDocs: z
    .array(documentUploadSchema)
    .min(1, "Upload at least one registration document.")
    .max(6)
    .refine((docs) => totalChars(docs.map((doc) => doc.url)) <= 5_000_000, "These documents are too large together."),
});

const proofPhotosSchema = z
  .object({ front: uploadedImage, back: uploadedImage, left: uploadedImage, right: uploadedImage })
  .refine((photos) => totalChars(Object.values(photos)) <= MAX_PROOF_CHARS, "These photos are too large together.");

export const proofSchema = z.object({
  photos: proofPhotosSchema,
  fuelLevel: z.enum(["empty", "quarter", "half", "three_quarter", "full"]),
  odometerKm: z.coerce.number().int().min(0).max(10_000_000),
  note: z.string().trim().max(500).optional().default(""),
});

export const vehicleSettingsSchema = z.object({
  driverMode: z.enum(["self_drive", "with_driver", "both"]).optional(),
  driverFeePerDay: z.coerce.number().min(0).max(1_000_000).optional(),
  bookingMode: z.enum(["instant_book", "request_to_approve"]).optional(),
  cancellationPolicy: z.enum(["flexible", "moderate", "strict"]).optional(),
  securityDeposit: z.coerce.number().min(0).max(10_000_000).optional(),
});

export const blockedDatesSchema = z.object({
  dates: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).min(1).max(366),
  action: z.enum(["block", "unblock"]),
});

export const bookingMessageSchema = z.object({
  text: z.string().trim().min(1).max(1000),
});

