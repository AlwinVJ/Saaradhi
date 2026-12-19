import { Heart } from "lucide-react";
import type { AuthRole } from "./authTypes";

/** Single place that maps each role to its pages; guards and navigation read from here. */
export const ROLE_LABEL = { customer: "Customer", operator: "Bus operator" } as const;
export const ROLE_HOME = {
  customer: "/customer/profile",
  operator: "/operator/dashboard",
} as const;
export const ROLE_LOGIN = { customer: "/login/customer", operator: "/login/operator" } as const;
export const ROLE_REGISTER = {
  customer: "/register/customer",
  operator: "/register/operator",
} as const;
export const ROLE_MESSAGES = { customer: "/messages", operator: "/operator/messages" } as const;
export const ROLES: readonly AuthRole[] = ["customer", "operator"];

export const PUBLIC_NAV = [
  { to: "/find-my-trip", label: "Find My Trip" },
  { to: "/buses", label: "Find a bus" },
  { to: "/operators", label: "Our operators" },
] as const;
export const ROLE_NAV = {
  customer: [...PUBLIC_NAV, { to: "/customer/saved-buses", label: "Saved buses", icon: Heart }],
  operator: [
    { to: "/operator/dashboard", label: "Dashboard" },
    { to: "/operator/buses", label: "My fleet" },
    { to: "/operator/trips", label: "Manage Trips" },
    { to: "/operator/inquiries", label: "Inquiries" },
    { to: "/operator/availability", label: "Availability" },
  ],
} as const;
export const ACCOUNT_NAV = {
  customer: [
    { to: "/customer/profile", label: "My profile" },
    { to: "/my-trips", label: "My Trips" },
    { to: "/customer/inquiries", label: "Inquiries & bookings" },
    { to: "/customer/saved-buses", label: "Saved buses" },
    { to: "/messages", label: "Messages" },
  ],
  operator: [
    { to: "/operator/dashboard", label: "Operator dashboard" },
    { to: "/operator/messages", label: "Messages" },
  ],
} as const;
