// Entity interfaces mirror the planned FastAPI Pydantic schemas (snake_case on purpose).
export type ID = string;
export type ISODate = string; // "YYYY-MM-DD"
export type ISODateTime = string;

export type UserRole = "customer" | "operator" | "admin";

export interface User {
  id: ID;
  role: UserRole;
  full_name: string;
  email: string;
  phone: string;
  avatar_url?: string;
  created_at: ISODateTime;
}

export interface Customer extends User {
  role: "customer";
  home_locality_id?: ID;
  saved_bus_ids: ID[];
}

export interface Operator {
  id: ID;
  user_id: ID;
  business_name: string;
  owner_name: string;
  description: string;
  phone: string;
  email: string;
  district: string;
  locality: string;
  logo_url?: string;
  cover_url?: string;
  years_in_service: number;
  rating: number;
  review_count: number;
  is_verified: boolean;
  created_at: ISODateTime;
}

export type LocationType = "district" | "city" | "town" | "locality";

export interface Location {
  id: ID;
  name: string;
  type: LocationType;
  district: string;
  parent_id?: ID;
  latitude?: number;
  longitude?: number;
}

export type BusCategory =
  "luxury_coach" | "semi_sleeper" | "standard_ac" | "non_ac" | "mini_bus" | "tempo_traveller";

export type ImageCategory = "exterior" | "interior" | "seating" | "entertainment" | "facilities";

export interface BusImage {
  id: ID;
  bus_id: ID;
  image_url: string;
  category: ImageCategory;
  display_order: number;
  caption?: string;
}

export interface Amenity {
  id: ID;
  name: string;
  icon: string; // key into the icon map in components/common/AmenityIcon
  description: string;
  is_custom?: boolean;
}

export interface Package {
  id: ID;
  bus_id: ID;
  name: string;
  description: string;
  duration: string; // e.g. "1 day", "3 days / 2 nights"
  duration_days: number;
  price: number;
  included_services: string[];
  additional_conditions: string[];
}

export type AvailabilityStatus =
  "available" | "unavailable" | "on_request" | "maintenance" | "booked";

export interface Availability {
  id: ID;
  bus_id: ID;
  date: ISODate;
  status: AvailabilityStatus;
  note?: string;
}

export interface Bus {
  id: ID;
  operator_id: ID;
  name: string;
  registration_display?: string;
  description: string;
  category: BusCategory;
  capacity: number;
  seating_configuration: string;
  district: string;
  locality: string;
  starting_price: number; // INR per day
  price_per_km?: number;
  amenities: Amenity[];
  images: BusImage[];
  packages: Package[];
  availability: Availability[];
  rating: number;
  review_count: number;
  is_active: boolean;
  created_at: ISODateTime;
  updated_at: ISODateTime;
}

export type InquiryStatus =
  "new" | "responded" | "negotiating" | "accepted" | "declined" | "closed";

export interface Inquiry {
  id: ID;
  customer_id: ID;
  operator_id: ID;
  bus_id: ID;
  conversation_id?: ID;
  start_date: ISODate;
  end_date: ISODate;
  passenger_count: number;
  budget: number;
  pickup_locality: string;
  destination?: string;
  message: string;
  status: InquiryStatus;
  created_at: ISODateTime;
}

export interface Conversation {
  id: ID;
  customer_id: ID;
  operator_id: ID;
  bus_id: ID;
  inquiry_id?: ID;
  last_message_preview: string;
  last_message_at: ISODateTime;
  unread_customer: number;
  unread_operator: number;
}

export type MessageKind = "text" | "package_offer" | "system";

export interface Message {
  id: ID;
  conversation_id: ID;
  sender_id: ID;
  sender_role: UserRole;
  kind: MessageKind;
  body: string;
  offer?: { package_name: string; price: number; duration: string; included_services: string[] };
  created_at: ISODateTime;
  read: boolean;
}

export type BookingStatus = "requested" | "confirmed" | "cancelled" | "completed";

export interface Booking {
  id: ID;
  inquiry_id?: ID;
  customer_id: ID;
  operator_id: ID;
  bus_id: ID;
  package_id?: ID;
  start_date: ISODate;
  end_date: ISODate;
  passenger_count: number;
  agreed_price: number;
  status: BookingStatus;
  created_at: ISODateTime;
}

export interface Testimonial {
  id: ID;
  name: string;
  locality: string;
  trip: string;
  quote: string;
  rating: number;
}

// Query / payload shapes
export type BusSort = "price_asc" | "price_desc" | "capacity" | "recent";

export interface BusSearchParams {
  q?: string;
  district?: string;
  locality?: string;
  start_date?: ISODate;
  end_date?: ISODate;
  min_budget?: number;
  max_budget?: number;
  passengers?: number;
  categories?: BusCategory[];
  amenities?: ID[];
  availability?: "any" | "available";
  sort?: BusSort;
}

export interface NewImageUpload {
  id: ID;
  category: ImageCategory;
  preview_url: string;
  file?: File; // sent as multipart/form-data to FastAPI
}

export interface BusFormValues {
  name: string;
  category: BusCategory;
  description: string;
  capacity: number;
  seating_configuration: string;
  district: string;
  locality: string;
  starting_price: number;
  registration_display: string;
  images: NewImageUpload[];
  amenity_ids: ID[];
  custom_amenities: Amenity[];
  packages: Omit<Package, "bus_id">[];
  availability: { date: ISODate; status: AvailabilityStatus }[];
}

export interface NewInquiryPayload {
  bus_id: ID;
  start_date: ISODate;
  end_date: ISODate;
  passenger_count: number;
  budget: number;
  pickup_locality: string;
  destination?: string;
  message: string;
}
