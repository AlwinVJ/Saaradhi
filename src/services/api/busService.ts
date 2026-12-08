import { USE_MOCK } from "@/constants/config";
import type { Amenity, Bus, BusFormValues, BusSearchParams } from "@/types";
import { filterBuses } from "@/utils/filterBuses";
import { tempId } from "@/utils/format";
import { mockAmenities } from "../mock/amenities";
import { mockBuses, mockOperators } from "../mock/data";
import { apiClient, mockDelay } from "./client";

/** Builds the multipart body a FastAPI `UploadFile` endpoint expects. */
export function toBusFormData(v: BusFormValues): FormData {
  const fd = new FormData();
  const { images, ...rest } = v;
  fd.append(
    "payload",
    JSON.stringify({
      ...rest,
      images: images
        .filter((i) => !i.file)
        .map((i) => ({ id: i.id, category: i.category, image_url: i.preview_url })),
    }),
  );
  images.forEach((img) => {
    if (img.file) {
      fd.append("files", img.file);
      fd.append("file_categories", img.category);
    }
  });
  return fd;
}

function fromForm(v: BusFormValues, base: Partial<Bus> & { id: string; operator_id: string }): Bus {
  const now = new Date().toISOString();
  return {
    rating: 0,
    review_count: 0,
    is_active: true,
    created_at: now,
    ...base,
    name: v.name,
    category: v.category,
    description: v.description,
    capacity: v.capacity,
    seating_configuration: v.seating_configuration,
    district: v.district,
    locality: v.locality,
    starting_price: v.starting_price,
    registration_display: v.registration_display,
    amenities: [
      ...mockAmenities.filter((a) => v.amenity_ids.includes(a.id)),
      ...v.custom_amenities,
    ],
    images: v.images.map((img, i) => ({
      id: img.id,
      bus_id: base.id,
      image_url: img.preview_url,
      category: img.category,
      display_order: i,
    })),
    packages: v.packages.map((p) => ({ ...p, bus_id: base.id })),
    availability: v.availability.map((a) => ({
      id: `${base.id}-${a.date}`,
      bus_id: base.id,
      ...a,
    })),
    updated_at: now,
  };
}

export const busService = {
  search: (params: BusSearchParams): Promise<Bus[]> =>
    USE_MOCK
      ? mockDelay(
          filterBuses(
            mockBuses.filter((b) => b.is_active),
            params,
            Object.fromEntries(mockOperators.map((o) => [o.id, o.business_name])),
          ),
        )
      : apiClient.get("/buses", {
          ...params,
          categories: params.categories,
          amenities: params.amenities,
        }),
  list: (): Promise<Bus[]> =>
    USE_MOCK ? mockDelay(mockBuses.filter((b) => b.is_active)) : apiClient.get("/buses"),
  get: async (id: string): Promise<Bus | null> => {
    if (!USE_MOCK) return apiClient.get(`/buses/${id}`);
    return mockDelay(mockBuses.find((b) => b.id === id) ?? null);
  },
  getMany: (ids: string[]): Promise<Bus[]> =>
    USE_MOCK
      ? mockDelay(mockBuses.filter((b) => ids.includes(b.id)))
      : apiClient.get("/buses", { ids }),
  byOperator: (operatorId: string): Promise<Bus[]> =>
    USE_MOCK
      ? mockDelay(mockBuses.filter((b) => b.operator_id === operatorId))
      : apiClient.get(`/operators/${operatorId}/buses`),
  amenities: (): Promise<Amenity[]> =>
    USE_MOCK ? mockDelay(mockAmenities, 0) : apiClient.get("/amenities"),

  create: async (operatorId: string, v: BusFormValues): Promise<Bus> => {
    if (!USE_MOCK) return apiClient.post("/buses", toBusFormData(v));
    const bus = fromForm(v, { id: tempId("bus"), operator_id: operatorId });
    mockBuses.unshift(bus);
    return mockDelay(bus);
  },
  update: async (id: string, v: BusFormValues): Promise<Bus> => {
    if (!USE_MOCK) return apiClient.put(`/buses/${id}`, toBusFormData(v));
    const idx = mockBuses.findIndex((b) => b.id === id);
    const existing = mockBuses[idx];
    if (!existing) throw new Error("Bus not found");
    const bus = fromForm(v, existing);
    mockBuses[idx] = bus;
    return mockDelay(bus);
  },
  setActive: async (id: string, is_active: boolean): Promise<void> => {
    if (!USE_MOCK) return apiClient.patch(`/buses/${id}`, { is_active });
    const bus = mockBuses.find((b) => b.id === id);
    if (bus) {
      bus.is_active = is_active;
      bus.updated_at = new Date().toISOString();
    }
    return mockDelay(undefined);
  },
  remove: async (id: string): Promise<void> => {
    if (!USE_MOCK) return apiClient.delete(`/buses/${id}`);
    const idx = mockBuses.findIndex((b) => b.id === id);
    if (idx >= 0) mockBuses.splice(idx, 1);
    return mockDelay(undefined);
  },
};
