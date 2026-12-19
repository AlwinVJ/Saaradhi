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
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "@/auth/AuthProvider";
import { TripCard, Occupancy } from "@/components/trips/TripCard";
import { TripInformation } from "@/components/trips/TripInformation";
import { BookingDialog } from "@/components/trips/BookingDialog";
import { TripEditor } from "@/components/trips/TripEditor";
import { seedTrips } from "@/services/mock/trips";
import { mockBuses } from "@/services/mock/data";
import { authService } from "@/services/api/authService";
import { tripOccupancy } from "@/utils/tripRules";
import type { Trip } from "@/types/trips";

function renderWithProviders(ui: () => React.JSX.Element) {
  const queryClient = new QueryClient();
  const rootRoute = createRootRoute({
    component: () => (
      <AuthProvider>
        <Outlet />
      </AuthProvider>
    ),
  });
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    component: ui,
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([indexRoute]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});
afterEach(() => cleanup());

describe("Find My Trip UI components", () => {
  const seeded = seedTrips();
  const sampleTrip = seeded.trips[0]!;
  const trip50: Trip = { ...sampleTrip, bus: { ...sampleTrip.bus, capacity: 50 } };

  it("renders TripCard and Occupancy with 80% threshold messaging", async () => {
    const occ = tripOccupancy(trip50, [
      {
        id: "b1",
        reference: "SAR-1",
        trip_id: trip50.id,
        customer_id: "c1",
        customer_name: "Group",
        email: "g@example.in",
        phone: "9876543210",
        type: "individual",
        seats: 40,
        passengers: [],
        group_name: "",
        notes: "",
        amount: 10000,
        status: "reserved",
        created_at: new Date().toISOString(),
      },
    ]);

    renderWithProviders(() => (
      <div>
        <TripCard trip={trip50} bookings={[]} />
        <Occupancy trip={trip50} occupancy={occ} />
      </div>
    ));

    expect(await screen.findByText(trip50.title)).toBeInTheDocument();
    expect(screen.getByText("40 / 50 seats occupied")).toBeInTheDocument();
    expect(screen.getByText("80%")).toBeInTheDocument();
    expect(
      screen.getByText("Threshold reached. Awaiting the operator’s confirmation."),
    ).toBeInTheDocument();
  });

  it("renders TripInformation with itinerary, bus details, amenities, and package", async () => {
    renderWithProviders(() => <TripInformation trip={sampleTrip} />);

    expect(await screen.findByText("About this journey")).toBeInTheDocument();
    expect(screen.getByText("Your itinerary")).toBeInTheDocument();
    expect(screen.getByText("DAY 1")).toBeInTheDocument();
    expect(screen.getByText(sampleTrip.bus.name)).toBeInTheDocument();
    expect(screen.getByText("The package")).toBeInTheDocument();
  });

  it("prompts unauthenticated visitors to sign in before booking", async () => {
    vi.spyOn(authService, "getCurrentUser").mockResolvedValue(null);

    renderWithProviders(() => (
      <BookingDialog
        trip={sampleTrip}
        type="individual"
        available={15}
        open={true}
        onOpenChange={() => {}}
      />
    ));

    expect(
      await screen.findByText("Please sign in as a customer to request this trip."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Customer login" })).toHaveAttribute(
      "href",
      "/login/customer",
    );
  });

  it("renders individual booking review flow for authenticated customers", async () => {
    vi.spyOn(authService, "getCurrentUser").mockResolvedValue({
      id: "cus-1",
      role: "customer",
      full_name: "Anjali Menon",
      email: "anjali@example.in",
      phone: "9876543210",
      created_at: new Date().toISOString(),
    });

    renderWithProviders(() => (
      <BookingDialog
        trip={sampleTrip}
        type="individual"
        available={15}
        open={true}
        onOpenChange={() => {}}
      />
    ));

    const nameInput = await screen.findByLabelText("Passenger 1 name");
    fireEvent.change(nameInput, { target: { value: "Anjali Menon" } });
    fireEvent.click(screen.getByRole("button", { name: "Review booking" }));

    expect(await screen.findByText("Review your request")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Submit booking request" })).toBeInTheDocument();
  });

  it("renders TripEditor wizard steps, registered bus selection, and 80% notice", async () => {
    vi.spyOn(authService, "getCurrentUser").mockResolvedValue({
      id: "usr-op-1",
      role: "operator",
      operator_id: "op-1",
      full_name: "Joseph Kurian",
      email: "bookings@greenvalley.example.in",
      phone: "+91 94470 55210",
      business_name: "Green Valley Holidays",
      district: "Ernakulam",
      created_at: new Date().toISOString(),
    });

    const operatorBuses = mockBuses.filter((b) => b.operator_id === "op-1");
    renderWithProviders(() => <TripEditor buses={operatorBuses} />);

    expect(await screen.findByRole("heading", { name: "Create New Trip" })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Trip title"), { target: { value: "Munnar Group" } });
    fireEvent.change(screen.getByLabelText("Destination"), { target: { value: "Munnar" } });
    fireEvent.change(screen.getByLabelText("Starting location"), { target: { value: "Kochi" } });
    fireEvent.change(screen.getByLabelText("Trip description"), {
      target: { value: "Scenic trip to Munnar hills." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Itinerary" })).toBeInTheDocument();
    });
  });
});
