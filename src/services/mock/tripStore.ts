import type { Trip, TripBooking } from "@/types/trips";
import { seedTrips } from "./trips";
type Store = { trips: Trip[]; bookings: TripBooking[] };
const KEY = "saaradhi_find_my_trip_v1";
export function readTripStore(): Store {
  if (typeof window === "undefined") return seedTrips();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (valid(parsed)) return parsed;
    }
  } catch {
    /* fall back to the demo catalog */
  }
  const seed = seedTrips();
  writeTripStore(seed);
  return seed;
}
function valid(value: unknown): value is Store {
  if (
    !value ||
    typeof value !== "object" ||
    !("trips" in value) ||
    !("bookings" in value) ||
    !Array.isArray(value.trips) ||
    !Array.isArray(value.bookings)
  )
    return false;
  return (
    value.trips.every(
      (t: unknown) =>
        !!t &&
        typeof t === "object" &&
        "id" in t &&
        "bus" in t &&
        "package" in t &&
        "itinerary" in t,
    ) &&
    value.bookings.every(
      (b: unknown) => !!b && typeof b === "object" && "id" in b && "status" in b && "trip_id" in b,
    )
  );
}
export function writeTripStore(store: Store) {
  if (typeof window !== "undefined") localStorage.setItem(KEY, JSON.stringify(store));
}
