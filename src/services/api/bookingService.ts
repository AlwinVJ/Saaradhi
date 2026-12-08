import { USE_MOCK } from "@/constants/config";
import type { Booking } from "@/types";
import { mockBookings } from "../mock/data";
import { apiClient, mockDelay } from "./client";

export const bookingService = {
  forCustomer: (customerId: string): Promise<Booking[]> =>
    USE_MOCK
      ? mockDelay(mockBookings.filter((b) => b.customer_id === customerId))
      : apiClient.get("/customers/me/bookings"),
  forOperator: (operatorId: string): Promise<Booking[]> =>
    USE_MOCK
      ? mockDelay(mockBookings.filter((b) => b.operator_id === operatorId))
      : apiClient.get("/operators/me/bookings"),
};
