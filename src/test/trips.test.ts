import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Trip, TripBooking } from "@/types/trips";
import { seedTrips } from "@/services/mock/trips";
import { readTripStore, writeTripStore } from "@/services/mock/tripStore";
import { tripService } from "@/services/api/tripService";
import { authService } from "@/services/api/authService";
import {
  tripOccupancy,
  tripStatus,
  filterTrips,
  assertAcceptance,
  canRequest,
  cancellationAllowed,
} from "@/utils/tripRules";
const seed = seedTrips();
const base = seed.trips[0];
if (!base) throw new Error("Missing test trip");
const trip: Trip = { ...base, bus: { ...base.bus, capacity: 50 } };
const booking: TripBooking = {
  id: "test-booking",
  reference: "SAR-TEST",
  trip_id: trip.id,
  customer_id: "cus-1",
  customer_name: "Anjali",
  email: "anjali@example.in",
  phone: "9847012345",
  type: "individual",
  seats: 32,
  passengers: [],
  group_name: "",
  notes: "",
  amount: 48000,
  status: "reserved",
  created_at: new Date().toISOString(),
};
const customer = {
  id: "cus-1",
  role: "customer",
  full_name: "Anjali",
  email: "anjali@example.in",
  phone: "9847012345",
  created_at: new Date().toISOString(),
} as const;
const operator = {
  id: "usr-op-1",
  role: "operator",
  operator_id: "op-1",
  full_name: "Joseph",
  email: "joseph@example.in",
  phone: "9447055210",
  business_name: "Green Valley Holidays",
  district: "Ernakulam",
  created_at: new Date().toISOString(),
} as const;
function login(role: "customer" | "operator") {
  vi.spyOn(authService, "getCurrentUser").mockResolvedValue(
    role === "customer" ? customer : operator,
  );
}
beforeEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  writeTripStore({ trips: [structuredClone(trip)], bookings: [] });
});
describe("Find My Trip occupancy rules", () => {
  it("calculates 32 of 50 as 64%, with 8 seats needed", () => {
    expect(tripOccupancy(trip, [booking])).toMatchObject({
      confirmed_seats: 32,
      percent: 64,
      required_seats: 40,
      seats_needed: 8,
      eligible: false,
    });
  });
  it("calculates 42 of 50 as 84%", () => {
    expect(tripOccupancy(trip, [{ ...booking, seats: 42 }]).percent).toBe(84);
  });
  it("requires 40 of 50 seats for the fixed 80% threshold", () => {
    expect(tripOccupancy(trip, [{ ...booking, seats: 40 }])).toMatchObject({
      percent: 80,
      eligible: true,
    });
  });
  it("rounds 80% of 49 up to 40 seats", () => {
    expect(tripOccupancy({ ...trip, bus: { ...trip.bus, capacity: 49 } }, []).required_seats).toBe(
      40,
    );
  });
  it.each(["pending", "rejected", "cancelled"] as const)("does not count %s requests", (status) => {
    expect(tripOccupancy(trip, [{ ...booking, status }]).confirmed_seats).toBe(0);
  });
  it.each(["reserved", "confirmed"] as const)("counts accepted %s seats", (status) => {
    expect(tripOccupancy(trip, [{ ...booking, status }]).confirmed_seats).toBe(32);
  });
  it("becomes eligible at 80%, not automatically confirmed", () => {
    expect(tripStatus(trip, tripOccupancy(trip, [{ ...booking, seats: 40 }]))).toBe("eligible");
    expect(trip.status).toBe("open");
  });
  it("does not accept requests exceeding remaining capacity", () => {
    expect(() =>
      assertAcceptance(trip, [booking], { ...booking, id: "new", status: "pending", seats: 19 }),
    ).toThrow("Not enough");
  });
  it("rejects entire-bus acceptance when individual seats are reserved", () => {
    expect(() =>
      assertAcceptance(trip, [booking], {
        ...booking,
        id: "exclusive",
        status: "pending",
        type: "entire_bus",
      }),
    ).toThrow("individual reservations");
  });
  it("counts an accepted entire bus as capacity and disables new individual requests", () => {
    const o = tripOccupancy(trip, [{ ...booking, type: "entire_bus", seats: 20 }]);
    expect(o).toMatchObject({
      confirmed_seats: 50,
      percent: 100,
      exclusive: true,
      available_seats: 0,
    });
    expect(canRequest(trip, o)).toBe(false);
  });
  it("searches destinations in itinerary and stops, not just cities", () => {
    expect(filterTrips([trip], [], { destination: "Basilica" }).map((t) => t.id)).toEqual([
      trip.id,
    ]);
  });
  it("combines destination, start, category, budget, passengers and duration", () => {
    expect(
      filterTrips([trip], [booking], {
        destination: "Velankanni",
        starting: "Kochi",
        category: "Pilgrimage",
        max_budget: 5000,
        passengers: 18,
        duration: 3,
      }),
    ).toHaveLength(1);
    expect(
      filterTrips([trip], [booking], { destination: "Velankanni", passengers: 19 }),
    ).toHaveLength(0);
  });
  it("enforces the cancellation deadline", () => {
    expect(cancellationAllowed(trip, booking, new Date(trip.booking_deadline).getTime() + 1)).toBe(
      false,
    );
  });
});
describe("Trip service requests and operator confirmation", () => {
  it("requires customer authentication to submit bookings", async () => {
    vi.spyOn(authService, "getCurrentUser").mockResolvedValue(null);
    await expect(
      tripService.createSeatBooking({
        trip_id: trip.id,
        passengers: [{ full_name: "Maya", age: 30 }],
      }),
    ).rejects.toThrow("sign in");
  });
  it("prevents operators from submitting customer bookings", async () => {
    login("operator");
    await expect(
      tripService.createSeatBooking({
        trip_id: trip.id,
        passengers: [{ full_name: "Maya", age: 30 }],
      }),
    ).rejects.toThrow("customer");
  });
  it("submits a ₹1500 × 4 seat request as pending with no occupancy", async () => {
    login("customer");
    const priced = { ...trip, package: { ...trip.package, price_per_seat: 1500 } };
    writeTripStore({ trips: [priced], bookings: [] });
    const b = await tripService.createSeatBooking({
      trip_id: trip.id,
      passengers: Array.from({ length: 4 }, (_, i) => ({
        full_name: `Passenger ${i + 1}`,
        age: 30,
      })),
    });
    expect(b).toMatchObject({ status: "pending", seats: 4, amount: 6000 });
    expect(tripOccupancy(trip, readTripStore().bookings).confirmed_seats).toBe(0);
  });
  it("prevents duplicate active bookings for the same customer and trip", async () => {
    login("customer");
    await tripService.createSeatBooking({
      trip_id: trip.id,
      passengers: [{ full_name: "Maya", age: 30 }],
    });
    await expect(
      tripService.createSeatBooking({
        trip_id: trip.id,
        passengers: [{ full_name: "Maya", age: 30 }],
      }),
    ).rejects.toThrow("already have");
  });
  it("enforces capacity when submitting a request", async () => {
    login("customer");
    writeTripStore({ trips: [trip], bookings: [{ ...booking, customer_id: "other", seats: 49 }] });
    await expect(
      tripService.createSeatBooking({
        trip_id: trip.id,
        passengers: [
          { full_name: "Maya", age: 30 },
          { full_name: "Manu", age: 31 },
        ],
      }),
    ).rejects.toThrow("capacity");
  });
  it("only lets the owning operator manage a trip", async () => {
    login("operator");
    writeTripStore({ trips: [{ ...trip, operator_id: "op-2" }], bookings: [booking] });
    await expect(tripService.getTripBookings(trip.id)).rejects.toThrow("own trips");
  });
  it("only returns the signed-in customer’s bookings", async () => {
    login("customer");
    writeTripStore({
      trips: [trip],
      bookings: [booking, { ...booking, id: "other", customer_id: "other" }],
    });
    expect((await tripService.getMyTrips()).bookings.map((b) => b.id)).toEqual(["test-booking"]);
  });
  it("requires operator acceptance before seats count", async () => {
    login("operator");
    writeTripStore({ trips: [trip], bookings: [{ ...booking, status: "pending" }] });
    expect((await tripService.acceptBooking(trip.id, booking.id)).status).toBe("reserved");
    expect(tripOccupancy(trip, readTripStore().bookings).confirmed_seats).toBe(32);
  });
  it("rejects acceptance twice without double counting seats", async () => {
    login("operator");
    writeTripStore({ trips: [trip], bookings: [{ ...booking, status: "pending" }] });
    await tripService.acceptBooking(trip.id, booking.id);
    await expect(tripService.acceptBooking(trip.id, booking.id)).rejects.toThrow("pending");
    expect(tripOccupancy(trip, readTripStore().bookings).confirmed_seats).toBe(32);
  });
  it("rejects confirmation below 80%", async () => {
    login("operator");
    writeTripStore({ trips: [trip], bookings: [booking] });
    await expect(tripService.confirmTrip(trip.id)).rejects.toThrow("80%");
  });
  it("requires an explicit operator action at 80% and updates customer bookings", async () => {
    login("operator");
    writeTripStore({ trips: [trip], bookings: [{ ...booking, seats: 40 }] });
    expect(readTripStore().trips[0]?.status).toBe("open");
    await tripService.confirmTrip(trip.id);
    expect(readTripStore().trips[0]?.status).toBe("confirmed");
    expect(readTripStore().bookings[0]?.status).toBe("confirmed");
  });
  it("accepts exclusive booking and rejects conflicting pending requests", async () => {
    login("operator");
    writeTripStore({
      trips: [trip],
      bookings: [
        { ...booking, type: "entire_bus", status: "pending" },
        { ...booking, id: "pending-seat", customer_id: "other", status: "pending" },
      ],
    });
    await tripService.acceptBooking(trip.id, booking.id);
    expect(readTripStore().bookings.find((b) => b.id === "pending-seat")?.status).toBe("rejected");
    expect(tripOccupancy(trip, readTripStore().bookings).exclusive).toBe(true);
    expect(readTripStore().trips[0]?.status).toBe("open");
  });
  it("requires a quotation before exclusive acceptance when no package price is set", async () => {
    login("operator");
    writeTripStore({
      trips: [trip],
      bookings: [{ ...booking, type: "entire_bus", status: "pending", amount: null }],
    });
    await expect(tripService.acceptBooking(trip.id, booking.id)).rejects.toThrow("quotation");
    await tripService.acceptBooking(trip.id, booking.id, 75000);
    expect(readTripStore().bookings[0]?.amount).toBe(75000);
  });
  it("rejects requests without adding occupancy", async () => {
    login("operator");
    writeTripStore({ trips: [trip], bookings: [{ ...booking, status: "pending" }] });
    await tripService.rejectBooking(trip.id, booking.id);
    expect(readTripStore().bookings[0]?.status).toBe("rejected");
    expect(tripOccupancy(trip, readTripStore().bookings).confirmed_seats).toBe(0);
  });
  it("blocks unpublishing when active reservations exist", async () => {
    login("operator");
    writeTripStore({ trips: [trip], bookings: [booking] });
    await expect(tripService.publishTrip(trip.id, false)).rejects.toThrow("active bookings");
  });
  it("cancels a trip with a reason and cancels active customer reservations", async () => {
    login("operator");
    writeTripStore({ trips: [trip], bookings: [booking] });
    await expect(tripService.cancelTrip(trip.id, "")).rejects.toThrow("reason");
    await tripService.cancelTrip(trip.id, "Road closure");
    expect(readTripStore().trips[0]).toMatchObject({
      status: "cancelled",
      cancellation_reason: "Road closure",
    });
    expect(readTripStore().bookings[0]?.status).toBe("cancelled");
  });
  it("allows customer cancellation before the deadline and frees accepted seats", async () => {
    login("customer");
    writeTripStore({ trips: [trip], bookings: [booking] });
    await tripService.cancelBooking(booking.id);
    expect(tripOccupancy(trip, readTripStore().bookings).confirmed_seats).toBe(0);
  });
  it("persists requests across subsequent store reads", async () => {
    login("customer");
    const b = await tripService.createSeatBooking({
      trip_id: trip.id,
      passengers: [{ full_name: "Maya", age: 30 }],
    });
    expect(readTripStore().bookings[0]?.id).toBe(b.id);
  });
  it("does not expose passenger data on public trip responses", async () => {
    writeTripStore({ trips: [trip], bookings: [booking] });
    const publicData = await tripService.getTripById(trip.id);
    expect(publicData.bookings[0]).toMatchObject({
      customer_name: "",
      email: "",
      phone: "",
      passengers: [],
    });
  });
});
