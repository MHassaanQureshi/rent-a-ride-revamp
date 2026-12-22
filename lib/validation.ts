import { z } from "zod";

const phoneRegex = /^[0-9+\-()\s]{7,20}$/;

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Full name must be at least 2 characters.").max(100),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters.").max(128),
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
  newPassword: z.string().min(6, "New password must be at least 6 characters.").max(128),
});

const allowedImageString = z
  .string()
  .min(1)
  .refine(
    (val) =>
      val.startsWith("https://") ||
      val.startsWith("http://") ||
      val.startsWith("/") ||
      /^data:image\/(png|jpeg|jpg|webp);base64,/.test(val),
    "Only PNG, JPG, WEBP images or valid image URLs are allowed."
  )
  .refine((val) => val.length <= 7_500_000, "Each image must be 5MB or smaller.");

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
    image: z.array(allowedImageString).min(1, "Please upload at least 1 vehicle image.").max(10),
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
    image: z.array(allowedImageString).min(1).max(10).optional(),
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
});

export const slipUploadSchema = z.object({
  booking_id: z.string().trim().min(1, "Booking ID is required."),
  Vehicle_id: z.string().trim().optional(),
  image: z.array(allowedImageString).min(1, "Please upload at least 1 document image.").max(10),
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
  photos: z.array(allowedImageString).max(6, "Up to 6 damage photos allowed.").optional().default([]),
  repairNote: z.string().trim().max(500).optional().default(""),
});

export const clearBookingSchema = z.object({
  conditionNote: z.string().trim().max(500).optional().default(""),
  finalPaymentConfirmed: z.boolean().optional().default(true),
});

