import {
  customerRegisterSchema,
  operatorRegisterSchema,
  loginSchema,
  customerProfileSchema,
} from "@/auth/authSchemas";
import { USE_MOCK } from "@/constants/config";
import {
  AuthError,
  type AuthResponse,
  type AuthRole,
  type AuthUser,
  type CustomerRegisterRequest,
  type CustomerUser,
  type LoginRequest,
  type OperatorRegisterRequest,
  type OperatorUser,
} from "@/auth/authTypes";
import type { Customer } from "@/types";
import { mockAuthStore } from "../mock/authStore";
import { ApiError, apiClient, mockDelay, tokenStore } from "./client";

const GUEST: Customer = {
  id: "guest",
  role: "customer",
  full_name: "Guest",
  email: "",
  phone: "",
  created_at: "",
  saved_bus_ids: [],
};

/** POSTs to a FastAPI auth endpoint, stores the bearer token and returns the user. */
async function authRequest<U extends AuthUser>(path: string, body: unknown): Promise<U> {
  try {
    const res = await apiClient.post<AuthResponse<U>>(path, body);
    tokenStore.set(res.access_token);
    return res.user;
  } catch (err) {
    if (err instanceof ApiError) {
      if (err.status === 401)
        throw new AuthError("invalid_credentials", "Incorrect email or password.");
      if (err.status === 403)
        throw new AuthError("wrong_role", "This account cannot sign in here. Try the other login.");
      if (err.status === 409)
        throw new AuthError("email_taken", "An account with this email already exists.");
    }
    throw new AuthError("unknown", "We could not reach the server. Please try again.");
  }
}
async function mockSignIn<U extends AuthUser>(user: Promise<U>): Promise<U> {
  const signedIn = await user;
  mockAuthStore.setSession(signedIn.id);
  return mockDelay(signedIn);
}

export const authService = {
  registerCustomer: async (req: CustomerRegisterRequest): Promise<CustomerUser> => {
    const data = customerRegisterSchema.parse({ ...req, confirm_password: req.password });
    return USE_MOCK
      ? mockAuthStore.createCustomer(data)
      : authRequest("/auth/customers/register", data);
  },
  registerOperator: async (req: OperatorRegisterRequest): Promise<OperatorUser> => {
    const data = operatorRegisterSchema.parse({ ...req, confirm_password: req.password });
    return USE_MOCK
      ? mockAuthStore.createOperator(data)
      : authRequest("/auth/operators/register", data);
  },
  loginCustomer: async (req: LoginRequest): Promise<AuthUser> => {
    const data = loginSchema.parse(req);
    return USE_MOCK
      ? mockSignIn(mockAuthStore.login("customer", data))
      : authRequest("/auth/customers/login", data);
  },
  loginOperator: async (req: LoginRequest): Promise<AuthUser> => {
    const data = loginSchema.parse(req);
    return USE_MOCK
      ? mockSignIn(mockAuthStore.login("operator", data))
      : authRequest("/auth/operators/login", data);
  },
  logout: async (): Promise<void> => {
    tokenStore.set(null);
    mockAuthStore.setSession(null);
  },
  /** GET /auth/me once FastAPI exists; the demo reads the session kept in this browser. */
  getCurrentUser: async (): Promise<AuthUser | null> => {
    if (USE_MOCK) return mockAuthStore.sessionUser();
    if (!tokenStore.get()) return null;
    try {
      return await apiClient.get<AuthUser>("/auth/me");
    } catch {
      tokenStore.set(null);
      return null;
    }
  },
  demoCredentials: (role: AuthRole): LoginRequest | null =>
    USE_MOCK ? mockAuthStore.demoCredentials(role) : null,

  /** Customer profile with saved buses; visitors and operators get an empty guest profile. */
  me: async (): Promise<Customer> => {
    if (USE_MOCK) return mockDelay(mockAuthStore.sessionCustomer() ?? GUEST, 0);
    if (!tokenStore.get()) return GUEST;
    return apiClient.get<Customer>("/customers/me").catch(() => GUEST);
  },
  updateProfile: async (
    patch: Partial<Pick<Customer, "full_name" | "email" | "phone">>,
  ): Promise<Customer> => {
    const validated = customerProfileSchema.partial().parse(patch);
    patch = {
      ...(validated.full_name !== undefined ? { full_name: validated.full_name } : {}),
      ...(validated.email !== undefined ? { email: validated.email } : {}),
      ...(validated.phone !== undefined ? { phone: validated.phone } : {}),
    };
    if (!USE_MOCK) return apiClient.patch("/customers/me", patch);
    return mockDelay(mockAuthStore.updateCustomer(patch) ?? GUEST);
  },
  toggleSavedBus: async (busId: string): Promise<string[]> => {
    if (!USE_MOCK) return apiClient.post(`/customers/me/saved-buses/${busId}/toggle`);
    return mockDelay(mockAuthStore.toggleSavedBus(busId), 0);
  },
};
