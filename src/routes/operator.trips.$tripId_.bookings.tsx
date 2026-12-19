import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Check, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { boundaries, EmptyState } from "@/components/common/States";
import { tripBookingsQuery, useTripAction } from "@/lib/trips";
import { pageHead } from "@/lib/marketplace";
import { BOOKING_LABELS, tripOccupancy, cancellationAllowed } from "@/utils/tripRules";
import { tripService } from "@/services/api/tripService";
import { Occupancy } from "@/components/trips/TripCard";
import { fmtDate, formatINR } from "@/utils/format";
export const Route = createFileRoute("/operator/trips/$tripId_/bookings")({
  validateSearch: (s: Record<string, unknown>): { status?: string } =>
    typeof s["status"] === "string" ? { status: s["status"] } : {},
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(tripBookingsQuery(params.tripId, context.user.operator_id)),
  ...boundaries,
  head: () =>
    pageHead(
      "Trip Booking Requests",
      "Review passenger requests, exclusive group bookings and seat reservations.",
    ),
  component: Bookings,
});
function Bookings() {
  const { tripId } = Route.useParams();
  const { user } = Route.useRouteContext();
  const { data } = useSuspenseQuery(tripBookingsQuery(tripId, user.operator_id));
  const { status } = Route.useSearch();
  const navigate = Route.useNavigate();
  const action = useTripAction();
  const [quotes, setQuotes] = useState<Record<string, string>>({});
  const t = data.trip;
  const o = tripOccupancy(t, data.bookings);
  return (
    <>
      <Link
        to="/operator/trips/$tripId"
        params={{ tripId }}
        className="flex gap-2 text-xs text-muted-foreground"
      >
        <ArrowLeft className="size-3" />
        Back to trip
      </Link>
      <h1 className="mt-6 text-3xl">Booking requests</h1>
      <p className="mt-3 text-sm text-muted-foreground">{t.title}</p>
      <div className="mt-6 max-w-xl">
        <Occupancy trip={t} occupancy={o} />
      </div>
      <nav className="mt-7 flex flex-wrap gap-2">
        {["all", "pending", "reserved", "confirmed", "rejected", "cancelled", "completed"].map(
          (s) => (
            <Button
              key={s}
              size="sm"
              variant={(status ?? "all") === s ? "default" : "outline"}
              className="capitalize"
              onClick={() => void navigate({ to: ".", search: s === "all" ? {} : { status: s } })}
            >
              {s === "all" ? "All Requests" : s}
            </Button>
          ),
        )}
      </nav>
      <div className="mt-6 space-y-5">
        {data.bookings
          .filter((b) => !status || status === "all" || b.status === status)
          .map((b) => (
            <article key={b.id} className="rounded-lg border bg-card p-5">
              <div className="flex flex-wrap justify-between gap-4">
                <div>
                  <Badge variant="secondary">{BOOKING_LABELS[b.status]}</Badge>
                  <h2 className="mt-3 text-xl">{b.customer_name}</h2>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {b.email} · {b.phone}
                  </p>
                  <p className="mt-3 text-sm">
                    {b.type === "entire_bus"
                      ? `Entire Bus · ${b.seats} group members · Exclusive ${o.capacity}-seat capacity`
                      : `Individual Seats · ${b.seats} seats requested`}
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {b.reference} · {fmtDate(b.created_at)}
                  </p>
                </div>
                <p className="text-lg font-bold">
                  {b.amount === null ? "Quotation required" : formatINR(b.amount)}
                </p>
              </div>
              <details className="mt-4 border-t pt-3 text-sm">
                <summary className="cursor-pointer font-semibold">
                  Passenger / group details
                </summary>
                <div className="mt-3 space-y-2 text-muted-foreground">
                  {b.passengers.map((p, i) => (
                    <p key={i}>
                      {p.full_name} · Age {p.age}
                    </p>
                  ))}
                  {b.group_name && <p>Group: {b.group_name}</p>}
                  <p>{b.notes}</p>
                </div>
              </details>
              {b.status === "pending" && (
                <div className="mt-5 flex flex-wrap items-end gap-3">
                  {b.type === "entire_bus" && b.amount === null && (
                    <label className="field">
                      Package quotation (₹)
                      <input
                        type="number"
                        min="1"
                        value={quotes[b.id] ?? ""}
                        onChange={(e) => setQuotes((prev) => ({ ...prev, [b.id]: e.target.value }))}
                      />
                    </label>
                  )}
                  <Button
                    size="sm"
                    disabled={
                      action.isPending || t.status === "cancelled" || t.status === "completed"
                    }
                    onClick={() =>
                      action.mutate(() =>
                        tripService.acceptBooking(tripId, b.id, Number(quotes[b.id]) || undefined),
                      )
                    }
                  >
                    <Check />
                    Accept request
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={action.isPending}
                    onClick={() => action.mutate(() => tripService.rejectBooking(tripId, b.id))}
                  >
                    <X />
                    Reject request
                  </Button>
                </div>
              )}
              {b.status !== "pending" && cancellationAllowed(t, b) && (
                <Button
                  className="mt-4 text-destructive"
                  variant="ghost"
                  size="sm"
                  disabled={action.isPending}
                  onClick={() => {
                    if (window.confirm("Cancel this reservation?"))
                      action.mutate(() => tripService.cancelReservation(tripId, b.id));
                  }}
                >
                  Cancel reservation
                </Button>
              )}
            </article>
          ))}
      </div>
      {!data.bookings.some((b) => !status || status === "all" || b.status === status) && (
        <EmptyState title="No requests here" detail="New customer requests will appear here." />
      )}
    </>
  );
}
