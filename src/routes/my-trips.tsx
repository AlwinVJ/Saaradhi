import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { requireRole } from "@/auth/guards";
import { myTripsQuery, useTripAction } from "@/lib/trips";
import { pageHead } from "@/lib/marketplace";
import { boundaries, EmptyState } from "@/components/common/States";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Occupancy } from "@/components/trips/TripCard";
import { BOOKING_LABELS, cancellationAllowed, tripOccupancy } from "@/utils/tripRules";
import { tripService } from "@/services/api/tripService";
import { fmtDate, formatINR } from "@/utils/format";
export const Route = createFileRoute("/my-trips")({
  ssr: false,
  beforeLoad: () => requireRole("customer"),
  validateSearch: (s: Record<string, unknown>): { status?: string } =>
    typeof s["status"] === "string" ? { status: s["status"] } : {},
  loader: ({ context }) => context.queryClient.ensureQueryData(myTripsQuery(context.user.id)),
  ...boundaries,
  head: () =>
    pageHead(
      "My Trips",
      "Track your group trip requests, reservations and confirmed journeys with Saaradhi.",
    ),
  component: MyTrips,
});
function MyTrips() {
  const { user } = Route.useRouteContext();
  const { data } = useSuspenseQuery(myTripsQuery(user.id));
  const { status } = Route.useSearch();
  const navigate = Route.useNavigate();
  const action = useTripAction();
  return (
    <div className="container-page py-10">
      <p className="section-label">Your account</p>
      <div className="mt-2 flex flex-wrap justify-between gap-4">
        <h1 className="text-3xl">My Trips</h1>
        <Button asChild variant="outline">
          <Link to="/find-my-trip">Discover a journey</Link>
        </Button>
      </div>
      <nav className="mt-6 flex flex-wrap gap-2">
        {["all", "pending", "reserved", "confirmed", "cancelled", "completed"].map((s) => (
          <Button
            key={s}
            variant={(status ?? "all") === s ? "default" : "outline"}
            size="sm"
            onClick={() => void navigate({ to: ".", search: s === "all" ? {} : { status: s } })}
            className="capitalize"
          >
            {s}
          </Button>
        ))}
      </nav>
      <div className="mt-7 space-y-6">
        {data.bookings
          .filter((b) => !status || status === "all" || b.status === status)
          .map((b) => {
            const t = data.trips.find((t) => t.id === b.trip_id);
            if (!t) return null;
            const o = tripOccupancy(t, data.occupancy_bookings);
            return (
              <article key={b.id} className="rounded-lg border bg-card p-5">
                <div className="grid gap-5 md:grid-cols-[180px_1fr_240px]">
                  <img
                    src={t.photos[0] ?? "/images/bus-munnar.jpg"}
                    alt={t.destination}
                    className="aspect-[1.5] w-full rounded object-cover"
                  />
                  <div>
                    <Badge variant="secondary">{BOOKING_LABELS[b.status]}</Badge>
                    <h2 className="mt-3 text-2xl">{t.title}</h2>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {t.destination} · {fmtDate(t.departure_at)}
                    </p>
                    <p className="mt-3 text-xs">
                      {b.type === "entire_bus"
                        ? "Exclusive entire-bus request"
                        : `${b.seats} seats`}{" "}
                      · Reference {b.reference}
                    </p>
                    <p className="mt-2 text-sm font-bold">
                      {b.amount === null ? "Awaiting quotation" : formatINR(b.amount)}
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {t.operator_name} · {t.operator_phone}
                    </p>
                  </div>
                  <div>
                    <Occupancy trip={t} occupancy={o} compact />
                    {t.status === "confirmed" && (
                      <p
                        role="status"
                        className="mt-4 rounded bg-primary-soft p-3 text-sm font-semibold text-primary"
                      >
                        Your trip is confirmed. Get ready to travel!
                      </p>
                    )}
                    {t.status === "cancelled" && (
                      <p className="mt-4 text-sm text-destructive">
                        Trip cancelled: {t.cancellation_reason}
                      </p>
                    )}
                  </div>
                </div>
                <details className="mt-5 border-t pt-4 text-sm">
                  <summary className="cursor-pointer font-semibold">Booking details</summary>
                  <div className="mt-3 space-y-2 text-muted-foreground">
                    <p>
                      {b.customer_name} · {b.email} · {b.phone}
                    </p>
                    <p>
                      {b.passengers.map((p) => `${p.full_name} (${p.age})`).join(", ") ||
                        b.group_name}
                    </p>
                    <p>{b.notes}</p>
                    <p>{t.cancellation_policy}</p>
                  </div>
                </details>
                <div className="mt-4 flex flex-wrap gap-3">
                  <Button asChild variant="outline" size="sm">
                    <Link to="/find-my-trip/$tripId" params={{ tripId: t.id }}>
                      View trip & itinerary
                    </Link>
                  </Button>
                  <Button asChild variant="ghost" size="sm">
                    <a href={`tel:${t.operator_phone.replace(/\s/g, "")}`}>Contact operator</a>
                  </Button>
                  {cancellationAllowed(t, b) && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive"
                      disabled={action.isPending}
                      onClick={() => {
                        if (
                          window.confirm(
                            "Cancel this booking? No payment or refund is processed in this demo.",
                          )
                        )
                          action.mutate(() => tripService.cancelBooking(b.id));
                      }}
                    >
                      Cancel booking
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
      </div>
      {!data.bookings.some((b) => !status || status === "all" || b.status === status) && (
        <EmptyState
          title="No trips here yet"
          detail="Discover a journey and send a booking request."
        />
      )}
    </div>
  );
}
