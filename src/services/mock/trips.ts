import type { Trip, TripBooking } from "@/types/trips";
import { mockBuses, mockOperators } from "./data";
function future(days: number, hour = 7) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}
export function seedTrips(): { trips: Trip[]; bookings: TripBooking[] } {
  const definitions = [
    {
      title: "Kochi to Velankanni Pilgrimage",
      destination: "Velankanni",
      start: "Kochi",
      bus: "bus-1",
      category: "Pilgrimage",
      days: 3,
      offset: 18,
      price: 4500,
      seats: 32,
      stops: ["Thrissur", "Palakkad", "Velankanni Basilica"],
      photo: "/images/hero-bus.jpg",
    },
    {
      title: "Thrissur to Sabarimala Pilgrimage",
      destination: "Sabarimala",
      start: "Thrissur",
      bus: "bus-9",
      category: "Pilgrimage",
      days: 2,
      offset: 9,
      price: 2200,
      seats: 28,
      stops: ["Guruvayur", "Pamba", "Sannidhanam"],
      photo: "/images/bus-night.jpg",
    },
    {
      title: "Kozhikode to Munnar Holiday Package",
      destination: "Munnar",
      start: "Kozhikode",
      bus: "bus-3",
      category: "Holiday Packages",
      days: 3,
      offset: 25,
      price: 5900,
      seats: 40,
      stops: ["Cheeyappara Waterfalls", "Mattupetty Dam", "Tea Museum"],
      photo: "/images/bus-munnar.jpg",
    },
    {
      title: "Palakkad to Ooty Weekend Trip",
      destination: "Ooty",
      start: "Palakkad",
      bus: "bus-2",
      category: "Weekend Getaways",
      days: 2,
      offset: 14,
      price: 3200,
      seats: 16,
      stops: ["Coonoor", "Botanical Gardens", "Ooty Lake"],
      photo: "/images/bus-traveller.jpg",
    },
    {
      title: "Kochi to Kodaikanal Sightseeing Tour",
      destination: "Kodaikanal",
      start: "Kochi",
      bus: "bus-1",
      category: "Sightseeing",
      days: 3,
      offset: 33,
      price: 5200,
      seats: 0,
      stops: ["Coakers Walk", "Kodai Lake", "Pillar Rocks"],
      photo: "/images/bus-munnar.jpg",
    },
  ] as const;
  const trips: Trip[] = [];
  const bookings: TripBooking[] = [];
  definitions.forEach((d, i) => {
    const bus = mockBuses.find((b) => b.id === d.bus);
    if (!bus) return;
    const operator = mockOperators.find((o) => o.id === bus.operator_id);
    if (!operator) return;
    const id = `trip-${i + 1}`;
    trips.push({
      id,
      operator_id: operator.id,
      operator_name: operator.business_name,
      operator_phone: operator.phone,
      title: d.title,
      destination: d.destination,
      starting_location: d.start,
      category: d.category,
      description: `Travel together from ${d.start} to ${d.destination}. A thoughtfully planned ${d.days}-day journey with comfortable coach travel, local highlights and time to explore at your own pace.`,
      photos: [d.photo],
      departure_at: future(d.offset, 6),
      return_at: future(d.offset + d.days - 1, 22),
      duration_days: d.days,
      stops: d.stops.map((name) => ({ name })),
      itinerary: Array.from({ length: d.days }, (_, day) => ({
        day: day + 1,
        title:
          day === 0
            ? `Departure from ${d.start}`
            : day === d.days - 1
              ? "Return journey"
              : `Explore ${d.destination}`,
        activities:
          day === 0
            ? [
                `Meet your group in ${d.start}`,
                `Travel towards ${d.destination}`,
                "Rest stops along the route",
              ]
            : day === d.days - 1
              ? ["Breakfast and final sightseeing", `Return to ${d.start}`]
              : [...d.stops, "Time for local exploration"],
      })),
      bus: structuredClone(bus),
      package: {
        price_per_seat: d.price,
        entire_bus_price: d.price * bus.capacity,
        included: [
          "AC coach travel",
          "Experienced driver",
          "Trip coordinator",
          "Sightseeing as per itinerary",
        ],
        excluded: ["Personal expenses", "Entry tickets not specified", "Travel insurance"],
        food: "Breakfast included; lunch and dinner at your own expense.",
        accommodation:
          d.days > 2
            ? "One night in a twin-sharing standard hotel; overnight coach travel on the first night."
            : "Comfortable shared accommodation for one night.",
        additional: "Single-room upgrades available on request.",
      },
      booking_deadline: future(d.offset - 3, 18),
      booking_open: true,
      cancellation_policy:
        "Free cancellation until the booking deadline. No customer cancellation after the deadline.",
      terms:
        "Arrive 30 minutes before departure. Carry valid ID. Itinerary may change due to weather or local restrictions. No payment is collected in this demonstration.",
      status: "open",
      cancellation_reason: "",
      featured: i < 3,
    });
    if (d.seats > 0)
      bookings.push({
        id: `seed-booking-${i}`,
        reference: `SAR-260${i + 1}`,
        trip_id: id,
        customer_id: `seed-group-${i}`,
        customer_name: `${d.start} Travel Group`,
        email: "group@example.in",
        phone: "+91 98470 00000",
        type: "individual",
        seats: d.seats,
        passengers: [{ full_name: "Group representative", age: 38 }],
        group_name: "",
        notes: "Demonstration group reservation",
        amount: d.price * d.seats,
        status: "reserved",
        created_at: future(-2),
      });
  });
  return { trips, bookings };
}
