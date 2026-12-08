import { USE_MOCK } from "@/constants/config";
import type { Availability, AvailabilityStatus } from "@/types";
import { mockBuses } from "../mock/data";
import { apiClient, mockDelay } from "./client";

export const availabilityService = {
  forBus: (busId: string): Promise<Availability[]> =>
    USE_MOCK
      ? mockDelay(mockBuses.find((b) => b.id === busId)?.availability ?? [])
      : apiClient.get(`/buses/${busId}/availability`),
  setDates: async (
    busId: string,
    dates: string[],
    status: AvailabilityStatus,
  ): Promise<Availability[]> => {
    if (!USE_MOCK) return apiClient.put(`/buses/${busId}/availability`, { dates, status });
    const bus = mockBuses.find((b) => b.id === busId);
    if (!bus) return [];
    for (const date of dates) {
      const rec = bus.availability.find((a) => a.date === date);
      if (rec) rec.status = status;
      else bus.availability.push({ id: `${busId}-${date}`, bus_id: busId, date, status });
    }
    return mockDelay(bus.availability);
  },
};
