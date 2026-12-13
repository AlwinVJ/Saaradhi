import { beforeEach, describe, expect, it } from "vitest";
import { authService } from "@/services/api/authService";
import { mockAuthStore } from "@/services/mock/authStore";
import { requireRole, redirectIfAuthenticated } from "@/auth/guards";
import { customerRegisterSchema, operatorRegisterSchema, loginSchema } from "@/auth/authSchemas";
const customer = {
  full_name: "Test Customer",
  email: "test-customer@example.test",
  phone: "9876543210",
  password: "TestPass123",
};
const operator = {
  business_name: "Test Coaches",
  contact_name: "Test Operator",
  email: "test-operator@example.test",
  phone: "9876543210",
  district: "Ernakulam",
  password: "TestPass123",
};
beforeEach(() => localStorage.clear());
describe("Frontend authentication", () => {
  it("registers and logs in a customer with their own profile", async () => {
    const user = await authService.registerCustomer(customer);
    expect(user.role).toBe("customer");
    expect(await authService.getCurrentUser()).toBeNull();
    const login = await authService.loginCustomer(customer);
    expect(login.id).toBe(user.id);
    expect((await authService.me()).full_name).toBe("Test Customer");
  });
  it("registers and logs in an operator with their own business", async () => {
    const user = await authService.registerOperator(operator);
    const login = await authService.loginOperator(operator);
    expect(login).toMatchObject({
      id: user.id,
      role: "operator",
      business_name: "Test Coaches",
      district: "Ernakulam",
    });
  });
  it("restores customer sessions from browser storage", async () => {
    const user = await authService.registerCustomer(customer);
    await authService.loginCustomer(customer);
    expect(mockAuthStore.sessionUser()?.id).toBe(user.id);
  });
  it("restores operator sessions from browser storage", async () => {
    const user = await authService.registerOperator(operator);
    await authService.loginOperator(operator);
    expect(mockAuthStore.sessionUser()?.id).toBe(user.id);
  });
  it("clears sessions on logout", async () => {
    await authService.registerCustomer(customer);
    await authService.loginCustomer(customer);
    await authService.logout();
    expect(await authService.getCurrentUser()).toBeNull();
  });
  it("rejects incorrect passwords", async () => {
    await authService.registerCustomer(customer);
    await expect(
      authService.loginCustomer({ ...customer, password: "WrongPass123" }),
    ).rejects.toMatchObject({ code: "invalid_credentials" });
    expect(await authService.getCurrentUser()).toBeNull();
  });
  it("rejects duplicate emails regardless of case", async () => {
    await authService.registerCustomer(customer);
    await expect(
      authService.registerOperator({ ...operator, email: customer.email.toUpperCase() }),
    ).rejects.toMatchObject({ code: "email_taken" });
  });
  it("rejects login through the other role", async () => {
    await authService.registerOperator(operator);
    await expect(authService.loginCustomer(operator)).rejects.toMatchObject({ code: "wrong_role" });
  });
  it("isolates saved buses across customer accounts", async () => {
    await authService.registerCustomer(customer);
    await authService.loginCustomer(customer);
    await authService.toggleSavedBus("bus-1");
    await authService.logout();
    await authService.registerCustomer({ ...customer, email: "second@example.test" });
    await authService.loginCustomer({ ...customer, email: "second@example.test" });
    expect((await authService.me()).saved_bus_ids).toEqual([]);
  });
  it("ignores invalid stored sessions", async () => {
    localStorage.setItem("saaradhi_demo_session", "invalid-id");
    expect(await authService.getCurrentUser()).toBeNull();
    expect(localStorage.getItem("saaradhi_demo_session")).toBeNull();
  });
  it("ignores corrupted stored accounts", async () => {
    localStorage.setItem("saaradhi_demo_users", "{bad json");
    localStorage.setItem("saaradhi_demo_session", "bad");
    expect(await authService.getCurrentUser()).toBeNull();
  });
  it("persists customer profile changes and still accepts the original password after email change", async () => {
    await authService.registerCustomer(customer);
    await authService.loginCustomer(customer);
    await authService.updateProfile({ email: "changed@example.test", full_name: "Changed Name" });
    await authService.logout();
    expect(
      await authService.loginCustomer({ ...customer, email: "changed@example.test" }),
    ).toMatchObject({ full_name: "Changed Name" });
  });
  it("keeps passwords out of plain account records", async () => {
    await authService.registerCustomer(customer);
    expect(localStorage.getItem("saaradhi_demo_users")).not.toContain(customer.password);
  });
});
describe("Role redirects", () => {
  it("redirects signed-out customers to customer login", async () => {
    await expect(requireRole("customer")).rejects.toMatchObject({
      options: { to: "/login/customer" },
    });
  });
  it("redirects signed-out operators to operator login", async () => {
    await expect(requireRole("operator")).rejects.toMatchObject({
      options: { to: "/login/operator" },
    });
  });
  it("redirects customers away from operator pages to their dashboard", async () => {
    await authService.registerCustomer(customer);
    await authService.loginCustomer(customer);
    await expect(requireRole("operator")).rejects.toMatchObject({
      options: { to: "/customer/profile" },
    });
  });
  it("redirects operators away from customer pages to their dashboard", async () => {
    await authService.registerOperator(operator);
    await authService.loginOperator(operator);
    await expect(requireRole("customer")).rejects.toMatchObject({
      options: { to: "/operator/dashboard" },
    });
  });
  it("allows each signed-in user to open their own role", async () => {
    await authService.registerCustomer(customer);
    await authService.loginCustomer(customer);
    expect((await requireRole("customer")).user.role).toBe("customer");
  });
  it("redirects signed-in users away from login", async () => {
    await authService.registerOperator(operator);
    await authService.loginOperator(operator);
    await expect(redirectIfAuthenticated()).rejects.toMatchObject({
      options: { to: "/operator/dashboard" },
    });
  });
});
describe("Registration and login validation", () => {
  it("rejects empty login submissions", () => {
    expect(loginSchema.safeParse({ email: "", password: "" }).success).toBe(false);
  });
  it("rejects invalid email format", () => {
    expect(
      customerRegisterSchema.safeParse({
        ...customer,
        email: "not-email",
        confirm_password: customer.password,
      }).success,
    ).toBe(false);
  });
  it("rejects mismatched customer passwords", () => {
    expect(
      customerRegisterSchema.safeParse({ ...customer, confirm_password: "Mismatch123" }).success,
    ).toBe(false);
  });
  it("rejects mismatched operator passwords", () => {
    expect(
      operatorRegisterSchema.safeParse({ ...operator, confirm_password: "Mismatch123" }).success,
    ).toBe(false);
  });
  it("requires the operator registration fields", () => {
    expect(
      operatorRegisterSchema.safeParse({
        ...operator,
        business_name: "",
        contact_name: "",
        district: "",
        confirm_password: operator.password,
      }).success,
    ).toBe(false);
  });
  it("only accepts Kerala districts", () => {
    expect(
      operatorRegisterSchema.safeParse({
        ...operator,
        district: "Mumbai",
        confirm_password: operator.password,
      }).success,
    ).toBe(false);
  });
});
