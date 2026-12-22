import { USE_MOCK } from "@/constants/config";
import type {
  Trip,
  TripBooking,
  TripFormValues,
  TripPhotoUpload,
  SeatBookingInput,
  EntireBusInput,
  TripSearch,
} from "@/types/trips";
import { readTripStore, writeTripStore } from "@/services/mock/tripStore";
import { authService } from "./authService";
import { busService } from "./busService";
import { operatorService } from "./operatorService";
import { apiClient, mockDelay } from "./client";
import {
  assertAcceptance,
  canRequest,
  cancellationAllowed,
  filterTrips,
  tripOccupancy,
} from "@/utils/tripRules";
import { tempId } from "@/utils/format";
import type { AuthRole, UserFor } from "@/auth/authTypes";
async function userFor<R extends AuthRole>(role: R): Promise<UserFor<R>> {
  const u = await authService.getCurrentUser();
  if (!u || u.role !== role) throw new Error(`Please sign in as a ${role}.`);
  return u as UserFor<R>;
}
function findTrip(id: string, trips: Trip[]) {
  const t = trips.find((t) => t.id === id);
  if (!t) throw new Error("Trip not found.");
  return t;
}
async function operatorStore(id: string) {
  const u = await userFor("operator");
  const store = readTripStore();
  const trip = findTrip(id, store.trips);
  if (trip.operator_id !== u.operator_id) throw new Error("You can only manage your own trips.");
  return { store, trip };
}
function save<T>(store: ReturnType<typeof readTripStore>, data: T) {
  writeTripStore(store);
  return mockDelay(data, 0);
}
export function tripFormData(v: TripFormValues, photos: TripPhotoUpload[]) {
  const data = new FormData();
  data.append("payload", JSON.stringify(v));
  photos.forEach((p) => {
    if (p.file) data.append("files", p.file);
  });
  return data;
}
async function prepareTrip(
  v: TripFormValues,
  photos: TripPhotoUpload[],
): Promise<Omit<Trip, "id" | "status" | "cancellation_reason" | "featured">> {
  const u = await userFor("operator");
  const bus = await busService.get(v.bus_id);
  if (!bus || bus.operator_id !== u.operator_id)
    throw new Error("Select one of your registered buses.");
  if (
    !v.title.trim() ||
    !v.destination.trim() ||
    !v.starting_location.trim() ||
    !v.description.trim()
  )
    throw new Error("Complete the basic trip information.");
  if (
    !Number.isFinite(v.package.price_per_seat) ||
    v.package.price_per_seat <= 0 ||
    (v.package.entire_bus_price !== null &&
      (!Number.isFinite(v.package.entire_bus_price) || v.package.entire_bus_price <= 0))
  )
    throw new Error("Enter a valid package price.");
  if (!Number.isInteger(v.duration_days) || v.duration_days < 1 || v.duration_days > 60)
    throw new Error("Duration must be between 1 and 60 days.");
  const dep = new Date(v.departure_at).getTime(),
    ret = new Date(v.return_at).getTime(),
    deadline = new Date(v.booking_deadline).getTime();
  if (
    !Number.isFinite(dep) ||
    !Number.isFinite(ret) ||
    !Number.isFinite(deadline) ||
    ret <= dep ||
    deadline > dep ||
    dep <= Date.now()
  )
    throw new Error("Use future departure dates, a later return, and a deadline before departure.");
  if (!v.cancellation_policy.trim() || !v.terms.trim())
    throw new Error("Add a cancellation policy and terms.");
  const urls = await Promise.all(
    photos.map(async (p) => {
      if (!p.file) return p.preview_url;
      return new Promise<string>((resolve, reject) => {
        const file = p.file;
        if (!file) {
          resolve(p.preview_url);
          return;
        }
        const r = new FileReader();
        r.onload = () =>
          typeof r.result === "string"
            ? resolve(r.result)
            : reject(new Error("Could not read image."));
        r.onerror = reject;
        r.readAsDataURL(file);
      });
    }),
  );
  const { bus_id, ...rest } = v;
  const operator = await operatorService.get(u.operator_id);
  return {
    ...rest,
    photos: urls.length ? urls : v.photos,
    operator_id: u.operator_id,
    operator_name: u.business_name,
    operator_phone: operator?.phone ?? u.phone,
    bus: structuredClone(bus),
  };
}
async function submitBooking(
  input: SeatBookingInput | EntireBusInput,
  type: "individual" | "entire_bus",
) {
  const u = await userFor("customer");
  if (!USE_MOCK) return apiClient.post<TripBooking>("/trip-bookings", { ...input, type });
  const store = readTripStore();
  const trip = findTrip(input.trip_id, store.trips);
  const o = tripOccupancy(trip, store.bookings);
  if (!canRequest(trip, o)) throw new Error("This trip is no longer accepting bookings.");
  if (
    store.bookings.some(
      (b) =>
        b.trip_id === trip.id &&
        b.customer_id === u.id &&
        ["pending", "reserved", "confirmed"].includes(b.status),
    )
  )
    throw new Error("You already have an active booking for this trip. View it in My Trips.");
  let passengers: TripBooking["passengers"] = [],
    seats = 0,
    group_name = "",
    notes = "";
  if ("passengers" in input) {
    passengers = input.passengers;
    seats = passengers.length;
    if (
      !passengers.every(
        (p) =>
          p.full_name.trim().length >= 2 && Number.isInteger(p.age) && p.age >= 1 && p.age <= 120,
      )
    )
      throw new Error("Enter a name and valid age for every passenger.");
  } else {
    seats = input.seats;
    group_name = input.group_name.trim();
    notes = input.notes;
    if (!group_name) throw new Error("Enter your group name.");
    if (o.confirmed_seats > 0)
      throw new Error("Exclusive booking is unavailable while individual seats are reserved.");
  }
  if (
    !Number.isInteger(seats) ||
    seats < 1 ||
    seats > (type === "individual" ? o.available_seats : o.capacity)
  )
    throw new Error("Requested seats exceed available capacity.");
  const id = tempId("tripbooking");
  const booking: TripBooking = {
    id,
    reference: `SAR-${id.slice(-7).toUpperCase()}`,
    trip_id: trip.id,
    customer_id: u.id,
    customer_name: u.full_name,
    email: u.email,
    phone: u.phone,
    type,
    seats,
    passengers,
    group_name,
    notes,
    amount:
      type === "individual" ? seats * trip.package.price_per_seat : trip.package.entire_bus_price,
    status: "pending",
    created_at: new Date().toISOString(),
  };
  store.bookings.push(booking);
  return save(store, booking);
}
export const tripService = {
  getAvailableTrips: async (s: TripSearch = {}) => {
    if (!USE_MOCK)
      return apiClient.get<{ trips: Trip[]; bookings: TripBooking[] }>("/trips", { ...s });
    const store = readTripStore();
    return mockDelay(
      {
        trips: filterTrips(
          store.trips.filter((t) => t.status !== "cancelled" && t.status !== "completed"),
          store.bookings,
          s,
        ),
        bookings: store.bookings.map((b) => ({
          ...b,
          customer_id: "",
          customer_name: "",
          email: "",
          phone: "",
          passengers: [],
          group_name: "",
          notes: "",
        })),
      },
      0,
    );
  },
  searchTrips: (s: TripSearch) => tripService.getAvailableTrips(s),
  getTripById: async (id: string) => {
    if (!USE_MOCK)
      return apiClient.get<{ trip: Trip | null; bookings: TripBooking[] }>(`/trips/${id}`);
    const store = readTripStore();
    const trip = store.trips.find((t) => t.id === id && t.status !== "draft") ?? null;
    return mockDelay(
      {
        trip,
        bookings: store.bookings
          .filter((b) => b.trip_id === id)
          .map((b) => ({
            ...b,
            customer_id: "",
            customer_name: "",
            email: "",
            phone: "",
            passengers: [],
            group_name: "",
            notes: "",
          })),
      },
      0,
    );
  },
  getMyTrips: async () => {
    const u = await userFor("customer");
    if (!USE_MOCK)
      return apiClient.get<{
        trips: Trip[];
        bookings: TripBooking[];
        occupancy_bookings: TripBooking[];
      }>("/customers/me/trip-bookings");
    const store = readTripStore();
    const bookings = store.bookings.filter((b) => b.customer_id === u.id);
    return mockDelay(
      {
        trips: store.trips.filter((t) => bookings.some((b) => b.trip_id === t.id)),
        bookings,
        occupancy_bookings: store.bookings.map((b) => ({
          ...b,
          customer_id: "",
          customer_name: "",
          email: "",
          phone: "",
          passengers: [],
          group_name: "",
          notes: "",
        })),
      },
      0,
    );
  },
  createSeatBooking: (input: SeatBookingInput) => submitBooking(input, "individual"),
  createEntireBusRequest: (input: EntireBusInput) => submitBooking(input, "entire_bus"),
  cancelBooking: async (id: string) => {
    const u = await userFor("customer");
    if (!USE_MOCK) return apiClient.post<TripBooking>(`/trip-bookings/${id}/cancel`);
    const store = readTripStore();
    const b = store.bookings.find((b) => b.id === id && b.customer_id === u.id);
    if (!b) throw new Error("Booking not found.");
    const t = findTrip(b.trip_id, store.trips);
    if (!cancellationAllowed(t, b)) throw new Error("Cancellation is no longer available.");
    b.status = "cancelled";
    return save(store, b);
  },
  getOperatorTrips: async () => {
    const u = await userFor("operator");
    if (!USE_MOCK)
      return apiClient.get<{ trips: Trip[]; bookings: TripBooking[] }>("/operators/me/trips");
    const store = readTripStore();
    const trips = store.trips.filter((t) => t.operator_id === u.operator_id);
    return mockDelay(
      { trips, bookings: store.bookings.filter((b) => trips.some((t) => t.id === b.trip_id)) },
      0,
    );
  },
  getTripBookings: async (id: string) => {
    if (!USE_MOCK) {
      await userFor("operator");
      return apiClient.get<{ trip: Trip; bookings: TripBooking[] }>(
        `/operators/me/trips/${id}/bookings`,
      );
    }
    const { store, trip } = await operatorStore(id);
    return mockDelay({ trip, bookings: store.bookings.filter((b) => b.trip_id === id) }, 0);
  },
  createTrip: async (v: TripFormValues, photos: TripPhotoUpload[], publish = false) => {
    if (!USE_MOCK) {
      await userFor("operator");
      const trip = await apiClient.post<Trip>("/trips", tripFormData(v, photos));
      if (publish) await tripService.publishTrip(trip.id);
      return trip;
    }
    const prepared = await prepareTrip(v, photos);
    const trip: Trip = {
      ...prepared,
      id: tempId("trip"),
      status: publish ? "open" : "draft",
      cancellation_reason: "",
      featured: false,
    };
    const store = readTripStore();
    store.trips.push(trip);
    return save(store, trip);
  },
  updateTrip: async (id: string, v: TripFormValues, photos: TripPhotoUpload[]) => {
    if (!USE_MOCK) {
      await userFor("operator");
      return apiClient.put<Trip>(`/trips/${id}`, tripFormData(v, photos));
    }
    const { store, trip } = await operatorStore(id);
    if (trip.status === "cancelled" || trip.status === "completed")
      throw new Error("This trip can no longer be edited.");
    const prepared = await prepareTrip(v, photos);
    if (
      store.bookings.some(
        (b) => b.trip_id === id && ["pending", "reserved", "confirmed"].includes(b.status),
      ) &&
      (prepared.bus.id !== trip.bus.id ||
        prepared.package.price_per_seat !== trip.package.price_per_seat ||
        prepared.package.entire_bus_price !== trip.package.entire_bus_price)
    )
      throw new Error("Bus and prices cannot change while active bookings exist.");
    Object.assign(trip, prepared);
    return save(store, trip);
  },
  publishTrip: async (id: string, publish = true) => {
    if (!USE_MOCK) {
      await userFor("operator");
      return apiClient.post<Trip>(`/trips/${id}/${publish ? "publish" : "unpublish"}`);
    }
    const { store, trip } = await operatorStore(id);
    if (!["draft", "open"].includes(trip.status))
      throw new Error("Only drafts or open trips can change publication.");
    if (
      !publish &&
      store.bookings.some(
        (b) => b.trip_id === id && ["pending", "reserved", "confirmed"].includes(b.status),
      )
    )
      throw new Error("Trips with active bookings cannot be unpublished.");
    if (publish && (!trip.photos.length || new Date(trip.booking_deadline).getTime() < Date.now()))
      throw new Error("Add a photograph and future booking deadline before publishing.");
    trip.status = publish ? "open" : "draft";
    return save(store, trip);
  },
  acceptBooking: async (id: string, bookingId: string, quote?: number) => {
    if (!USE_MOCK) {
      await userFor("operator");
      return apiClient.post<TripBooking>(`/trip-bookings/${bookingId}/accept`, { quote });
    }
    const { store, trip } = await operatorStore(id);
    const b = store.bookings.find((b) => b.id === bookingId && b.trip_id === id);
    if (!b) throw new Error("Booking not found.");
    assertAcceptance(trip, store.bookings, b);
    if (b.type === "entire_bus" && b.amount === null) {
      if (!quote || !Number.isFinite(quote) || quote <= 0)
        throw new Error("Provide a quotation before accepting this exclusive booking.");
      b.amount = quote;
    }
    b.status = trip.status === "confirmed" ? "confirmed" : "reserved";
    if (b.type === "entire_bus")
      store.bookings
        .filter((x) => x.trip_id === id && x.id !== b.id && x.status === "pending")
        .forEach((x) => {
          x.status = "rejected";
        });
    return save(store, b);
  },
  rejectBooking: async (id: string, bookingId: string) => {
    if (!USE_MOCK) {
      await userFor("operator");
      return apiClient.post<TripBooking>(`/trip-bookings/${bookingId}/reject`);
    }
    const { store } = await operatorStore(id);
    const b = store.bookings.find((b) => b.id === bookingId && b.trip_id === id);
    if (!b || b.status !== "pending") throw new Error("Only pending requests can be rejected.");
    b.status = "rejected";
    return save(store, b);
  },
  cancelReservation: async (id: string, bookingId: string) => {
    if (!USE_MOCK) {
      await userFor("operator");
      return apiClient.post<TripBooking>(`/trip-bookings/${bookingId}/cancel`);
    }
    const { store, trip } = await operatorStore(id);
    const b = store.bookings.find((b) => b.id === bookingId && b.trip_id === id);
    if (!b || !cancellationAllowed(trip, b))
      throw new Error("Cancellation is no longer available.");
    b.status = "cancelled";
    return save(store, b);
  },
  confirmTrip: async (id: string) => {
    if (!USE_MOCK) {
      await userFor("operator");
      return apiClient.post<Trip>(`/trips/${id}/confirm`);
    }
    const { store, trip } = await operatorStore(id);
    if (trip.status !== "open" || !tripOccupancy(trip, store.bookings).eligible)
      throw new Error("At least 80% confirmed reserved occupancy is required.");
    trip.status = "confirmed";
    store.bookings
      .filter((b) => b.trip_id === id && b.status === "reserved")
      .forEach((b) => {
        b.status = "confirmed";
      });
    return save(store, trip);
  },
  cancelTrip: async (id: string, reason: string) => {
    if (!USE_MOCK) {
      await userFor("operator");
      return apiClient.post<Trip>(`/trips/${id}/cancel`, { reason });
    }
    const { store, trip } = await operatorStore(id);
    if (!reason.trim()) throw new Error("Enter a cancellation reason.");
    if (["cancelled", "completed"].includes(trip.status))
      throw new Error("This trip cannot be cancelled.");
    trip.status = "cancelled";
    trip.cancellation_reason = reason.trim();
    store.bookings
      .filter((b) => b.trip_id === id && ["pending", "reserved", "confirmed"].includes(b.status))
      .forEach((b) => {
        b.status = "cancelled";
      });
    return save(store, trip);
  },
  completeTrip: async (id: string) => {
    if (!USE_MOCK) {
      await userFor("operator");
      return apiClient.post<Trip>(`/trips/${id}/complete`);
    }
    const { store, trip } = await operatorStore(id);
    if (trip.status !== "confirmed" || new Date(trip.return_at).getTime() > Date.now())
      throw new Error("Only a confirmed trip after its return can be completed.");
    trip.status = "completed";
    store.bookings
      .filter((b) => b.trip_id === id && b.status === "confirmed")
      .forEach((b) => {
        b.status = "completed";
      });
    return save(store, trip);
  },
};
