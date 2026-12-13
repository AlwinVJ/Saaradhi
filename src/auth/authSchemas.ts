import { z } from "zod";
import { KERALA_DISTRICTS } from "@/services/mock/locations";

const email = z
  .string()
  .trim()
  .min(1, "Enter your email address.")
  .max(255, "Email must be under 255 characters.")
  .email("Enter a valid email address.");
const phone = z
  .string()
  .trim()
  .min(1, "Enter your phone number.")
  .regex(/^\+?[0-9][0-9 ]{8,16}[0-9]$/, "Enter a valid phone number (10–15 digits).");
const password = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use at most 72 characters.");
const text = (empty: string) =>
  z.string().trim().min(2, empty).max(100, "Keep this under 100 characters.");
const matching = { path: ["confirm_password"], message: "Passwords do not match." };

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
});
export const customerRegisterSchema = z
  .object({
    full_name: text("Enter your full name."),
    email,
    phone,
    password,
    confirm_password: z.string().min(1, "Confirm your password."),
  })
  .refine((d) => d.password === d.confirm_password, matching);
export const operatorRegisterSchema = z
  .object({
    business_name: text("Enter your business or operator name."),
    contact_name: text("Enter the contact person's name."),
    email,
    phone,
    district: z.string().refine((d) => KERALA_DISTRICTS.includes(d), "Select a Kerala district."),
    password,
    confirm_password: z.string().min(1, "Confirm your password."),
  })
  .refine((d) => d.password === d.confirm_password, matching);

export const customerProfileSchema = z.object({
  full_name: customerRegisterSchema.shape.full_name,
  email: customerRegisterSchema.shape.email,
  phone: customerRegisterSchema.shape.phone,
});
