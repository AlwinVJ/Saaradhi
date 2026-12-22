import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  Search,
  Church,
  Mountain,
  Compass,
  Users,
  Tent,
  Camera,
  Sun,
  Route as RouteIcon,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, boundaries } from "@/components/common/States";
import { TripCard } from "@/components/trips/TripCard";
import { tripsQuery } from "@/lib/trips";
import { pageHead } from "@/lib/marketplace";
import type { TripSearch } from "@/types/trips";
import { TRIP_CATEGORIES } from "@/types/trips";
const icons = [Church, Mountain, Compass, Users, Tent, Camera, Sun, RouteIcon];
function searchValues(s: Record<string, unknown>): TripSearch {
  const result: TripSearch = {};
  for (const k of ["destination", "starting", "departure", "return_date", "category"] as const) {
    if (typeof s[k] === "string" && s[k]) result[k] = s[k];
  }
  for (const k of ["min_budget", "max_budget", "passengers", "duration"] as const) {
    const n = Number(s[k]);
    if (s[k] !== undefined && s[k] !== "" && Number.isFinite(n) && n >= 0) result[k] = n;
  }
  return result;
}
export const Route = createFileRoute("/find-my-trip/")({
  ssr: false,
  validateSearch: searchValues,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(tripsQuery(deps)),
  ...boundaries,
  head: () =>
    pageHead(
      "Find My Trip",
      "Discover planned group trips, pilgrimages and holidays from Kerala. Reserve seats and follow trip confirmation.",
    ),
  component: Discover,
});
function Discover() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(tripsQuery(search));
  const filtered = Object.values(search).some((v) => v !== undefined && v !== "");
  return (
    <>
      <section className="relative bg-primary text-primary-foreground">
        <img
          src="/images/bus-munnar.jpg"
          alt="Munnar tea gardens"
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-hero-overlay" />
        <div className="container-page relative py-16 md:py-20">
          <p className="text-xs font-bold uppercase">Saaradhi · Find My Trip</p>
          <h1 className="mt-5 max-w-xl text-4xl leading-tight md:text-5xl">
            Find Your Next Journey
          </h1>
          <p className="mt-5 max-w-xl text-sm leading-7">
            Discover exciting group trips, pilgrimages, and holiday packages. Reserve your seats and
            travel together.
          </p>
          <p className="mt-5 text-xs opacity-80">The Right Ride for Every Journey.</p>
        </div>
      </section>
      <div className="container-page">
        <form
          key={JSON.stringify(search)}
          className="relative -mt-5 grid gap-4 rounded-lg border bg-card p-5 shadow-card sm:grid-cols-2 lg:grid-cols-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void navigate({ to: ".", search: searchValues(Object.fromEntries(f)) });
          }}
        >
          <label className="field">
            Destination
            <input
              name="destination"
              placeholder="Where would you like to go?"
              defaultValue={search.destination}
            />
          </label>
          <label className="field">
            Starting location
            <input
              name="starting"
              placeholder="Kochi, Thrissur, Palakkad…"
              defaultValue={search.starting}
            />
          </label>
          <label className="field">
            Departure date
            <input type="date" name="departure" defaultValue={search.departure} />
          </label>
          <label className="field">
            Return date
            <input type="date" name="return_date" defaultValue={search.return_date} />
          </label>
          <label className="field">
            Trip category
            <select name="category" defaultValue={search.category ?? ""}>
              <option value="">All categories</option>
              {TRIP_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="field">
            Budget per person
            <div className="flex gap-2">
              <input
                name="min_budget"
                type="number"
                min="0"
                placeholder="Min ₹"
                aria-label="Minimum budget"
                defaultValue={search.min_budget}
              />
              <input
                name="max_budget"
                type="number"
                min="0"
                placeholder="Max ₹"
                aria-label="Maximum budget"
                defaultValue={search.max_budget}
              />
            </div>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="field">
              Passengers
              <input
                type="number"
                min="1"
                name="passengers"
                placeholder="Any"
                defaultValue={search.passengers}
              />
            </label>
            <label className="field">
              Duration (days)
              <input
                type="number"
                min="1"
                name="duration"
                placeholder="Any"
                defaultValue={search.duration}
              />
            </label>
          </div>
          <Button type="submit" className="self-end">
            <Search />
            Search trips
          </Button>
        </form>
        <section className="py-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl">A journey for every mood</h2>
            {filtered && (
              <Button variant="ghost" onClick={() => void navigate({ to: ".", search: {} })}>
                Clear filters
              </Button>
            )}
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
            {TRIP_CATEGORIES.map((c, i) => {
              const Icon = icons[i] ?? Compass;
              return (
                <Button
                  key={c}
                  variant={search.category === c ? "default" : "outline"}
                  className="h-20 flex-col gap-2 whitespace-normal px-1 text-[11px]"
                  onClick={() =>
                    void navigate({
                      to: ".",
                      search: (prev) => {
                        const { category, ...rest } = prev;
                        return category === c ? rest : { ...rest, category: c };
                      },
                    })
                  }
                >
                  <Icon className="size-5" />
                  {c}
                </Button>
              );
            })}
          </div>
        </section>
        {!filtered && (
          <section className="border-t py-9">
            <p className="section-label">Handpicked journeys</p>
            <h2 className="mt-2 text-3xl">Featured trips</h2>
            <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {data.trips
                .filter((t) => t.featured)
                .map((t) => (
                  <TripCard key={t.id} trip={t} bookings={data.bookings} />
                ))}
            </div>
          </section>
        )}
        <section className="border-t py-9">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="section-label">Pack your bags</p>
              <h2 className="mt-2 text-3xl">{filtered ? "Matching journeys" : "Upcoming trips"}</h2>
            </div>
            <p className="text-xs text-muted-foreground">
              {data.trips.length} trips · Earliest departures first
            </p>
          </div>
          <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {data.trips.map((t) => (
              <TripCard key={t.id} trip={t} bookings={data.bookings} />
            ))}
          </div>
          {!data.trips.length && (
            <EmptyState
              title="No matching journeys"
              detail="Try another destination, date or budget."
            />
          )}
        </section>
      </div>
      <section className="mt-8 bg-primary-soft py-12">
        <div className="container-page">
          <p className="section-label">Together, all the way</p>
          <h2 className="mt-2 text-3xl">How it works</h2>
          <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              "Discover a trip",
              "Choose your seats or request the entire bus",
              "Track booking progress",
              "Travel once the trip is confirmed",
            ].map((s, i) => (
              <div key={s}>
                <p className="text-sm font-bold text-primary">
                  0{i + 1}
                  <ArrowRight className="ml-2 inline size-4" />
                </p>
                <h3 className="mt-3 font-sans text-sm font-semibold leading-6">{s}</h3>
              </div>
            ))}
          </div>
          <p className="mt-8 border-t border-primary/20 pt-5 text-sm leading-7">
            Trips become eligible for confirmation at{" "}
            <strong>80% confirmed reserved occupancy</strong>. The operator then confirms the
            journey. Pending requests don’t count toward this threshold.
          </p>
        </div>
      </section>
    </>
  );
}
