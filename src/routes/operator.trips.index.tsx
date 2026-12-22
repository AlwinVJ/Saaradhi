import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Plus, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { boundaries, EmptyState } from "@/components/common/States";
import { operatorTripsQuery } from "@/lib/trips";
import { pageHead } from "@/lib/marketplace";
import { tripOccupancy, tripStatusLabel, BOOKING_LABELS } from "@/utils/tripRules";
import { Occupancy } from "@/components/trips/TripCard";
import { fmtDate } from "@/utils/format";
export const Route = createFileRoute("/operator/trips/")({
  validateSearch: (s: Record<string, unknown>): { status?: string } =>
    typeof s["status"] === "string" ? { status: s["status"] } : {},
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(operatorTripsQuery(context.user.operator_id)),
  ...boundaries,
  head: () =>
    pageHead(
      "Manage Trips",
      "Create and manage planned group trips, reservations and trip confirmation.",
    ),
  component: ManageTrips,
});
function ManageTrips() {
  const { user } = Route.useRouteContext();
  const { data } = useSuspenseQuery(operatorTripsQuery(user.operator_id));
  const navigate = Route.useNavigate();
  const { status } = Route.useSearch();
  const os = data.trips.map((t) => tripOccupancy(t, data.bookings));
  const capacity = os.reduce((n, o) => n + o.capacity, 0),
    reserved = os.reduce((n, o) => n + o.confirmed_seats, 0);
  const stats = [
    ["Total Trips", data.trips.length],
    ["Draft Trips", data.trips.filter((t) => t.status === "draft").length],
    [
      "Published Trips",
      data.trips.filter((t) => t.status === "open" || t.status === "confirmed").length,
    ],
    ["Awaiting Confirmation", data.trips.filter((t) => t.status === "open").length],
    ["Confirmed Trips", data.trips.filter((t) => t.status === "confirmed").length],
    ["Completed Trips", data.trips.filter((t) => t.status === "completed").length],
  ];
  return (
    <>
      <p className="section-label">Find My Trip</p>
      <div className="mt-2 flex flex-wrap justify-between gap-4">
        <h1 className="text-3xl">Manage Trips</h1>
        <Button asChild>
          <Link to="/operator/trips/create">
            <Plus />
            Create New Trip
          </Link>
        </Button>
      </div>
      <div className="mt-7 grid grid-cols-2 gap-4 lg:grid-cols-3">
        {stats.map(([label, value]) => (
          <div key={label} className="border-b pb-5">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-2 text-3xl font-bold">{value}</p>
          </div>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap gap-7 border-b pb-6 text-sm">
        <span>
          Total seats listed: <strong>{capacity}</strong>
        </span>
        <span>
          Total seats reserved: <strong>{reserved}</strong>
        </span>
        <span>
          Overall occupancy:{" "}
          <strong>{capacity ? Math.round((reserved / capacity) * 100) : 0}%</strong>
        </span>
      </div>
      <nav className="mt-6 flex flex-wrap gap-2">
        {["all", "draft", "open", "confirmed", "cancelled", "completed"].map((s) => (
          <Button
            key={s}
            size="sm"
            variant={(status ?? "all") === s ? "default" : "outline"}
            className="capitalize"
            onClick={() => void navigate({ to: ".", search: s === "all" ? {} : { status: s } })}
          >
            {s === "open" ? "Published" : s}
          </Button>
        ))}
      </nav>
      <div className="mt-6 space-y-5">
        {data.trips
          .filter((t) => !status || status === "all" || t.status === status)
          .map((t) => (
            <article
              key={t.id}
              className="grid gap-5 rounded-lg border bg-card p-5 sm:grid-cols-[130px_1fr]"
            >
              <img
                src={t.photos[0] ?? t.bus.images[0]?.image_url ?? "/images/hero-bus.jpg"}
                alt={t.destination}
                className="aspect-[1.4] w-full rounded object-cover"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap justify-between gap-3">
                  <div>
                    <Badge variant="secondary">
                      {tripStatusLabel(t, tripOccupancy(t, data.bookings))}
                    </Badge>
                    <h2 className="mt-2 text-xl">{t.title}</h2>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {fmtDate(t.departure_at)} · {t.bus.name} · {t.starting_location}
                    </p>
                  </div>
                  <Button asChild size="sm" variant="outline">
                    <Link to="/operator/trips/$tripId" params={{ tripId: t.id }}>
                      Manage
                      <ArrowUpRight />
                    </Link>
                  </Button>
                </div>
                <div className="mt-5 max-w-lg">
                  <Occupancy trip={t} occupancy={tripOccupancy(t, data.bookings)} compact />
                </div>
              </div>
            </article>
          ))}
      </div>
      {!data.trips.length && (
        <EmptyState
          title="Your next journey starts here"
          detail="Create a planned trip using a bus from your fleet."
        />
      )}
      <section className="mt-9 border-t pt-7">
        <h2 className="text-2xl">Recent booking requests</h2>
        <div className="mt-5 divide-y">
          {data.bookings
            .slice()
            .sort((a, b) => b.created_at.localeCompare(a.created_at))
            .slice(0, 5)
            .map((b) => (
              <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div>
                  <p className="text-sm font-semibold">
                    {b.customer_name} · {b.seats} seats
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {data.trips.find((t) => t.id === b.trip_id)?.title} · {BOOKING_LABELS[b.status]}
                  </p>
                </div>
                <Button variant="ghost" size="sm" asChild>
                  <Link to="/operator/trips/$tripId/bookings" params={{ tripId: b.trip_id }}>
                    View request
                    <ArrowUpRight />
                  </Link>
                </Button>
              </div>
            ))}
          {!data.bookings.length && (
            <p className="text-sm text-muted-foreground">No booking requests yet.</p>
          )}
        </div>
      </section>
    </>
  );
}
