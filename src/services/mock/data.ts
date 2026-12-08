import type {
  Availability,
  AvailabilityStatus,
  Booking,
  Bus,
  BusImage,
  Conversation,
  Customer,
  ImageCategory,
  Inquiry,
  Message,
  Operator,
  Package,
  Testimonial,
} from "@/types";
import { mockAmenities } from "./amenities";

/* ---------- helpers ---------- */
const DAY = 86400000;
const startOfToday = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};
const iso = (offsetDays: number) => {
  const d = new Date(startOfToday().getTime() + offsetDays * DAY);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const ts = (offsetDays: number, hour = 10, min = 0) => {
  const d = new Date(startOfToday().getTime() + offsetDays * DAY);
  d.setHours(hour, min);
  return d.toISOString();
};
const pick = (ids: string[]) => mockAmenities.filter((a) => ids.includes(a.id));

/* ---------- users ---------- */
export const mockCustomer: Customer = {
  id: "cus-1",
  role: "customer",
  full_name: "Anjali Menon",
  email: "anjali.menon@example.in",
  phone: "+91 98470 12345",
  created_at: ts(-200),
  home_locality_id: "loc-kakkanad",
  saved_bus_ids: ["bus-1", "bus-4"],
};

export const mockOtherCustomers = [
  { id: "cus-2", full_name: "Rahul Nair" },
  { id: "cus-3", full_name: "St. Mary's College, Thrissur" },
  { id: "cus-4", full_name: "Fathima Rasheed" },
];
export const customerName = (id: string) =>
  id === mockCustomer.id
    ? mockCustomer.full_name
    : (mockOtherCustomers.find((c) => c.id === id)?.full_name ?? "Customer");

/* ---------- operators ---------- */
export const CURRENT_OPERATOR_ID = "op-1";

export const mockOperators: Operator[] = [
  {
    id: "op-1",
    user_id: "usr-op-1",
    business_name: "Green Valley Holidays",
    owner_name: "Joseph Kurian",
    description:
      "Family-run tourist bus operator from Kochi with 14 years of college tours, weddings and pilgrimage trips across South India.",
    phone: "+91 94470 55210",
    email: "bookings@greenvalley.example.in",
    district: "Ernakulam",
    locality: "Kochi",
    years_in_service: 14,
    rating: 4.8,
    review_count: 212,
    is_verified: true,
    created_at: ts(-900),
  },
  {
    id: "op-2",
    user_id: "usr-op-2",
    business_name: "Malabar Tours & Travels",
    owner_name: "Abdul Rasheed",
    description:
      "Kozhikode-based fleet known for party-ready tourist buses and Wayanad excursions.",
    phone: "+91 94960 31122",
    email: "hello@malabartours.example.in",
    district: "Kozhikode",
    locality: "Kozhikode City",
    years_in_service: 9,
    rating: 4.6,
    review_count: 138,
    is_verified: true,
    created_at: ts(-700),
  },
  {
    id: "op-3",
    user_id: "usr-op-3",
    business_name: "Ananthapuri Travels",
    owner_name: "Sreekumar Pillai",
    description:
      "Trusted Thiruvananthapuram operator for temple circuits, Kanyakumari trips and corporate outings.",
    phone: "+91 98950 77801",
    email: "ananthapuri@example.in",
    district: "Thiruvananthapuram",
    locality: "Thiruvananthapuram City",
    years_in_service: 18,
    rating: 4.7,
    review_count: 301,
    is_verified: true,
    created_at: ts(-1100),
  },
  {
    id: "op-4",
    user_id: "usr-op-4",
    business_name: "Highrange Cabs & Coaches",
    owner_name: "Biju Mathew",
    description: "Hill-road specialists from Thodupuzha with experienced ghat drivers.",
    phone: "+91 97440 66123",
    email: "highrange@example.in",
    district: "Idukki",
    locality: "Thodupuzha",
    years_in_service: 7,
    rating: 4.5,
    review_count: 74,
    is_verified: false,
    created_at: ts(-400),
  },
];

/* ---------- buses ---------- */
const IMG: Record<ImageCategory, string[]> = {
  exterior: ["/images/hero-bus.jpg", "/images/bus-night.jpg", "/images/bus-munnar.jpg"],
  interior: ["/images/bus-interior.jpg"],
  seating: ["/images/bus-seating.jpg"],
  entertainment: ["/images/bus-entertainment.jpg"],
  facilities: ["/images/bus-facilities.jpg"],
};

function images(busId: string, cover: string): BusImage[] {
  const list: [ImageCategory, string][] = [
    ["exterior", cover],
    ...IMG.exterior
      .filter((u) => u !== cover)
      .slice(0, 1)
      .map((u) => ["exterior", u] as [ImageCategory, string]),
    ["interior", IMG.interior[0] ?? cover],
    ["seating", IMG.seating[0] ?? cover],
    ["entertainment", IMG.entertainment[0] ?? cover],
    ["facilities", IMG.facilities[0] ?? cover],
  ];
  return list.map(([category, image_url], i) => ({
    id: `${busId}-img-${i}`,
    bus_id: busId,
    category,
    image_url,
    display_order: i,
  }));
}

function availability(busId: string, seed: number): Availability[] {
  const out: Availability[] = [];
  for (let i = 0; i < 120; i++) {
    const h = (i * 7 + seed * 13) % 17;
    const status: AvailabilityStatus =
      h === 0 || h === 5
        ? "booked"
        : h === 9
          ? "unavailable"
          : h === 3 || h === 12
            ? "on_request"
            : h === 15 && seed % 2 === 0
              ? "maintenance"
              : "available";
    out.push({ id: `${busId}-av-${i}`, bus_id: busId, date: iso(i), status });
  }
  return out;
}

function packages(busId: string, base: number): Package[] {
  return [
    {
      id: `${busId}-pk-1`,
      bus_id: busId,
      name: "Day Outing",
      description:
        "Up to 12 hours and 250 km within Kerala — ideal for picnics and local sightseeing.",
      duration: "1 day",
      duration_days: 1,
      price: base,
      included_services: ["Driver & cleaner", "Fuel up to 250 km", "Sound system"],
      additional_conditions: ["₹45/km beyond 250 km", "Toll and parking extra"],
    },
    {
      id: `${busId}-pk-2`,
      bus_id: busId,
      name: "Hill Station Getaway",
      description: "Munnar, Wayanad or Vagamon with driver accommodation covered.",
      duration: "3 days / 2 nights",
      duration_days: 3,
      price: Math.round(base * 2.7),
      included_services: [
        "Driver bata",
        "Driver accommodation",
        "Fuel up to 700 km",
        "Entertainment system",
      ],
      additional_conditions: ["Interstate permit extra", "Night halt charges after 10 PM"],
    },
    {
      id: `${busId}-pk-3`,
      bus_id: busId,
      name: "South India Tour",
      description: "Multi-day tours to Kodaikanal, Ooty, Mysore or Kanyakumari.",
      duration: "5 days / 4 nights",
      duration_days: 5,
      price: Math.round(base * 4.4),
      included_services: ["Two drivers", "Fuel up to 1500 km", "All permits within route"],
      additional_conditions: ["Advance of 30% to confirm", "Toll and parking extra"],
    },
  ];
}

type Seed = Omit<
  Bus,
  "images" | "packages" | "availability" | "amenities" | "created_at" | "updated_at"
> & { cover: string; amenity_ids: string[]; created: number };
const SEEDS: Seed[] = [
  {
    id: "bus-1",
    operator_id: "op-1",
    name: "Komban Express",
    registration_display: "KL-07 ••• 4521",
    description:
      "Our flagship 49-seat luxury coach with full pushback seats, a 6,000W sound system and synchronized disco lighting. A favourite for college tours and family celebrations.",
    category: "luxury_coach",
    capacity: 49,
    seating_configuration: "2+2 pushback",
    district: "Ernakulam",
    locality: "Kochi",
    starting_price: 14500,
    price_per_km: 48,
    rating: 4.9,
    review_count: 96,
    is_active: true,
    cover: "/images/hero-bus.jpg",
    amenity_ids: [
      "am-ac",
      "am-woofer",
      "am-led",
      "am-disco",
      "am-pushback",
      "am-tv",
      "am-mic",
      "am-karaoke",
      "am-charging",
      "am-curtains",
      "am-luggage",
      "am-fridge",
    ],
    created: -60,
  },
  {
    id: "bus-2",
    operator_id: "op-1",
    name: "Periyar Cruiser",
    registration_display: "KL-41 ••• 1880",
    description:
      "A comfortable 35-seat AC coach for weddings, corporate trips and airport transfers.",
    category: "standard_ac",
    capacity: 35,
    seating_configuration: "2+2 standard",
    district: "Ernakulam",
    locality: "Aluva",
    starting_price: 9800,
    price_per_km: 38,
    rating: 4.6,
    review_count: 41,
    is_active: true,
    cover: "/images/bus-munnar.jpg",
    amenity_ids: [
      "am-ac",
      "am-led",
      "am-tv",
      "am-charging",
      "am-curtains",
      "am-luggage",
      "am-firstaid",
    ],
    created: -20,
  },
  {
    id: "bus-3",
    operator_id: "op-2",
    name: "Malabar Thunder",
    registration_display: "KL-11 ••• 7090",
    description:
      "Party-ready 50-seater with laser lights, 8 woofers and karaoke — built for long tours with friends.",
    category: "luxury_coach",
    capacity: 50,
    seating_configuration: "2+2 pushback",
    district: "Kozhikode",
    locality: "Kozhikode City",
    starting_price: 15500,
    price_per_km: 50,
    rating: 4.8,
    review_count: 77,
    is_active: true,
    cover: "/images/bus-night.jpg",
    amenity_ids: [
      "am-ac",
      "am-woofer",
      "am-led",
      "am-disco",
      "am-pushback",
      "am-tv",
      "am-mic",
      "am-karaoke",
      "am-charging",
      "am-curtains",
      "am-luggage",
      "am-wifi",
    ],
    created: -10,
  },
  {
    id: "bus-4",
    operator_id: "op-3",
    name: "Ananthapuri Royal",
    registration_display: "KL-01 ••• 3344",
    description:
      "Semi-sleeper coach with washroom for overnight pilgrimages to Sabarimala, Madurai and Rameswaram.",
    category: "semi_sleeper",
    capacity: 40,
    seating_configuration: "2+1 semi-sleeper",
    district: "Thiruvananthapuram",
    locality: "Thiruvananthapuram City",
    starting_price: 18500,
    price_per_km: 55,
    rating: 4.7,
    review_count: 64,
    is_active: true,
    cover: "/images/bus-munnar.jpg",
    amenity_ids: [
      "am-ac",
      "am-recline",
      "am-tv",
      "am-charging",
      "am-curtains",
      "am-luggage",
      "am-washroom",
      "am-fridge",
      "am-firstaid",
    ],
    created: -45,
  },
  {
    id: "bus-5",
    operator_id: "op-3",
    name: "Varkala Breeze",
    registration_display: "KL-16 ••• 2201",
    description:
      "Nimble 17-seat tempo traveller for small family trips and beach-hopping on the southern coast.",
    category: "tempo_traveller",
    capacity: 17,
    seating_configuration: "1+1 pushback",
    district: "Thiruvananthapuram",
    locality: "Varkala",
    starting_price: 5200,
    price_per_km: 24,
    rating: 4.6,
    review_count: 52,
    is_active: true,
    cover: "/images/bus-traveller.jpg",
    amenity_ids: ["am-ac", "am-pushback", "am-charging", "am-curtains", "am-luggage"],
    created: -5,
  },
  {
    id: "bus-6",
    operator_id: "op-4",
    name: "Highrange Explorer",
    registration_display: "KL-38 ••• 6612",
    description:
      "A 26-seat mini bus with an experienced ghat driver for Munnar, Vagamon and Thekkady.",
    category: "mini_bus",
    capacity: 26,
    seating_configuration: "2+1 standard",
    district: "Idukki",
    locality: "Munnar",
    starting_price: 7500,
    price_per_km: 32,
    rating: 4.5,
    review_count: 29,
    is_active: true,
    cover: "/images/bus-munnar.jpg",
    amenity_ids: ["am-ac", "am-led", "am-woofer", "am-charging", "am-luggage", "am-firstaid"],
    created: -30,
  },
  {
    id: "bus-7",
    operator_id: "op-2",
    name: "Wayanad Wanderer",
    registration_display: "KL-12 ••• 0457",
    description: "Budget-friendly non-AC 45-seater, perfect for school trips and church groups.",
    category: "non_ac",
    capacity: 45,
    seating_configuration: "3+2 standard",
    district: "Wayanad",
    locality: "Kalpetta",
    starting_price: 6800,
    price_per_km: 30,
    rating: 4.3,
    review_count: 33,
    is_active: true,
    cover: "/images/hero-bus.jpg",
    amenity_ids: ["am-woofer", "am-led", "am-mic", "am-luggage", "am-firstaid"],
    created: -90,
  },
  {
    id: "bus-8",
    operator_id: "op-1",
    name: "Vembanad Voyager",
    registration_display: "KL-05 ••• 9903",
    description: "Kottayam-based 30-seat mini coach for Kumarakom and Alappuzha backwater trips.",
    category: "mini_bus",
    capacity: 30,
    seating_configuration: "2+2 pushback",
    district: "Kottayam",
    locality: "Kumarakom",
    starting_price: 8900,
    price_per_km: 35,
    rating: 4.7,
    review_count: 18,
    is_active: false,
    cover: "/images/bus-night.jpg",
    amenity_ids: ["am-ac", "am-pushback", "am-tv", "am-woofer", "am-charging", "am-curtains"],
    created: -2,
  },
  {
    id: "bus-9",
    operator_id: "op-4",
    name: "Guruvayur Pilgrim",
    registration_display: "KL-08 ••• 5150",
    description: "Spacious 40-seater AC coach for temple circuits around Thrissur and Guruvayur.",
    category: "standard_ac",
    capacity: 40,
    seating_configuration: "2+2 standard",
    district: "Thrissur",
    locality: "Guruvayur",
    starting_price: 10500,
    price_per_km: 40,
    rating: 4.4,
    review_count: 22,
    is_active: true,
    cover: "/images/bus-night.jpg",
    amenity_ids: ["am-ac", "am-tv", "am-mic", "am-charging", "am-luggage", "am-curtains"],
    created: -15,
  },
];

export const mockBuses: Bus[] = SEEDS.map(({ cover, amenity_ids, created, ...b }, i) => ({
  ...b,
  amenities: pick(amenity_ids),
  images: images(b.id, cover),
  packages: packages(b.id, b.starting_price),
  availability: availability(b.id, i + 1),
  created_at: ts(created),
  updated_at: ts(Math.min(0, created + 3)),
}));

/* ---------- inquiries, conversations, messages, bookings ---------- */
export const mockInquiries: Inquiry[] = [
  {
    id: "inq-1",
    customer_id: "cus-1",
    operator_id: "op-1",
    bus_id: "bus-1",
    conversation_id: "conv-1",
    start_date: iso(12),
    end_date: iso(14),
    passenger_count: 42,
    budget: 38000,
    pickup_locality: "Kakkanad",
    destination: "Munnar",
    message: "Family reunion trip to Munnar, 3 days. Need good sound system.",
    status: "negotiating",
    created_at: ts(-2, 9),
  },
  {
    id: "inq-2",
    customer_id: "cus-2",
    operator_id: "op-1",
    bus_id: "bus-2",
    conversation_id: "conv-2",
    start_date: iso(20),
    end_date: iso(20),
    passenger_count: 30,
    budget: 10000,
    pickup_locality: "Edappally",
    destination: "Athirappilly",
    message: "Office day outing for 30 people.",
    status: "new",
    created_at: ts(-1, 15),
  },
  {
    id: "inq-3",
    customer_id: "cus-3",
    operator_id: "op-1",
    bus_id: "bus-1",
    conversation_id: "conv-3",
    start_date: iso(34),
    end_date: iso(38),
    passenger_count: 48,
    budget: 60000,
    pickup_locality: "Thrissur City",
    destination: "Ooty & Mysore",
    message: "College IV tour, 5 days. Students and 3 faculty.",
    status: "new",
    created_at: ts(0, 8),
  },
  {
    id: "inq-4",
    customer_id: "cus-1",
    operator_id: "op-3",
    bus_id: "bus-4",
    conversation_id: "conv-4",
    start_date: iso(45),
    end_date: iso(47),
    passenger_count: 32,
    budget: 50000,
    pickup_locality: "Kochi",
    destination: "Rameswaram",
    message: "Pilgrimage trip for our parish group.",
    status: "responded",
    created_at: ts(-5, 11),
  },
  {
    id: "inq-5",
    customer_id: "cus-4",
    operator_id: "op-1",
    bus_id: "bus-8",
    start_date: iso(8),
    end_date: iso(8),
    passenger_count: 25,
    budget: 9000,
    pickup_locality: "Kottayam Town",
    destination: "Kumarakom",
    message: "Birthday outing, half day.",
    status: "declined",
    created_at: ts(-6, 18),
  },
];

export const mockConversations: Conversation[] = [
  {
    id: "conv-1",
    customer_id: "cus-1",
    operator_id: "op-1",
    bus_id: "bus-1",
    inquiry_id: "inq-1",
    last_message_preview: "",
    last_message_at: "",
    unread_customer: 1,
    unread_operator: 0,
  },
  {
    id: "conv-2",
    customer_id: "cus-2",
    operator_id: "op-1",
    bus_id: "bus-2",
    inquiry_id: "inq-2",
    last_message_preview: "",
    last_message_at: "",
    unread_customer: 0,
    unread_operator: 1,
  },
  {
    id: "conv-3",
    customer_id: "cus-3",
    operator_id: "op-1",
    bus_id: "bus-1",
    inquiry_id: "inq-3",
    last_message_preview: "",
    last_message_at: "",
    unread_customer: 0,
    unread_operator: 1,
  },
  {
    id: "conv-4",
    customer_id: "cus-1",
    operator_id: "op-3",
    bus_id: "bus-4",
    inquiry_id: "inq-4",
    last_message_preview: "",
    last_message_at: "",
    unread_customer: 0,
    unread_operator: 0,
  },
];

const m = (
  id: string,
  conv: string,
  role: "customer" | "operator",
  sender: string,
  body: string,
  day: number,
  h: number,
  mi: number,
  extra?: Partial<Message>,
): Message => ({
  id,
  conversation_id: conv,
  sender_id: sender,
  sender_role: role,
  kind: "text",
  body,
  created_at: ts(day, h, mi),
  read: true,
  ...extra,
});

export const mockMessages: Message[] = [
  m(
    "m1",
    "conv-1",
    "customer",
    "cus-1",
    "Hi! We're planning a 3-day Munnar trip for 42 people. Is Komban Express free on those dates?",
    -2,
    9,
    5,
  ),
  m(
    "m2",
    "conv-1",
    "operator",
    "op-1",
    "Namaskaram Anjali! Yes, the bus is free. The 3-day Hill Station package is ₹39,150. Would you like any changes?",
    -2,
    9,
    40,
  ),
  m(
    "m3",
    "conv-1",
    "customer",
    "cus-1",
    "Our budget is around ₹38,000. Can you include a stop at Cheeyappara waterfalls?",
    -2,
    10,
    2,
  ),
  m("m4", "conv-1", "operator", "op-1", "Sure, here's a custom offer for you.", -1, 11, 15, {
    kind: "package_offer",
    offer: {
      package_name: "Munnar Family Special",
      price: 37500,
      duration: "3 days / 2 nights",
      included_services: [
        "Driver bata & stay",
        "Fuel up to 650 km",
        "Waterfall stops",
        "Sound & lights",
      ],
    },
    read: false,
  }),
  m(
    "m5",
    "conv-2",
    "customer",
    "cus-2",
    "Hello, need a 30-seater for an office day trip to Athirappilly.",
    -1,
    15,
    10,
  ),
  m(
    "m6",
    "conv-3",
    "customer",
    "cus-3",
    "Good morning. We need a bus for our college IV tour, 48 people, 5 days.",
    0,
    8,
    2,
  ),
  m("m7", "conv-4", "customer", "cus-1", "Do you do Rameswaram trips?", -5, 11, 0),
  m(
    "m8",
    "conv-4",
    "operator",
    "op-3",
    "Yes, regularly! The semi sleeper with washroom is ideal. 3 days would be around ₹52,000.",
    -5,
    13,
    30,
  ),
];

for (const c of mockConversations) {
  const last = mockMessages.filter((x) => x.conversation_id === c.id).at(-1);
  if (last) {
    c.last_message_preview = last.kind === "package_offer" ? "Sent a package offer" : last.body;
    c.last_message_at = last.created_at;
  }
}

export const mockBookings: Booking[] = [
  {
    id: "bk-1",
    inquiry_id: "inq-1",
    customer_id: "cus-1",
    operator_id: "op-1",
    bus_id: "bus-1",
    start_date: iso(12),
    end_date: iso(14),
    passenger_count: 42,
    agreed_price: 37500,
    status: "requested",
    created_at: ts(-1, 12),
  },
  {
    id: "bk-2",
    customer_id: "cus-2",
    operator_id: "op-1",
    bus_id: "bus-2",
    start_date: iso(5),
    end_date: iso(5),
    passenger_count: 28,
    agreed_price: 9500,
    status: "confirmed",
    created_at: ts(-9),
  },
  {
    id: "bk-3",
    customer_id: "cus-1",
    operator_id: "op-3",
    bus_id: "bus-5",
    start_date: iso(-40),
    end_date: iso(-39),
    passenger_count: 14,
    agreed_price: 9800,
    status: "completed",
    created_at: ts(-60),
  },
];

export const mockTestimonials: Testimonial[] = [
  {
    id: "t1",
    name: "Deepa Varghese",
    locality: "Kottayam",
    trip: "Family trip to Vagamon",
    quote:
      "We compared four buses side by side and chatted with the operators before deciding. No more calling ten numbers from a WhatsApp group!",
    rating: 5,
  },
  {
    id: "t2",
    name: "Arjun Krishnan",
    locality: "Thrissur",
    trip: "College IV tour",
    quote:
      "Seeing actual photos of the seats and sound system made it easy to convince our class. The operator matched our budget too.",
    rating: 5,
  },
  {
    id: "t3",
    name: "Fr. Thomas Joseph",
    locality: "Pala",
    trip: "Parish pilgrimage",
    quote:
      "The availability calendar and clear package pricing saved our committee a lot of back-and-forth.",
    rating: 4,
  },
];
