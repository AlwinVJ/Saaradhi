import { USE_MOCK } from "@/constants/config";
import type { Location } from "@/types";
import { mockLocations } from "../mock/locations";
import { apiClient, mockDelay } from "./client";

export const locationService = {
  list: (): Promise<Location[]> =>
    USE_MOCK ? mockDelay(mockLocations, 0) : apiClient.get("/locations"),
  /** Placeholder for future geolocation search: GET /locations/nearby?lat&lng&radius_km */
  nearby: (lat: number, lng: number, radius_km = 25): Promise<Location[]> =>
    USE_MOCK
      ? mockDelay(
          mockLocations.filter(
            (l) =>
              l.latitude !== undefined &&
              l.longitude !== undefined &&
              Math.hypot(l.latitude - lat, l.longitude - lng) * 111 <= radius_km,
          ),
        )
      : apiClient.get("/locations/nearby", { lat, lng, radius_km }),
};
