import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Check, Pencil, Inbox, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { tripBookingsQuery, useTripAction } from "@/lib/trips";
import { portalQuery, pageHead } from "@/lib/marketplace";
import { boundaries } from "@/components/common/States";
import { TripEditor } from "@/components/trips/TripEditor";
import { TripInformation } from "@/components/trips/TripInformation";
import { Occupancy } from "@/components/trips/TripCard";
import { tripOccupancy, tripStatusLabel } from "@/utils/tripRules";
import { tripService } from "@/services/api/tripService";
export const Route = createFileRoute("/operator/trips/$tripId")({
  validateSearch: (s: Record<string, unknown>): { edit?: boolean } =>
    s["edit"] ? { edit: true } : {},
  loader: async ({ context, params }) => {
    await context.queryClient.ensureQueryData(portalQuery(context.user.operator_id));
    const data = await context.queryClient.ensureQueryData(
      tripBookingsQuery(params.tripId, context.user.operator_id),
    );
    if (data.trip.operator_id !== context.user.operator_id) throw notFound();
    return data.trip;
  },
  ...boundaries,
  head: ({ loaderData }) =>
    pageHead(
      loaderData?.title ?? "Manage trip",
      "Manage your trip itinerary, occupancy and operator confirmation.",
    ),
  component: Manage,
});
function Manage() {
  const { tripId } = Route.useParams();
  const { user } = Route.useRouteContext();
  const { data } = useSuspenseQuery(tripBookingsQuery(tripId, user.operator_id));
  const { data: portal } = useSuspenseQuery(portalQuery(user.operator_id));
  const { edit } = Route.useSearch();
  const navigate = Route.useNavigate();
  const action = useTripAction();
  const [confirm, setConfirm] = useState(false);
  const [cancel, setCancel] = useState(false);
  const [reason, setReason] = useState("");
  const t = data.trip;
  const o = tripOccupancy(t, data.bookings);
  if (edit) return <TripEditor trip={t} buses={portal.buses} />;
  return (
    <>
      <Link to="/operator/trips" className="flex items-center gap-2 text-xs text-muted-foreground">
        <ArrowLeft className="size-3" />
        Manage Trips
      </Link>
      <p className="section-label mt-6">{tripStatusLabel(t, o)}</p>
      <h1 className="mt-2 text-3xl">{t.title}</h1>
      <div className="mt-5 flex flex-wrap gap-3">
        <Button asChild>
          <Link to="/operator/trips/$tripId/bookings" params={{ tripId }}>
            <Inbox />
            Booking requests ({data.bookings.filter((b) => b.status === "pending").length})
          </Link>
        </Button>
        {!["cancelled", "completed"].includes(t.status) && (
          <Button
            variant="outline"
            onClick={() => void navigate({ to: ".", search: { edit: true } })}
          >
            <Pencil />
            Edit trip
          </Button>
        )}
        {["draft", "open"].includes(t.status) && (
          <Button
            variant="outline"
            disabled={action.isPending}
            onClick={() =>
              action.mutate(() => tripService.publishTrip(tripId, t.status === "draft"))
            }
          >
            {t.status === "draft" ? "Publish Trip" : "Unpublish Trip"}
          </Button>
        )}
        {!["completed", "cancelled"].includes(t.status) && (
          <Button variant="ghost" className="text-destructive" onClick={() => setCancel(true)}>
            Cancel trip
          </Button>
        )}
        {t.status === "confirmed" && new Date(t.return_at).getTime() < Date.now() && (
          <Button
            variant="outline"
            disabled={action.isPending}
            onClick={() => action.mutate(() => tripService.completeTrip(tripId))}
          >
            Mark completed
          </Button>
        )}
      </div>
      <section className="my-8 border-y py-7">
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
          {[
            ["Bus Capacity", o.capacity],
            ["Confirmed Reservations", o.confirmed_seats],
            ["Occupancy", `${Math.round(o.percent)}%`],
            ["Seats to threshold", o.seats_needed],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="mt-2 text-3xl font-bold">{value}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 max-w-xl">
          <Occupancy trip={t} occupancy={o} />
        </div>
        {t.status === "open" && (
          <Button
            className="mt-5"
            disabled={!o.eligible || action.isPending}
            onClick={() => setConfirm(true)}
          >
            <Check />
            Confirm Trip
          </Button>
        )}
        {t.status === "confirmed" && (
          <p className="mt-5 font-semibold text-primary">
            Trip officially confirmed. Customers see this update in My Trips.
          </p>
        )}
        {t.status === "cancelled" && (
          <p className="mt-5 text-destructive">Cancellation reason: {t.cancellation_reason}</p>
        )}
      </section>
      {t.photos[0] && (
        <img
          src={t.photos[0]}
          alt={t.destination}
          className="mb-8 aspect-[2] w-full rounded object-cover"
        />
      )}
      <TripInformation trip={t} />
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm this journey?</DialogTitle>
            <DialogDescription>
              {o.confirmed_seats} of {o.capacity} seats are reserved ({Math.round(o.percent)}%). The
              80% threshold has been reached.
            </DialogDescription>
          </DialogHeader>
          <p className="text-sm leading-7">
            Customers will see their bookings and trip updated to Confirmed in My Trips. This
            demonstration does not send emails or notifications.
          </p>
          <Button
            disabled={action.isPending}
            onClick={() =>
              action.mutate(() => tripService.confirmTrip(tripId), {
                onSuccess: () => setConfirm(false),
              })
            }
          >
            Confirm and update customers
          </Button>
        </DialogContent>
      </Dialog>
      <Dialog open={cancel} onOpenChange={setCancel}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel trip</DialogTitle>
            <DialogDescription>
              All active requests and reservations will be cancelled. Customers will see your reason
              in My Trips.
            </DialogDescription>
          </DialogHeader>
          <label className="field">
            Cancellation reason
            <textarea required value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
          <Button
            variant="destructive"
            disabled={!reason.trim() || action.isPending}
            onClick={() =>
              action.mutate(() => tripService.cancelTrip(tripId, reason), {
                onSuccess: () => setCancel(false),
              })
            }
          >
            Cancel this trip
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
