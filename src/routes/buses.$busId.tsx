import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  MapPin,
  Users,
  Star,
  BadgeCheck,
  ArrowLeft,
  MessageCircle,
  Phone,
  Check,
  ArrowRight,
} from "lucide-react";
import { busQuery, catalogQuery, customerQuery, pageHead } from "@/lib/marketplace";
import { boundaries } from "@/components/common/States";
import { Button } from "@/components/ui/button";
import { SaveButton } from "@/components/buses/BusCard";
import { InquiryDialog } from "@/components/buses/InquiryDialog";
import { AvailabilityCalendar } from "@/components/buses/AvailabilityCalendar";
import { AmenityIcon } from "@/components/common/AmenityIcon";
import { IMAGE_CATEGORIES, categoryLabel } from "@/constants";
import { formatINR } from "@/utils/format";
export const Route = createFileRoute("/buses/$busId")({
  validateSearch: (s: Record<string, unknown>): { contact?: boolean } =>
    s["contact"] ? { contact: true } : {},
  loader: async ({ context, params }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(catalogQuery),
      context.queryClient.ensureQueryData(customerQuery),
    ]);
    const bus = await context.queryClient.ensureQueryData(busQuery(params.busId));
    if (!bus) throw notFound();
    return bus;
  },
  ...boundaries,
  head: ({ loaderData }) =>
    pageHead(
      loaderData?.name ?? "Bus details",
      loaderData?.description ?? "Explore tourist bus details, packages and availability.",
    ),
  component: Details,
});
function Details() {
  const { busId } = Route.useParams();
  const { data: bus } = useSuspenseQuery(busQuery(busId));
  const { data } = useSuspenseQuery(catalogQuery);
  const [image, setImage] = useState(0);
  const [category, setCategory] = useState("all");
  const [contact, setContact] = useState(Route.useSearch().contact ?? false);
  const [date, setDate] = useState("");
  if (!bus) return null;
  const operator = data.operators.find((o) => o.id === bus.operator_id);
  const photos = bus.images.filter((i) => category === "all" || i.category === category);
  const current = photos[image] ?? photos[0];
  return (
    <div className="container-page py-8">
      <Link to="/buses" className="flex items-center gap-2 text-xs text-muted-foreground">
        <ArrowLeft className="size-3" />
        Back to buses
      </Link>
      <div className="mt-6 flex items-start justify-between gap-3">
        <div>
          <p className="section-label">{categoryLabel(bus.category)}</p>
          <h1 className="mt-2 text-4xl">{bus.name}</h1>
          <div className="mt-4 flex flex-wrap gap-5 text-xs text-muted-foreground">
            <span className="flex gap-1.5">
              <MapPin className="size-4" />
              {bus.locality}, {bus.district}
            </span>
            <span className="flex gap-1.5">
              <Users className="size-4" />
              {bus.capacity} passengers · {bus.seating_configuration}
            </span>
            <span className="flex gap-1.5">
              <Star className="size-4 fill-warning text-warning" />
              {bus.rating} ({bus.review_count} reviews)
            </span>
          </div>
        </div>
        <SaveButton busId={bus.id} />
      </div>
      <div className="mt-7 grid items-start gap-9 lg:grid-cols-[1fr_340px]">
        <div>
          <div className="aspect-[1.55] overflow-hidden rounded-lg bg-muted">
            <img
              src={current?.image_url ?? "/images/hero-bus.jpg"}
              alt={`${bus.name} ${current?.category ?? "exterior"}`}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="my-4 flex flex-wrap gap-2">
            {[{ value: "all", label: "All photos" }, ...IMAGE_CATEGORIES].map((c) => (
              <Button
                key={c.value}
                size="sm"
                variant={category === c.value ? "default" : "secondary"}
                onClick={() => {
                  setCategory(c.value);
                  setImage(0);
                }}
              >
                {c.label}
              </Button>
            ))}
          </div>
          <div className="flex gap-3 overflow-x-auto pb-3">
            {photos.map((p, i) => (
              <Button
                key={p.id}
                variant="ghost"
                aria-label={`View ${p.category} photo ${i + 1}`}
                className={`h-20 w-28 shrink-0 overflow-hidden rounded p-0 ${image === i ? "ring-2 ring-primary ring-offset-2" : ""}`}
                onClick={() => setImage(i)}
              >
                <img src={p.image_url} alt={p.category} className="h-full w-full object-cover" />
              </Button>
            ))}
          </div>
          <section className="mt-7 border-t pt-7">
            <h2 className="text-2xl">A little about your ride</h2>
            <p className="mt-4 text-sm leading-7 text-muted-foreground">{bus.description}</p>
            <p className="mt-3 text-xs text-muted-foreground">
              Registration: {bus.registration_display ?? "On request"}
            </p>
          </section>
          <section className="mt-8 border-t pt-7">
            <h2 className="text-2xl">Comfort comes along</h2>
            <div className="mt-6 grid grid-cols-2 gap-5 sm:grid-cols-3">
              {bus.amenities.map((a) => (
                <div key={a.id} className="flex items-center gap-3 text-xs">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded bg-primary-soft text-primary">
                    <AmenityIcon name={a.icon} />
                  </span>
                  {a.name}
                </div>
              ))}
            </div>
          </section>
          <section className="mt-9 border-t pt-7">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl">Packages for your plans</h2>
              <Button variant="link" size="sm" onClick={() => setContact(true)}>
                Customize
                <ArrowRight />
              </Button>
            </div>
            <div className="mt-5 space-y-4">
              {bus.packages.map((p) => (
                <article key={p.id} className="rounded-lg border p-5">
                  <div className="flex justify-between gap-4">
                    <div>
                      <h3 className="font-sans text-sm font-bold">{p.name}</h3>
                      <p className="mt-1 text-xs text-muted-foreground">{p.duration}</p>
                    </div>
                    <p className="font-bold">{formatINR(p.price)}</p>
                  </div>
                  <p className="my-3 text-xs leading-6 text-muted-foreground">{p.description}</p>
                  <div className="flex flex-wrap gap-3">
                    {p.included_services.map((s) => (
                      <span key={s} className="flex items-center gap-1 text-[10px] text-primary">
                        <Check className="size-3" />
                        {s}
                      </span>
                    ))}
                  </div>
                  <p className="mt-4 text-[10px] text-muted-foreground">
                    Additional conditions: {p.additional_conditions.join(" · ")}
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-4"
                    onClick={() => setContact(true)}
                  >
                    Request this package
                  </Button>
                </article>
              ))}
            </div>
          </section>
        </div>
        <aside className="space-y-6 lg:sticky lg:top-5">
          <div className="rounded-lg border bg-card p-6 shadow-card">
            <p className="text-xs text-muted-foreground">Starting rental price</p>
            <p className="mt-2 text-3xl font-bold">
              {formatINR(bus.starting_price)}
              <span className="text-sm font-normal text-muted-foreground"> / day</span>
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              {bus.price_per_km ? `${formatINR(bus.price_per_km)} / km on custom routes` : ""}
            </p>
            <Button
              className="mt-5 w-full bg-accent text-accent-foreground hover:bg-accent/90"
              onClick={() => setContact(true)}
            >
              <MessageCircle />
              Contact operator
            </Button>
            <p className="mt-3 text-center text-[10px] text-muted-foreground">
              No payment needed to request a quote
            </p>
          </div>
          <div className="rounded-lg border bg-card p-5">
            <h2 className="mb-4 font-sans text-base font-bold">Check your dates</h2>
            <AvailabilityCalendar
              records={bus.availability}
              selected={date ? [date] : []}
              onSelect={setDate}
            />
            {date && (
              <Button variant="outline" className="mt-4 w-full" onClick={() => setContact(true)}>
                Inquire for {date}
              </Button>
            )}
          </div>
          {operator && (
            <div className="rounded-lg border bg-card p-5">
              <p className="section-label">Your local operator</p>
              <Link to="/operators/$operatorId" params={{ operatorId: operator.id }}>
                <h3 className="mt-3 flex gap-2 font-sans text-base font-bold">
                  {operator.business_name}
                  {operator.is_verified && <BadgeCheck className="size-5 text-primary" />}
                </h3>
              </Link>
              <p className="mt-2 text-xs text-muted-foreground">
                {operator.years_in_service} years on Kerala roads
              </p>
              <p className="mt-4 text-xs leading-6 text-muted-foreground">{operator.description}</p>
              <div className="mt-4 flex gap-2">
                <Button asChild variant="outline" size="sm">
                  <a href={`tel:${operator.phone.replace(/\s/g, "")}`}>
                    <Phone />
                    Call
                  </a>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <a
                    href={`https://wa.me/${operator.phone.replace(/\D/g, "")}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    WhatsApp
                  </a>
                </Button>
              </div>
              <p className="mt-3 text-[10px] text-muted-foreground">
                Contact details are illustrative demo data.
              </p>
            </div>
          )}
        </aside>
      </div>
      <InquiryDialog bus={bus} open={contact} onOpenChange={setContact} startDate={date} />
    </div>
  );
}
