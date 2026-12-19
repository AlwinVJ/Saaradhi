import type { Trip, TripBooking, TripOccupancy, TripSearch, TripStatus } from "@/types/trips";
export const CONFIRMATION_THRESHOLD = 0.8;
export const BOOKING_LABELS = {
  pending: "Pending operator approval",
  reserved: "Seats reserved",
  confirmed: "Booking confirmed",
  rejected: "Booking rejected",
  cancelled: "Booking cancelled",
  completed: "Completed",
} as const;
export const TRIP_LABELS: Record<TripStatus, string> = {
  draft: "Draft",
  open: "Just Listed",
  filling: "Filling Up",
  eligible: "Eligible for Confirmation",
  confirmed: "Confirmed",
  full: "Fully Booked",
  cancelled: "Cancelled",
  completed: "Completed",
};
export const countsOccupancy = (b: TripBooking) =>
  b.status === "reserved" || b.status === "confirmed" || b.status === "completed";
export function tripOccupancy(
  trip: Pick<Trip, "id" | "bus">,
  bookings: TripBooking[],
): TripOccupancy {
  const relevant = bookings.filter((b) => b.trip_id === trip.id && countsOccupancy(b));
  const exclusive = relevant.some((b) => b.type === "entire_bus");
  const capacity = trip.bus.capacity;
  const confirmed_seats = relevant.reduce(
    (n, b) => n + (b.type === "entire_bus" ? capacity : b.seats),
    0,
  );
  const required_seats = Math.ceil(CONFIRMATION_THRESHOLD * capacity);
  return {
    capacity,
    confirmed_seats,
    available_seats: Math.max(0, capacity - confirmed_seats),
    percent: capacity > 0 ? (confirmed_seats / capacity) * 100 : 0,
    required_seats,
    seats_needed: Math.max(0, required_seats - confirmed_seats),
    eligible: capacity > 0 && confirmed_seats >= required_seats,
    exclusive,
  };
}
export function tripStatus(trip: Trip, occupancy: TripOccupancy): TripStatus {
  if (trip.status !== "open") return trip.status;
  if (occupancy.available_seats === 0) return "full";
  if (occupancy.eligible) return "eligible";
  return occupancy.confirmed_seats > 0 ? "filling" : "open";
}
export function tripStatusLabel(trip: Trip, o: TripOccupancy) {
  const status = tripStatus(trip, o);
  return status === "filling" && o.percent >= 60 ? "Almost Confirmed" : TRIP_LABELS[status];
}
export function canRequest(trip: Trip, o: TripOccupancy, now = Date.now()): boolean {
  return (
    (trip.status === "open" || trip.status === "confirmed") &&
    trip.booking_open &&
    new Date(trip.booking_deadline).getTime() >= now &&
    o.available_seats > 0 &&
    !o.exclusive
  );
}
export function cancellationAllowed(trip: Trip, b: TripBooking, now = Date.now()) {
  return (
    ["pending", "reserved", "confirmed"].includes(b.status) &&
    now < new Date(trip.booking_deadline).getTime() &&
    trip.status !== "completed"
  );
}
export function filterTrips(trips: Trip[], bookings: TripBooking[], s: TripSearch) {
  const norm = (v: string) => v.trim().toLowerCase();
  return trips
    .filter((t) => {
      const o = tripOccupancy(t, bookings);
      const destinations = [
        t.destination,
        t.title,
        ...t.stops.map((x) => x.name),
        ...t.itinerary.flatMap((i) => [i.title, ...i.activities]),
      ]
        .join(" ")
        .toLowerCase();
      return (
        t.status !== "draft" &&
        (!s.destination || destinations.includes(norm(s.destination))) &&
        (!s.starting || norm(t.starting_location).includes(norm(s.starting))) &&
        (!s.departure || t.departure_at.slice(0, 10) === s.departure) &&
        (!s.return_date || t.return_at.slice(0, 10) === s.return_date) &&
        (!s.category || t.category === s.category) &&
        (s.min_budget === undefined || t.package.price_per_seat >= s.min_budget) &&
        (s.max_budget === undefined || t.package.price_per_seat <= s.max_budget) &&
        (!s.passengers || o.available_seats >= s.passengers) &&
        (!s.duration || t.duration_days === s.duration)
      );
    })
    .sort((a, b) => a.departure_at.localeCompare(b.departure_at));
}
export function assertAcceptance(trip: Trip, bookings: TripBooking[], booking: TripBooking) {
  if (booking.status !== "pending") throw new Error("Only pending requests can be accepted.");
  const o = tripOccupancy(trip, bookings);
  if (!canRequest(trip, o)) throw new Error("This trip is no longer accepting reservations.");
  if (o.exclusive) throw new Error("This trip is exclusively reserved.");
  if (booking.type === "entire_bus" && o.confirmed_seats > 0)
    throw new Error(
      "An entire-bus request cannot be accepted while individual reservations exist.",
    );
  if (booking.type === "individual" && booking.seats > o.available_seats)
    throw new Error("Not enough available seats.");
}
