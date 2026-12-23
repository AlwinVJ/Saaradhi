import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BadgeCheck,
  BusFront,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Star,
  Wallet,
  Compass,
  Users,
} from "lucide-react";
import { catalogQuery, pageHead } from "@/lib/marketplace";
import { boundaries } from "@/components/common/States";
import { SearchForm } from "@/components/search/SearchForm";
import { BusCard } from "@/components/buses/BusCard";
import { Button } from "@/components/ui/button";
import { BUS_CATEGORIES } from "@/constants";
import { POPULAR_DESTINATIONS } from "@/services/mock/locations";
import { mockTestimonials } from "@/services/mock/data";
export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Tourist bus rentals across Kerala",
      "Discover Kerala tourist buses, compare amenities and prices, and negotiate directly with independent operators.",
      "Saaradhi | The Right Ride for Every Journey.",
    ),
  loader: async ({ context }) => {
    return context.queryClient.ensureQueryData(catalogQuery);
  },
  ...boundaries,
  component: Home,
});
function Home() {
  const { data } = useSuspenseQuery(catalogQuery);
  return (
    <>
      <section className="relative min-h-[420px] overflow-hidden bg-primary text-primary-foreground md:min-h-[545px]">
        <img
          src="/images/hero-bus.jpg"
          alt="Luxury Kerala tourist coach on a scenic palm-lined road"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-hero-overlay" />
        <div className="container-page relative pb-28 pt-10 md:pb-32 md:pt-20">
          <p className="mb-5 flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-primary-foreground/95">
            <span className="h-px w-7 bg-accent" />
            The Right Ride for Every Journey
          </p>
          <h1 className="max-w-2xl text-4xl font-semibold leading-[1.1] text-primary-foreground sm:text-5xl md:text-6xl">
            Kerala tourist buses.
            <br />
            <span className="italic">Extraordinary journeys.</span>
          </h1>
          <p className="mt-5 max-w-lg text-sm leading-6 text-primary-foreground/95 md:mt-6 md:text-[15px] md:leading-7">
            College trips, family getaways, or a celebration on wheels. Find the right bus, meet the
            operator, and make it your own.
          </p>
          <div className="mt-6 flex flex-wrap gap-2.5 text-[11px] md:mt-8 md:text-xs">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary-foreground/25 bg-primary-foreground/10 px-3.5 py-1.5 font-medium text-primary-foreground backdrop-blur-[2px]">
              <BadgeCheck className="size-3.5 text-primary-foreground/90" />
              Verified operators
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-primary-foreground/25 bg-primary-foreground/10 px-3.5 py-1.5 font-medium text-primary-foreground backdrop-blur-[2px]">
              <Wallet className="size-3.5 text-primary-foreground/90" />
              Transparent pricing
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-primary-foreground/25 bg-primary-foreground/10 px-3.5 py-1.5 font-medium text-primary-foreground backdrop-blur-[2px]">
              <MessageCircle className="size-3.5 text-primary-foreground/90" />
              Direct conversations
            </span>
          </div>
        </div>
      </section>
      <div className="container-page relative z-10 -mt-20">
        <SearchForm />
      </div>
      <section className="container-page py-12">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="section-label">A seat for every kind of trip</p>
            <h2 className="mt-2 text-3xl">Find your kind of bus</h2>
          </div>
          <span className="hidden text-xs text-muted-foreground sm:block">
            Small groups to big adventures
          </span>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-6">
          {BUS_CATEGORIES.map((c, i) => (
            <Link
              key={c.value}
              to="/buses"
              search={{ category: c.value }}
              className="group flex flex-col items-center rounded-lg border bg-card px-3 py-5 text-center transition-colors hover:border-primary"
            >
              <span
                className={`mb-3 flex size-11 items-center justify-center rounded-full ${i % 2 ? "bg-accent-soft text-accent" : "bg-primary-soft text-primary"}`}
              >
                <BusFront className="size-5" />
              </span>
              <span className="text-xs font-bold">{c.label}</span>
              <span className="mt-1 text-[9px] leading-4 text-muted-foreground">{c.blurb}</span>
            </Link>
          ))}
        </div>
      </section>
      <section className="border-y bg-secondary/50 py-12">
        <div className="container-page">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="section-label">Great buses. Better memories.</p>
              <h2 className="mt-2 text-3xl">Meet your next ride</h2>
              <p className="mt-3 text-xs text-muted-foreground">
                A few favourites from trusted local operators.
              </p>
            </div>
            <Button asChild variant="link" className="px-0 text-xs">
              <Link to="/buses">
                Explore all buses
                <ArrowRight />
              </Link>
            </Button>
          </div>
          <div className="mt-7 grid gap-6 md:grid-cols-3">
            {[data.buses[0], data.buses[2], data.buses[4]]
              .filter((b) => b !== undefined)
              .map((bus) => (
                <BusCard
                  key={bus.id}
                  bus={bus}
                  operator={data.operators.find((o) => o.id === bus.operator_id)}
                />
              ))}
          </div>
        </div>
      </section>
      <section className="container-page py-14">
        <p className="section-label">Close to home. Far from ordinary.</p>
        <h2 className="mt-2 text-3xl">Where will Kerala take you?</h2>
        <div className="mt-7 grid grid-cols-2 gap-4 md:grid-cols-4">
          {POPULAR_DESTINATIONS.slice(0, 4).map((d) => (
            <Link
              to="/buses"
              search={{ district: d.district }}
              key={d.name}
              className="group relative aspect-[1.2] overflow-hidden rounded-lg bg-primary"
            >
              <img
                src={d.image}
                alt={`Tourist bus journeys around ${d.name}`}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-card-overlay" />
              <div className="absolute bottom-5 left-5 text-primary-foreground">
                <h3 className="text-2xl">{d.name}</h3>
                <p className="mt-1 text-[10px] opacity-90">{d.tagline}</p>
              </div>
              <ArrowRight className="absolute bottom-5 right-4 size-4 text-primary-foreground" />
            </Link>
          ))}
        </div>
      </section>
      <section className="bg-primary-soft py-12">
        <div className="container-page grid gap-10 md:grid-cols-[1fr_2fr]">
          <div>
            <p className="section-label">Less planning. More travelling.</p>
            <h2 className="mt-3 text-3xl">
              Your trip, in
              <br />
              three simple steps.
            </h2>
          </div>
          <div className="grid gap-8 sm:grid-cols-3">
            {[
              {
                icon: Compass,
                title: "Find your bus",
                body: "Compare real photos, facilities and rental packages.",
              },
              {
                icon: MessageCircle,
                title: "Talk it through",
                body: "Share your route and agree on a package directly.",
              },
              {
                icon: Users,
                title: "Travel together",
                body: "Confirm with your operator, pack up and hit the road.",
              },
            ].map((s, i) => (
              <div key={s.title}>
                <span className="text-xs text-primary/50">0{i + 1}</span>
                <s.icon className="my-4 size-6 text-primary" />
                <h3 className="font-sans text-sm font-bold">{s.title}</h3>
                <p className="mt-2 text-xs leading-6 text-muted-foreground">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="container-page py-14">
        <div className="flex items-end justify-between">
          <div>
            <p className="section-label">The people behind the wheel</p>
            <h2 className="mt-2 text-3xl">Local operators. Real connections.</h2>
          </div>
          <Button asChild variant="link">
            <Link to="/operators">
              Meet them
              <ArrowRight />
            </Link>
          </Button>
        </div>
        <div className="mt-7 grid gap-5 md:grid-cols-3">
          {data.operators.slice(0, 3).map((o) => (
            <Link
              to="/operators/$operatorId"
              params={{ operatorId: o.id }}
              key={o.id}
              className="flex items-center gap-4 rounded-lg border bg-card p-5"
            >
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-soft text-lg font-bold text-primary">
                {o.business_name.slice(0, 1)}
              </span>
              <div>
                <h3 className="flex items-center gap-1.5 font-sans text-sm font-bold">
                  {o.business_name}
                  <BadgeCheck className="size-4 text-primary" />
                </h3>
                <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="size-3" />
                  {o.locality} · {o.years_in_service} years
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>
      <section className="container-page border-t py-12">
        <p className="section-label text-center">Stories from the road</p>
        <h2 className="mt-2 text-center text-3xl">Good journeys, happy people.</h2>
        <div className="mt-8 grid gap-7 md:grid-cols-3">
          {mockTestimonials.map((t) => (
            <div key={t.id}>
              <div className="flex gap-1">
                {Array.from({ length: t.rating }, (_, i) => (
                  <Star key={i} className="size-3.5 fill-warning text-warning" />
                ))}
              </div>
              <p className="my-5 text-sm leading-7">“{t.quote}”</p>
              <p className="text-xs font-bold">{t.name}</p>
              <p className="mt-1 text-[10px] text-muted-foreground">
                {t.trip} · {t.locality}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-8 flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="size-4" />
          Illustrative reviews and listings for this marketplace preview
        </p>
      </section>
    </>
  );
}
