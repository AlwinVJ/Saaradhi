import type { Trip } from "@/types/trips";
import { fmtDateTime, formatINR } from "@/utils/format";
import { categoryLabel } from "@/constants";
import { AmenityIcon } from "@/components/common/AmenityIcon";
import { Link } from "@tanstack/react-router";
export function TripInformation({ trip: t }: { trip: Trip }) {
  return (
    <div className="space-y-9">
      <section>
        <h2 className="text-2xl">About this journey</h2>
        <p className="mt-4 text-sm leading-7 text-muted-foreground">{t.description}</p>
        <dl className="mt-5 grid gap-5 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-muted-foreground">Departure</dt>
            <dd className="mt-1">{fmtDateTime(t.departure_at)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Return</dt>
            <dd className="mt-1">{fmtDateTime(t.return_at)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Route</dt>
            <dd className="mt-1">
              {t.starting_location} → {t.destination}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Duration</dt>
            <dd className="mt-1">
              {t.duration_days} days · {t.category}
            </dd>
          </div>
        </dl>
      </section>
      {t.stops.length > 0 && (
        <section className="border-t pt-7">
          <h2 className="text-2xl">Along the way</h2>
          <p className="mt-4 text-sm leading-7 text-primary">
            {t.stops.map((s) => s.name).join(" → ")}
          </p>
        </section>
      )}
      {t.itinerary.length > 0 && (
        <section className="border-t pt-7">
          <h2 className="text-2xl">Your itinerary</h2>
          <ol className="ml-3 mt-5 border-l-2 border-primary/20">
            {t.itinerary.map((day, i) => (
              <li key={i} className="relative pb-6 pl-7">
                <span className="absolute -left-2 top-1 size-3.5 rounded-full bg-primary" />
                <p className="text-xs font-bold text-primary">DAY {day.day}</p>
                <h3 className="mt-2 text-lg">{day.title}</h3>
                <ul className="mt-2 space-y-2 text-sm text-muted-foreground">
                  {day.activities.map((a, j) => (
                    <li key={j}>{a}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>
      )}
      <section className="border-t pt-7">
        <h2 className="text-2xl">Your ride</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-[180px_1fr]">
          <img
            src={t.bus.images[0]?.image_url ?? "/images/hero-bus.jpg"}
            alt={t.bus.name}
            className="aspect-[1.5] w-full rounded object-cover"
          />
          <div>
            <h3 className="text-xl">{t.bus.name}</h3>
            <p className="mt-2 text-xs text-muted-foreground">
              {categoryLabel(t.bus.category)} · {t.bus.capacity} seats ·{" "}
              {t.bus.seating_configuration}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">{t.bus.registration_display}</p>
            <Link
              className="mt-3 block text-xs font-semibold text-primary"
              to="/operators/$operatorId"
              params={{ operatorId: t.operator_id }}
            >
              {t.operator_name}
            </Link>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
          {t.bus.amenities.map((a) => (
            <span key={a.id} className="flex items-center gap-2 text-xs">
              <AmenityIcon name={a.icon} />
              {a.name}
            </span>
          ))}
        </div>
        <div className="mt-5 flex gap-3 overflow-x-auto">
          {t.bus.images.slice(1, 4).map((p) => (
            <img
              key={p.id}
              src={p.image_url}
              alt={`${t.bus.name} ${p.category}`}
              className="h-24 w-36 rounded object-cover"
            />
          ))}
        </div>
      </section>
      <section className="border-t pt-7">
        <h2 className="text-2xl">The package</h2>
        <p className="mt-4 font-bold">{formatINR(t.package.price_per_seat)} per person</p>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <h3 className="font-sans text-sm font-bold">Included</h3>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              {t.package.included.map((s, i) => (
                <li key={i}>✓ {s}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-sans text-sm font-bold">Not included</h3>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              {t.package.excluded.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>
        </div>
        <dl className="mt-6 space-y-4 text-sm">
          <div>
            <dt className="font-semibold">Food arrangements</dt>
            <dd className="mt-1 leading-6 text-muted-foreground">
              {t.package.food || "Not included"}
            </dd>
          </div>
          <div>
            <dt className="font-semibold">Accommodation</dt>
            <dd className="mt-1 leading-6 text-muted-foreground">
              {t.package.accommodation || "Not included"}
            </dd>
          </div>
          <div>
            <dt className="font-semibold">Additional charges / information</dt>
            <dd className="mt-1 leading-6 text-muted-foreground">
              {t.package.additional || "None specified"}
            </dd>
          </div>
        </dl>
      </section>
      <section className="border-t pt-7">
        <h2 className="text-2xl">Good to know</h2>
        <p className="mt-4 text-sm">Booking deadline: {fmtDateTime(t.booking_deadline)}</p>
        <p className="mt-3 text-sm leading-7 text-muted-foreground">{t.cancellation_policy}</p>
        <p className="mt-3 text-sm leading-7 text-muted-foreground">{t.terms}</p>
      </section>
    </div>
  );
}
