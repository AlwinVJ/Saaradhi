import { Link } from "@tanstack/react-router";
import { ArrowUpRight, MapPin, CalendarDays, BusFront, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import type { Trip, TripBooking, TripOccupancy } from "@/types/trips";
import { tripOccupancy, tripStatusLabel } from "@/utils/tripRules";
import { fmtDate, formatINR } from "@/utils/format";
import { categoryLabel } from "@/constants";
export function Occupancy({
  trip,
  occupancy: o,
  compact = false,
}: {
  trip: Trip;
  occupancy: TripOccupancy;
  compact?: boolean;
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap justify-between gap-2 text-xs">
        <span className="font-semibold">
          {o.confirmed_seats} / {o.capacity} seats occupied
        </span>
        <span className="font-bold text-primary">{Math.round(o.percent)}%</span>
      </div>
      <Progress value={o.percent} aria-label="Confirmed reserved occupancy" />
      <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
        <span>{o.available_seats} seats available</span>
        <span>{tripStatusLabel(trip, o)}</span>
      </div>
      {!compact && (
        <div className="border-t pt-3 text-xs leading-6 text-muted-foreground">
          <p>{o.required_seats} confirmed reserved seats needed for the fixed 80% threshold.</p>
          <p>
            {trip.status === "confirmed"
              ? "The operator has confirmed this trip."
              : o.eligible
                ? "Threshold reached. Awaiting the operator’s confirmation."
                : `${o.seats_needed} more reserved seats needed to become eligible.`}
          </p>
          <p>
            Pending requests do not count. Reaching 80% does not automatically confirm the trip.
          </p>
          {o.exclusive && (
            <p className="font-semibold text-primary">Exclusively reserved for one group.</p>
          )}
        </div>
      )}
    </div>
  );
}
export function TripCard({ trip, bookings }: { trip: Trip; bookings: TripBooking[] }) {
  const o = tripOccupancy(trip, bookings);
  return (
    <article className="overflow-hidden rounded-lg border bg-card shadow-card">
      <Link
        to="/find-my-trip/$tripId"
        params={{ tripId: trip.id }}
        className="relative block aspect-[1.7] overflow-hidden"
      >
        <img
          src={trip.photos[0] ?? "/images/bus-munnar.jpg"}
          alt={trip.destination}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
        />
        <Badge className="absolute left-4 top-4 bg-card text-primary">{trip.category}</Badge>
      </Link>
      <div className="p-5">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <MapPin className="size-3.5" />
          {trip.starting_location} <span>→</span> {trip.destination}
        </div>
        <Link to="/find-my-trip/$tripId" params={{ tripId: trip.id }}>
          <h3 className="mt-3 min-h-14 text-xl leading-7">{trip.title}</h3>
        </Link>
        <div className="mt-4 grid grid-cols-2 gap-3 text-xs text-muted-foreground">
          <span className="flex gap-1.5">
            <CalendarDays className="size-3.5 shrink-0" />
            {fmtDate(trip.departure_at, "d MMM")} – {fmtDate(trip.return_at, "d MMM")}
          </span>
          <span className="flex gap-1.5">
            <Clock className="size-3.5" />
            {trip.duration_days} days
          </span>
        </div>
        <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
          <BusFront className="size-4 shrink-0" />
          {trip.bus.name} · {categoryLabel(trip.bus.category)}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">{trip.operator_name}</p>
        <div className="my-5">
          <Occupancy trip={trip} occupancy={o} compact />
        </div>
        <div className="flex items-center justify-between gap-3 border-t pt-4">
          <p className="text-xl font-bold">
            {formatINR(trip.package.price_per_seat)}
            <span className="block text-[10px] font-normal text-muted-foreground">per person</span>
          </p>
          <Button variant="outline" size="sm" asChild>
            <Link to="/find-my-trip/$tripId" params={{ tripId: trip.id }}>
              Explore trip
              <ArrowUpRight />
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
