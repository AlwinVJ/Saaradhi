import { USE_MOCK } from "@/constants/config";
import type { Customer, UserRole } from "@/types";
import { CURRENT_OPERATOR_ID, mockCustomer } from "../mock/data";
import { apiClient, mockDelay, tokenStore } from "./client";

export interface Session {
  role: UserRole;
  user_id: string;
  operator_id?: string;
}

export const authService = {
  /** POST /auth/login (OAuth2 password flow) once FastAPI exists. */
  login: async (email: string, password: string): Promise<Session> => {
    if (!USE_MOCK) {
      const res = await apiClient.post<{ access_token: string; session: Session }>("/auth/login", {
        email,
        password,
      });
      tokenStore.set(res.access_token);
      return res.session;
    }
    return mockDelay({ role: "customer", user_id: mockCustomer.id });
  },
  logout: () => tokenStore.set(null),
  me: (): Promise<Customer> => (USE_MOCK ? mockDelay(mockCustomer, 0) : apiClient.get("/auth/me")),
  updateProfile: async (
    patch: Partial<Pick<Customer, "full_name" | "email" | "phone">>,
  ): Promise<Customer> => {
    if (!USE_MOCK) return apiClient.patch("/auth/me", patch);
    Object.assign(mockCustomer, patch);
    return mockDelay(mockCustomer);
  },
  toggleSavedBus: async (busId: string): Promise<string[]> => {
    if (!USE_MOCK) return apiClient.post(`/customers/me/saved-buses/${busId}/toggle`);
    const s = mockCustomer.saved_bus_ids;
    const i = s.indexOf(busId);
    if (i >= 0) s.splice(i, 1);
    else s.push(busId);
    return mockDelay(s, 0);
  },
  mockSession: (role: UserRole): Session =>
    role === "operator"
      ? { role, user_id: "usr-op-1", operator_id: CURRENT_OPERATOR_ID }
      : { role, user_id: mockCustomer.id },
};
