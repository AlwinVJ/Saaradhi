import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, Users, BusFront, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { boundaries } from "@/components/common/States";
import { tripQuery } from "@/lib/trips";
import { pageHead } from "@/lib/marketplace";
import { tripOccupancy, tripStatusLabel, canRequest } from "@/utils/tripRules";
import { formatINR } from "@/utils/format";
import { Occupancy } from "@/components/trips/TripCard";
import { TripInformation } from "@/components/trips/TripInformation";
import { BookingDialog } from "@/components/trips/BookingDialog";
import type { BookingType } from "@/types/trips";
export const Route = createFileRoute("/find-my-trip/$tripId")({
  ssr: false,
  loader: async ({ context, params }) => {
    const data = await context.queryClient.ensureQueryData(tripQuery(params.tripId));
    if (!data.trip) throw notFound();
    return data.trip;
  },
  ...boundaries,
  head: ({ loaderData }) =>
    pageHead(
      loaderData?.title ?? "Trip unavailable",
      loaderData?.description ?? "Discover a planned group journey with Saaradhi.",
    ),
  component: Details,
});
function Details() {
  const { tripId } = Route.useParams();
  const { data } = useSuspenseQuery(tripQuery(tripId));
  const [type, setType] = useState<BookingType | null>(null);
  const [photo, setPhoto] = useState(0);
  const t = data.trip;
  if (!t) return null;
  const o = tripOccupancy(t, data.bookings);
  const bookable = canRequest(t, o);
  return (
    <div className="container-page py-8">
      <Link to="/find-my-trip" className="flex items-center gap-2 text-xs text-muted-foreground">
        <ArrowLeft className="size-3" />
        Find My Trip
      </Link>
      <div className="mt-6">
        <Badge variant="secondary">{t.category}</Badge>
        <h1 className="mt-3 text-3xl md:text-4xl">{t.title}</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          {t.starting_location} → {t.destination} · {t.duration_days} days · {t.operator_name}
        </p>
      </div>
      <div className="mt-7 grid items-start gap-9 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div>
          <img
            src={t.photos[photo] ?? t.photos[0] ?? "/images/bus-munnar.jpg"}
            alt={t.destination}
            className="aspect-[1.7] w-full rounded-lg object-cover"
          />
          {t.photos.length > 1 && (
            <div className="mt-3 flex gap-3 overflow-x-auto">
              {t.photos.map((p, i) => (
                <Button
                  key={i}
                  variant="ghost"
                  className="h-20 w-28 shrink-0 p-0"
                  aria-label={`View trip photo ${i + 1}`}
                  onClick={() => setPhoto(i)}
                >
                  <img
                    src={p}
                    alt={`Trip photograph ${i + 1}`}
                    className="h-full w-full rounded object-cover"
                  />
                </Button>
              ))}
            </div>
          )}
          <div className="mt-8">
            <TripInformation trip={t} />
          </div>
        </div>
        <aside className="space-y-7 lg:sticky lg:top-5">
          <section className="border-y py-6">
            <p className="section-label">Journey progress</p>
            <h2 className="my-4 text-2xl">{tripStatusLabel(t, o)}</h2>
            <Occupancy trip={t} occupancy={o} />
            {t.status === "cancelled" && (
              <p className="mt-4 text-sm text-destructive">{t.cancellation_reason}</p>
            )}
          </section>
          <section>
            <p className="text-xs text-muted-foreground">Price per person</p>
            <p className="mt-2 text-3xl font-bold">{formatINR(t.package.price_per_seat)}</p>
            <Button
              className="mt-5 w-full"
              disabled={!bookable}
              onClick={() => setType("individual")}
            >
              <Users />
              Reserve individual seats
            </Button>
            <Button
              variant="outline"
              className="mt-3 w-full"
              disabled={!bookable || o.confirmed_seats > 0}
              onClick={() => setType("entire_bus")}
            >
              <BusFront />
              Request entire bus
            </Button>
            <p className="mt-3 text-xs leading-6 text-muted-foreground">
              Entire bus: {t.bus.capacity} seats ·{" "}
              {t.package.entire_bus_price === null
                ? "Operator quotation"
                : formatINR(t.package.entire_bus_price)}
            </p>
            {o.confirmed_seats > 0 && !o.exclusive && (
              <p className="mt-2 text-xs text-muted-foreground">
                Individual reservations exist, so exclusive booking is unavailable.
              </p>
            )}
            {!bookable && (
              <p className="mt-3 text-xs font-semibold text-primary">
                {o.exclusive
                  ? "Exclusively reserved. Individual bookings are closed."
                  : "Bookings are closed for this trip."}
              </p>
            )}
            <p className="mt-4 text-xs leading-6 text-muted-foreground">
              Booking requests require operator approval. No payment is collected.
            </p>
          </section>
          <section className="border-t pt-6">
            <p className="section-label">Your operator</p>
            <h3 className="mt-2 text-xl">{t.operator_name}</h3>
            <Button asChild variant="outline" className="mt-4">
              <a href={`tel:${t.operator_phone.replace(/\s/g, "")}`}>
                <Phone />
                Contact operator
              </a>
            </Button>
            <p className="mt-3 text-[10px] text-muted-foreground">
              Illustrative contact details for this demonstration.
            </p>
          </section>
        </aside>
      </div>
      {type && (
        <BookingDialog
          key={type}
          trip={t}
          type={type}
          available={o.available_seats}
          open={true}
          onOpenChange={(v) => {
            if (!v) setType(null);
          }}
        />
      )}
    </div>
  );
}
