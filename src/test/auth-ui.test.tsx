import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AuthProvider } from "@/auth/AuthProvider";
import { AuthForm } from "@/components/auth/AuthForm";

function renderAuthRoute(initialPath: string) {
  const queryClient = new QueryClient();
  const rootRoute = createRootRoute({
    component: () => (
      <AuthProvider>
        <Outlet />
      </AuthProvider>
    ),
  });
  const customerLogin = createRoute({
    getParentRoute: () => rootRoute,
    path: "/login/customer",
    component: () => <AuthForm role="customer" />,
  });
  const operatorLogin = createRoute({
    getParentRoute: () => rootRoute,
    path: "/login/operator",
    component: () => <AuthForm role="operator" />,
  });
  const customerRegister = createRoute({
    getParentRoute: () => rootRoute,
    path: "/register/customer",
    component: () => <AuthForm role="customer" register />,
  });
  const operatorRegister = createRoute({
    getParentRoute: () => rootRoute,
    path: "/register/operator",
    component: () => <AuthForm role="operator" register />,
  });
  const testRouteTree = rootRoute.addChildren([
    customerLogin,
    operatorLogin,
    customerRegister,
    operatorRegister,
  ]);
  const router = createRouter({
    routeTree: testRouteTree,
    history: createMemoryHistory({ initialEntries: [initialPath] }),
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

beforeEach(() => localStorage.clear());
afterEach(() => cleanup());

describe("Authentication UI", () => {
  it("renders customer login, toggles password visibility, validates errors, and links to register", async () => {
    renderAuthRoute("/login/customer");

    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
    expect(screen.getByText("Log in as a customer.")).toBeInTheDocument();

    const passwordInput = screen.getByLabelText("Password");
    expect(passwordInput).toHaveAttribute("type", "password");
    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(passwordInput).toHaveAttribute("type", "text");
    fireEvent.click(screen.getByRole("button", { name: "Hide password" }));
    expect(passwordInput).toHaveAttribute("type", "password");

    fireEvent.click(screen.getByRole("button", { name: "Log in" }));
    expect(await screen.findByText("Enter your email address.")).toBeInTheDocument();
    expect(screen.getByText("Enter your password.")).toBeInTheDocument();

    const registerLink = screen.getByRole("link", { name: "Register" });
    expect(registerLink).toHaveAttribute("href", "/register/customer");
    expect(screen.getByRole("link", { name: "Bus operator" })).toHaveAttribute(
      "href",
      "/login/operator",
    );
  });

  it("renders customer registration fields and validates mismatched passwords", async () => {
    renderAuthRoute("/register/customer");

    expect(await screen.findByRole("heading", { name: "Create your account" })).toBeInTheDocument();
    expect(screen.getByLabelText("Full name")).toBeInTheDocument();
    expect(screen.getByLabelText("Email address")).toBeInTheDocument();
    expect(screen.getByLabelText("Phone number")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(screen.getByLabelText("Confirm password")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Full name"), { target: { value: "Anjali Menon" } });
    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "anjali.test@example.in" },
    });
    fireEvent.change(screen.getByLabelText("Phone number"), { target: { value: "9876543210" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "SecretPass1" } });
    fireEvent.change(screen.getByLabelText("Confirm password"), {
      target: { value: "DifferentPass1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByText("Passwords do not match.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute("href", "/login/customer");
  });

  it("renders operator login and navigates to operator registration", async () => {
    renderAuthRoute("/login/operator");

    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
    expect(screen.getByText("Log in as a bus operator.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Customer" })).toHaveAttribute(
      "href",
      "/login/customer",
    );

    fireEvent.click(screen.getByRole("link", { name: "Register" }));
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Create your account" })).toBeInTheDocument();
    });
    expect(screen.getByText("Register as a bus operator.")).toBeInTheDocument();
    expect(screen.getByLabelText("Business / operator name")).toBeInTheDocument();
    expect(screen.getByLabelText("Contact person's name")).toBeInTheDocument();
    expect(screen.getByLabelText("Business district")).toBeInTheDocument();
  });

  it("submits operator registration and displays confirmation with login link", async () => {
    renderAuthRoute("/register/operator");

    expect(await screen.findByRole("heading", { name: "Create your account" })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Business / operator name"), {
      target: { value: "Kochi Coaches" },
    });
    fireEvent.change(screen.getByLabelText("Contact person's name"), {
      target: { value: "Ramesh Nair" },
    });
    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "ramesh@kochicoaches.test" },
    });
    fireEvent.change(screen.getByLabelText("Phone number"), { target: { value: "9876543210" } });
    fireEvent.change(screen.getByLabelText("Business district"), {
      target: { value: "Ernakulam" },
    });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "OperatorPass1" } });
    fireEvent.change(screen.getByLabelText("Confirm password"), {
      target: { value: "OperatorPass1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("heading", { name: "Account created" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Continue to login" })).toHaveAttribute(
      "href",
      "/login/operator",
    );
  });
});
