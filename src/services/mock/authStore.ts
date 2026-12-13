import { z } from "zod";
import {
  AuthError,
  type AuthRole,
  type AuthUser,
  type CustomerRegisterRequest,
  type CustomerUser,
  type LoginRequest,
  type OperatorRegisterRequest,
  type OperatorUser,
} from "@/auth/authTypes";
import type { Customer, Operator } from "@/types";
import {
  CURRENT_OPERATOR_ID,
  customerName as seedCustomerName,
  mockCustomer,
  mockOperators,
} from "./data";

/**
 * Demo-only account store kept in this browser's localStorage.
 * Not security: anyone with the browser can read or edit it. FastAPI replaces it.
 */
const USERS_KEY = "saaradhi_demo_users";
const SESSION_KEY = "saaradhi_demo_session";
const DEMO_PASSWORD = "demo1234";

interface StoredAccount {
  password_digest: string;
  customer?: Customer | undefined;
  operator?: Operator | undefined;
}

const storage = () => {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
};
const normalize = (email: string) => email.trim().toLowerCase();
const newId = (prefix: string) => `${prefix}-${crypto.randomUUID().slice(0, 8)}`;

const customerUser = (c: Customer): CustomerUser => ({
  id: c.id,
  role: "customer",
  full_name: c.full_name,
  email: c.email,
  phone: c.phone,
  created_at: c.created_at,
});
const operatorUser = (o: Operator): OperatorUser => ({
  id: o.user_id,
  role: "operator",
  full_name: o.owner_name,
  email: o.email,
  phone: o.phone,
  created_at: o.created_at,
  operator_id: o.id,
  business_name: o.business_name,
  district: o.district,
});
const toUser = (a: StoredAccount): AuthUser | null =>
  a.operator ? operatorUser(a.operator) : a.customer ? customerUser(a.customer) : null;

/** The sample traveller and operator, so the demo dashboards have data to show. */
function seedAccounts(): StoredAccount[] {
  const operator = mockOperators.find((o) => o.id === CURRENT_OPERATOR_ID);
  return [
    { password_digest: "", customer: mockCustomer },
    ...(operator ? [{ password_digest: "", operator }] : []),
  ];
}

const baseProfile = {
  id: z.string().min(1),
  full_name: z.string(),
  email: z.string().email(),
  phone: z.string(),
  created_at: z.string(),
};
const accountSchema = z
  .object({
    password_digest: z.string().regex(/^[a-f0-9]{64}$/),
    customer: z
      .object({
        ...baseProfile,
        role: z.literal("customer"),
        saved_bus_ids: z.array(z.string()),
        home_locality_id: z.string().optional(),
      })
      .optional(),
    operator: z
      .object({
        id: z.string().min(1),
        user_id: z.string().min(1),
        business_name: z.string(),
        owner_name: z.string(),
        description: z.string(),
        email: z.string().email(),
        phone: z.string(),
        district: z.string(),
        locality: z.string(),
        years_in_service: z.number(),
        rating: z.number(),
        review_count: z.number(),
        is_verified: z.boolean(),
        created_at: z.string(),
      })
      .optional(),
  })
  .refine((a) => Boolean(a.customer) !== Boolean(a.operator));
