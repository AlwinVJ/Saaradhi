import type { Amenity } from "@/types";

export const mockAmenities: Amenity[] = [
  {
    id: "am-ac",
    name: "Air Conditioning",
    icon: "snowflake",
    description: "Full-cabin climate control",
  },
  {
    id: "am-woofer",
    name: "Woofer / Sound System",
    icon: "speaker",
    description: "High-output speakers and subwoofer",
  },
  {
    id: "am-led",
    name: "LED Lighting",
    icon: "lightbulb",
    description: "Ambient LED cabin lighting",
  },
  {
    id: "am-disco",
    name: "Disco Lighting",
    icon: "sparkles",
    description: "Party lights and lasers",
  },
  {
    id: "am-pushback",
    name: "Pushback Seats",
    icon: "armchair",
    description: "Adjustable pushback seating",
  },
  {
    id: "am-recline",
    name: "Reclining Seats",
    icon: "sofa",
    description: "Deep recline for long trips",
  },
  { id: "am-tv", name: "Television", icon: "tv", description: "LED TV with media player" },
  { id: "am-mic", name: "Microphone", icon: "mic", description: "Wireless microphone" },
  {
    id: "am-karaoke",
    name: "Karaoke",
    icon: "music",
    description: "Karaoke system with song library",
  },
  {
    id: "am-charging",
    name: "Charging Ports",
    icon: "plug",
    description: "USB charging at every row",
  },
  { id: "am-curtains", name: "Curtains", icon: "panels", description: "Window curtains" },
  {
    id: "am-luggage",
    name: "Luggage Storage",
    icon: "luggage",
    description: "Under-floor luggage bay",
  },
  {
    id: "am-fridge",
    name: "Refrigerator",
    icon: "refrigerator",
    description: "On-board mini fridge",
  },
  { id: "am-washroom", name: "Washroom", icon: "bath", description: "On-board washroom" },
  { id: "am-wifi", name: "Wi-Fi", icon: "wifi", description: "Mobile hotspot Wi-Fi" },
  { id: "am-firstaid", name: "First Aid Kit", icon: "cross", description: "Stocked first aid kit" },
];

export const amenityById = (id: string) => mockAmenities.find((a) => a.id === id);
