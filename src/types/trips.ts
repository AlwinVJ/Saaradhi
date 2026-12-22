import type { Bus } from "@/types";
export const TRIP_CATEGORIES = [
  "Pilgrimage",
  "Hill Stations",
  "Weekend Getaways",
  "Family Trips",
  "Adventure",
  "Sightseeing",
  "Holiday Packages",
  "Other Trips",
] as const;
export type TripCategory = (typeof TRIP_CATEGORIES)[number];
export type TripStatus =
  "draft" | "open" | "filling" | "eligible" | "confirmed" | "full" | "cancelled" | "completed";
export type TripBookingStatus =
  "pending" | "reserved" | "confirmed" | "rejected" | "cancelled" | "completed";
export type BookingType = "individual" | "entire_bus";
export interface TripStop {
  name: string;
}
export interface TripItinerary {
  day: number;
  title: string;
  activities: string[];
}
export interface TripPackage {
  price_per_seat: number;
  entire_bus_price: number | null;
  included: string[];
  excluded: string[];
  food: string;
  accommodation: string;
  additional: string;
}
export interface Trip {
  id: string;
  operator_id: string;
  operator_name: string;
  operator_phone: string;
  title: string;
  category: TripCategory;
  destination: string;
  starting_location: string;
  description: string;
  photos: string[];
  departure_at: string;
  return_at: string;
  duration_days: number;
  stops: TripStop[];
  itinerary: TripItinerary[];
  bus: Bus;
  package: TripPackage;
  booking_deadline: string;
  booking_open: boolean;
  cancellation_policy: string;
  terms: string;
  status: "draft" | "open" | "confirmed" | "cancelled" | "completed";
  cancellation_reason: string;
  featured: boolean;
}
export interface Passenger {
  full_name: string;
  age: number;
}
export interface TripBooking {
  id: string;
  reference: string;
  trip_id: string;
  customer_id: string;
  customer_name: string;
  email: string;
  phone: string;
  type: BookingType;
  seats: number;
  passengers: Passenger[];
  group_name: string;
  notes: string;
  amount: number | null;
  status: TripBookingStatus;
  created_at: string;
}
export interface TripOccupancy {
  capacity: number;
  confirmed_seats: number;
  available_seats: number;
  percent: number;
  required_seats: number;
  seats_needed: number;
  eligible: boolean;
  exclusive: boolean;
}
export interface TripSearch {
  destination?: string;
  starting?: string;
  departure?: string;
  return_date?: string;
  category?: string;
  min_budget?: number;
  max_budget?: number;
  passengers?: number;
  duration?: number;
}
export interface SeatBookingInput {
  trip_id: string;
  passengers: Passenger[];
}
export interface EntireBusInput {
  trip_id: string;
  group_name: string;
  seats: number;
  notes: string;
}
export type TripFormValues = Omit<
  Trip,
  | "id"
  | "operator_id"
  | "operator_name"
  | "operator_phone"
  | "bus"
  | "status"
  | "cancellation_reason"
  | "featured"
> & { bus_id: string };
export interface TripPhotoUpload {
  preview_url: string;
  file?: File;
}
