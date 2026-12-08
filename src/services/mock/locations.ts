import type { Location } from "@/types";

// Centralized Kerala locality tree: district -> cities/towns/localities.
const TREE: Record<string, { lat: number; lng: number; places: [string, Location["type"]][] }> = {
  Thiruvananthapuram: {
    lat: 8.5241,
    lng: 76.9366,
    places: [
      ["Thiruvananthapuram City", "city"],
      ["Kovalam", "town"],
      ["Varkala", "town"],
      ["Neyyattinkara", "town"],
      ["Attingal", "town"],
      ["Kazhakoottam", "locality"],
    ],
  },
  Kollam: {
    lat: 8.8932,
    lng: 76.6141,
    places: [
      ["Kollam City", "city"],
      ["Karunagappally", "town"],
      ["Punalur", "town"],
      ["Kottarakkara", "town"],
    ],
  },
  Pathanamthitta: {
    lat: 9.2648,
    lng: 76.787,
    places: [
      ["Pathanamthitta", "town"],
      ["Adoor", "town"],
      ["Thiruvalla", "town"],
      ["Ranni", "locality"],
    ],
  },
  Alappuzha: {
    lat: 9.4981,
    lng: 76.3388,
    places: [
      ["Alappuzha Town", "city"],
      ["Cherthala", "town"],
      ["Kayamkulam", "town"],
      ["Haripad", "town"],
      ["Kuttanad", "locality"],
    ],
  },
  Kottayam: {
    lat: 9.5916,
    lng: 76.5222,
    places: [
      ["Kottayam Town", "city"],
      ["Pala", "town"],
      ["Changanassery", "town"],
      ["Kumarakom", "locality"],
      ["Ettumanoor", "locality"],
    ],
  },
  Idukki: {
    lat: 9.85,
    lng: 76.97,
    places: [
      ["Thodupuzha", "town"],
      ["Munnar", "town"],
      ["Kattappana", "town"],
      ["Kumily", "town"],
      ["Adimali", "locality"],
    ],
  },
  Ernakulam: {
    lat: 9.9816,
    lng: 76.2999,
    places: [
      ["Kochi", "city"],
      ["Aluva", "town"],
      ["Angamaly", "town"],
      ["Perumbavoor", "town"],
      ["Muvattupuzha", "town"],
      ["Kakkanad", "locality"],
      ["Edappally", "locality"],
      ["Fort Kochi", "locality"],
      ["Tripunithura", "locality"],
    ],
  },
  Thrissur: {
    lat: 10.5276,
    lng: 76.2144,
    places: [
      ["Thrissur City", "city"],
      ["Guruvayur", "town"],
      ["Chalakudy", "town"],
      ["Irinjalakuda", "town"],
      ["Kunnamkulam", "town"],
    ],
  },
  Palakkad: {
    lat: 10.7867,
    lng: 76.6548,
    places: [
      ["Palakkad Town", "city"],
      ["Ottapalam", "town"],
      ["Shoranur", "town"],
      ["Mannarkkad", "town"],
    ],
  },
  Malappuram: {
    lat: 11.051,
    lng: 76.0711,
    places: [
      ["Malappuram Town", "city"],
      ["Manjeri", "town"],
      ["Perinthalmanna", "town"],
      ["Tirur", "town"],
      ["Kottakkal", "locality"],
    ],
  },
  Kozhikode: {
    lat: 11.2588,
    lng: 75.7804,
    places: [
      ["Kozhikode City", "city"],
      ["Vadakara", "town"],
      ["Koyilandy", "town"],
      ["Feroke", "locality"],
      ["Ramanattukara", "locality"],
    ],
  },
  Wayanad: {
    lat: 11.6854,
    lng: 76.132,
    places: [
      ["Kalpetta", "town"],
      ["Sulthan Bathery", "town"],
      ["Mananthavady", "town"],
      ["Vythiri", "locality"],
    ],
  },
  Kannur: {
    lat: 11.8745,
    lng: 75.3704,
    places: [
      ["Kannur City", "city"],
      ["Thalassery", "town"],
      ["Payyanur", "town"],
      ["Taliparamba", "town"],
    ],
  },
  Kasaragod: {
    lat: 12.4996,
    lng: 74.9869,
    places: [
      ["Kasaragod Town", "city"],
      ["Kanhangad", "town"],
      ["Nileshwar", "town"],
      ["Bekal", "locality"],
    ],
  },
};

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export const mockLocations: Location[] = Object.entries(TREE).flatMap(([district, d]) => {
  const districtId = `dist-${slug(district)}`;
  return [
    {
      id: districtId,
      name: district,
      type: "district" as const,
      district,
      latitude: d.lat,
      longitude: d.lng,
    },
    ...d.places.map(([name, type], i) => ({
      id: `loc-${slug(name)}`,
      name,
      type,
      district,
      parent_id: districtId,
      latitude: d.lat + (i - 2) * 0.03,
      longitude: d.lng + (i - 2) * 0.03,
    })),
  ];
});

export const KERALA_DISTRICTS = Object.keys(TREE);

export const POPULAR_DESTINATIONS = [
  {
    name: "Munnar",
    district: "Idukki",
    tagline: "Tea hills & misty valleys",
    image: "/images/bus-munnar.jpg",
  },
  {
    name: "Alappuzha",
    district: "Alappuzha",
    tagline: "Backwaters & houseboats",
    image: "/images/hero-bus.jpg",
  },
  {
    name: "Varkala",
    district: "Thiruvananthapuram",
    tagline: "Cliffside beaches",
    image: "/images/bus-traveller.jpg",
  },
  {
    name: "Guruvayur",
    district: "Thrissur",
    tagline: "Temple pilgrimages",
    image: "/images/bus-night.jpg",
  },
  {
    name: "Wayanad",
    district: "Wayanad",
    tagline: "Forests & waterfalls",
    image: "/images/bus-munnar.jpg",
  },
  {
    name: "Kochi",
    district: "Ernakulam",
    tagline: "Heritage & harbour",
    image: "/images/bus-night.jpg",
  },
];
