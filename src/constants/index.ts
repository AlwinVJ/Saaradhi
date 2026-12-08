import type { AvailabilityStatus, BusCategory, ImageCategory, InquiryStatus } from "@/types";

export const BUS_CATEGORIES: { value: BusCategory; label: string; blurb: string }[] = [
  { value: "luxury_coach", label: "Luxury Coach", blurb: "Pushback seats, premium sound" },
  { value: "semi_sleeper", label: "Semi Sleeper", blurb: "Long-distance comfort" },
  { value: "standard_ac", label: "Standard AC", blurb: "Reliable family trips" },
  { value: "non_ac", label: "Non-AC Tourist", blurb: "Budget-friendly groups" },
  { value: "mini_bus", label: "Mini Bus", blurb: "20–30 seat groups" },
  { value: "tempo_traveller", label: "Tempo Traveller", blurb: "Small groups, hill roads" },
];

export const categoryLabel = (c: BusCategory) =>
  BUS_CATEGORIES.find((x) => x.value === c)?.label ?? c;

export const IMAGE_CATEGORIES: { value: ImageCategory; label: string }[] = [
  { value: "exterior", label: "Exterior" },
  { value: "interior", label: "Interior" },
  { value: "seating", label: "Seating" },
  { value: "entertainment", label: "Entertainment" },
  { value: "facilities", label: "Facilities" },
];

export const AVAILABILITY_META: Record<AvailabilityStatus, { label: string; dot: string }> = {
  available: { label: "Available", dot: "bg-success" },
  on_request: { label: "Needs confirmation", dot: "bg-warning" },
  unavailable: { label: "Unavailable", dot: "bg-destructive" },
  booked: { label: "Booked", dot: "bg-destructive" },
  maintenance: { label: "Maintenance", dot: "bg-muted-foreground" },
};

export const INQUIRY_STATUS_LABEL: Record<InquiryStatus, string> = {
  new: "New",
  responded: "Responded",
  negotiating: "Negotiating",
  accepted: "Accepted",
  declined: "Declined",
  closed: "Closed",
};