function isStoredAccount(value: unknown): value is StoredAccount {
  return accountSchema.safeParse(value).success;
}
function readAccounts(): StoredAccount[] {
  try {
    const parsed: unknown = JSON.parse(storage()?.getItem(USERS_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter(isStoredAccount) : [];
  } catch {
    return [];
  }
}
const writeAccounts = (list: StoredAccount[]) => {
  const store = storage();
  if (!store) throw new Error("Browser storage is unavailable. Enable it to use demo accounts.");
  store.setItem(USERS_KEY, JSON.stringify(list));
};
const allAccounts = () => [...seedAccounts(), ...readAccounts()];
const byUserId = (id: string) => (a: StoredAccount) => toUser(a)?.id === id;

/** Registered operators join the in-memory directory so their workspace and listings resolve. */
function syncOperator(operator: Operator) {
  const i = mockOperators.findIndex((o) => o.id === operator.id);
  if (i >= 0) mockOperators[i] = operator;
  else mockOperators.push(operator);
}

async function digest(password: string) {
  const bytes = new TextEncoder().encode(password);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Applies a change to the signed-in account, wherever it is kept. */
function mutate(userId: string, change: (a: StoredAccount) => void) {
  const seed = seedAccounts().find(byUserId(userId));
  if (seed) return change(seed);
  const list = readAccounts();
  const account = list.find(byUserId(userId));
  if (!account) return;
  change(account);
  writeAccounts(list);
  if (account.operator) syncOperator(account.operator);
}

function assertEmailFree(email: string, exceptId?: string) {
  if (
    allAccounts().some(
      (a) => normalize(toUser(a)?.email ?? "") === normalize(email) && toUser(a)?.id !== exceptId,
    )
  )
    throw new AuthError(
      "email_taken",
      "An account with this email already exists. Try logging in instead.",
    );
}
async function addAccount(
  email: string,
  password: string,
  profile: Omit<StoredAccount, "password_digest">,
) {
  writeAccounts([...readAccounts(), { password_digest: await digest(password), ...profile }]);
}
const sessionId = () => storage()?.getItem(SESSION_KEY) ?? null;

export const mockAuthStore = {
  setSession(userId: string | null) {
    if (userId) storage()?.setItem(SESSION_KEY, userId);
    else storage()?.removeItem(SESSION_KEY);
  },
  /** Restores the signed-in user; missing or invalid session data signs the visitor out. */
  sessionUser(): AuthUser | null {
    const id = sessionId();
    if (!id) return null;
    const account = allAccounts().find(byUserId(id));
    const user = account ? toUser(account) : null;
    if (!account || !user) {
      this.setSession(null);
      return null;
    }
    if (account.operator) syncOperator(account.operator);
    return user;
  },
  sessionCustomer(): Customer | null {
    const id = sessionId();
    return (id && allAccounts().find(byUserId(id))?.customer) || null;
  },
  async createCustomer(req: CustomerRegisterRequest): Promise<CustomerUser> {
    assertEmailFree(req.email);
    const customer: Customer = {
      id: newId("cus"),
      role: "customer",
      full_name: req.full_name.trim(),
      email: normalize(req.email),
      phone: req.phone.trim(),
      created_at: new Date().toISOString(),
      saved_bus_ids: [],
    };
    await addAccount(req.email, req.password, { customer });
    return customerUser(customer);
  },
  async createOperator(req: OperatorRegisterRequest): Promise<OperatorUser> {
    assertEmailFree(req.email);
    const business_name = req.business_name.trim();
    const operator: Operator = {
      id: newId("op"),
      user_id: newId("usr"),
      business_name,
      owner_name: req.contact_name.trim(),
      description: `${business_name} is a tourist bus operator based in ${req.district}.`,
      phone: req.phone.trim(),
      email: normalize(req.email),
      district: req.district,
      locality: req.district,
      years_in_service: 0,
      rating: 0,
      review_count: 0,
      is_verified: false,
      created_at: new Date().toISOString(),
    };
    await addAccount(req.email, req.password, { operator });
    syncOperator(operator);
    return operatorUser(operator);
  },
  async login(role: AuthRole, req: LoginRequest): Promise<AuthUser> {
    const account = allAccounts().find(
      (a) => normalize(toUser(a)?.email ?? "") === normalize(req.email),
    );
    const user = account ? toUser(account) : null;
    if (!account || !user)
      throw new AuthError(
        "invalid_credentials",
        "No account found for this email. Check the address or register first.",
      );
    if (user.role !== role)
      throw new AuthError(
        "wrong_role",
        role === "customer"
          ? "This email belongs to a bus operator account. Use the bus operator login instead."
          : "This email belongs to a customer account. Use the customer login instead.",
      );
    const matches = account.password_digest
      ? account.password_digest === (await digest(req.password))
      : req.password === DEMO_PASSWORD;
    if (!matches)
      throw new AuthError("invalid_credentials", "Incorrect password. Please try again.");
    this.setSession(user.id);
    if (account.operator) syncOperator(account.operator);
    return user;
  },
  updateCustomer(patch: Partial<Pick<Customer, "full_name" | "email" | "phone">>): Customer | null {
    const id = sessionId();
    if (patch.email) assertEmailFree(patch.email, id ?? undefined);
    if (id)
      mutate(
        id,
        (a) =>
          a.customer &&
          Object.assign(a.customer, {
            ...patch,
            ...(patch.email ? { email: normalize(patch.email) } : {}),
          }),
      );
    return this.sessionCustomer();
  },
  toggleSavedBus(busId: string): string[] {
    const id = sessionId();
    if (id)
      mutate(id, (a) => {
        const saved = a.customer?.saved_bus_ids;
        if (!saved) return;
        const i = saved.indexOf(busId);
        if (i >= 0) saved.splice(i, 1);
        else saved.push(busId);
      });
    return this.sessionCustomer()?.saved_bus_ids ?? [];
  },
  /** Sample sign-in shown on the login pages while the demo store is in use. */
  demoCredentials(role: AuthRole): LoginRequest | null {
    const user = seedAccounts()
      .map(toUser)
      .find((u) => u?.role === role);
    return user ? { email: user.email, password: DEMO_PASSWORD } : null;
  },
};

export const customerName = (id: string) =>
  readAccounts().find((a) => a.customer?.id === id)?.customer?.full_name ?? seedCustomerName(id);
