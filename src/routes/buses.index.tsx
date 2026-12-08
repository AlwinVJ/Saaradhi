import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Search, SlidersHorizontal, LayoutGrid, List, X } from "lucide-react";
import { catalogQuery, customerQuery, searchQuery, pageHead } from "@/lib/marketplace";
import { boundaries, EmptyState } from "@/components/common/States";
import { BusCard } from "@/components/buses/BusCard";
import { Button } from "@/components/ui/button";
import { BUS_CATEGORIES } from "@/constants";
import type { BusCategory, BusSearchParams, BusSort } from "@/types";
interface SearchValues {
  q?: string;
  district?: string;
  locality?: string;
  start_date?: string;
  end_date?: string;
  passengers?: number;
  max_budget?: number;
  min_budget?: number;
  category?: string;
  amenities?: string[];
  sort?: string;
  availability?: string;
}
function validateSearch(s: Record<string, unknown>): SearchValues {
  const out: SearchValues = {};
  for (const k of [
    "q",
    "district",
    "locality",
    "start_date",
    "end_date",
    "category",
    "sort",
    "availability",
  ] as const) {
    if (typeof s[k] === "string") out[k] = s[k];
  }
  for (const k of ["passengers", "max_budget", "min_budget"] as const) {
    if (Number(s[k]) > 0) out[k] = Number(s[k]);
  }
  if (Array.isArray(s["amenities"]))
    out.amenities = s["amenities"].filter((a): a is string => typeof a === "string");
  return out;
}
function params(s: SearchValues): BusSearchParams {
  const { category, sort, availability, max_budget, min_budget, passengers, ...rest } = s;
  return {
    ...rest,
    ...(max_budget && max_budget > 0 ? { max_budget } : {}),
    ...(min_budget && min_budget > 0 ? { min_budget } : {}),
    ...(passengers && passengers > 0 ? { passengers } : {}),
    ...(BUS_CATEGORIES.some((c) => c.value === category)
      ? { categories: [category as BusCategory] }
      : {}),
    ...(["price_asc", "price_desc", "capacity", "recent"].includes(sort ?? "")
      ? { sort: sort as BusSort }
      : {}),
    ...(availability === "available" ? { availability: "available" as const } : {}),
  };
}
export const Route = createFileRoute("/buses/")({
  validateSearch,
  loaderDeps: ({ search }) => search,
  loader: async ({ context, deps }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(catalogQuery),
      context.queryClient.ensureQueryData(customerQuery),
    ]);
    return context.queryClient.ensureQueryData(searchQuery(params(deps)));
  },
  ...boundaries,
  head: () =>
    pageHead(
      "Find your tourist bus",
      "Search Kerala tourist buses by locality, date, budget, passenger capacity and amenities.",
    ),
  component: Browse,
});
function Browse() {
  const search = Route.useSearch();
  const { data: buses } = useSuspenseQuery(searchQuery(params(search)));
  const { data } = useSuspenseQuery(catalogQuery);
  const nav = useNavigate({ from: "/buses/" });
  const [filters, setFilters] = useState(false);
  const [list, setList] = useState(false);
  const update = (patch: Partial<SearchValues>) =>
    void nav({ search: { ...search, ...patch }, replace: true });
  const districts = data.locations.filter((l) => l.type === "district");
  return (
    <div className="container-page py-9">
      <p className="section-label">The journey starts here</p>
      <h1 className="mt-2 text-4xl">Find your perfect bus</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        Independent Kerala operators. A bus for every group.
      </p>
      <form
        className="mt-7 flex items-center gap-3 rounded-lg border bg-card p-3"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          update({ q: String(f.get("q")) });
        }}
      >
        <Search className="ml-2 size-5 text-muted-foreground" />
        <input
          key={search.q}
          name="q"
          defaultValue={search.q}
          placeholder="Bus name, operator, district or locality"
          aria-label="Search buses"
          className="min-w-0 flex-1 bg-transparent text-sm outline-none"
        />
        <Button type="submit">Search</Button>
      </form>
      <div className="mt-8 grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className={`${filters ? "block" : "hidden"} lg:block`}>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-sans font-bold">Filters</h2>
            <Button variant="link" size="sm" onClick={() => void nav({ search: {} })}>
              Reset all
            </Button>
          </div>
          <div className="space-y-5">
            <label className="field">
              District
              <select
                value={search.district ?? ""}
                onChange={(e) => update({ district: e.target.value, locality: "" })}
              >
                <option value="">All Kerala</option>
                {districts.map((d) => (
                  <option key={d.id}>{d.name}</option>
                ))}
              </select>
            </label>
            <label className="field">
              Locality
              <select
                value={search.locality ?? ""}
                onChange={(e) => update({ locality: e.target.value })}
              >
                <option value="">All localities</option>
                {data.locations
                  .filter(
                    (l) =>
                      l.type !== "district" && (!search.district || l.district === search.district),
                  )
                  .map((l) => (
                    <option key={l.id}>{l.name}</option>
                  ))}
              </select>
            </label>
            <label className="field">
              Departure
              <input
                type="date"
                value={search.start_date ?? ""}
                onChange={(e) => update({ start_date: e.target.value })}
              />
            </label>
            <label className="field">
              Return
              <input
                type="date"
                min={search.start_date}
                value={search.end_date ?? ""}
                onChange={(e) => update({ end_date: e.target.value })}
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="field">
                Min ₹ / day
                <input
                  type="number"
                  min="0"
                  value={search.min_budget ?? ""}
                  onChange={(e) => update({ min_budget: Number(e.target.value) })}
                />
              </label>
              <label className="field">
                Max ₹ / day
                <input
                  type="number"
                  min="0"
                  value={search.max_budget ?? ""}
                  onChange={(e) => update({ max_budget: Number(e.target.value) })}
                />
              </label>
            </div>
            <label className="field">
              Passengers
              <input
                type="number"
                min="1"
                value={search.passengers ?? ""}
                placeholder="Any capacity"
                onChange={(e) => update({ passengers: Number(e.target.value) })}
              />
            </label>
            <label className="field">
              Bus category
              <select
                value={search.category ?? ""}
                onChange={(e) => update({ category: e.target.value })}
              >
                <option value="">All categories</option>
                {BUS_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              Availability
              <select
                value={search.availability ?? ""}
                onChange={(e) => update({ availability: e.target.value })}
              >
                <option value="">Any status</option>
                <option value="available">Available on selected dates</option>
              </select>
            </label>
            <div className="border-t pt-5">
              <p className="mb-4 text-xs font-bold">Amenities</p>
              <div className="space-y-3">
                {data.amenities.map((a) => (
                  <label
                    key={a.id}
                    className="flex items-center gap-2 text-xs text-muted-foreground"
                  >
                    <input
                      type="checkbox"
                      checked={search.amenities?.includes(a.id) ?? false}
                      onChange={(e) =>
                        update({
                          amenities: e.target.checked
                            ? [...(search.amenities ?? []), a.id]
                            : (search.amenities ?? []).filter((id) => id !== a.id),
                        })
                      }
                    />
                    {a.name}
                  </label>
                ))}
              </div>
            </div>
          </div>
        </aside>
        <section>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm">
              <b>{buses.length} buses</b>
              <span className="ml-2 text-muted-foreground">
                {search.district || "across Kerala"}
              </span>
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                className="lg:hidden"
                size="sm"
                onClick={() => setFilters(!filters)}
              >
                <SlidersHorizontal />
                Filters
              </Button>
              <select
                className="rounded border bg-card p-2 text-xs"
                aria-label="Sort buses"
                value={search.sort ?? "recent"}
                onChange={(e) => update({ sort: e.target.value })}
              >
                <option value="recent">Recently added</option>
                <option value="price_asc">Price: low to high</option>
                <option value="price_desc">Price: high to low</option>
                <option value="capacity">Passenger capacity</option>
              </select>
              <Button
                variant={list ? "ghost" : "secondary"}
                size="icon"
                aria-label="Grid view"
                onClick={() => setList(false)}
              >
                <LayoutGrid />
              </Button>
              <Button
                variant={list ? "secondary" : "ghost"}
                size="icon"
                aria-label="List view"
                onClick={() => setList(true)}
              >
                <List />
              </Button>
            </div>
          </div>
          {search.q && (
            <Button
              variant="secondary"
              size="sm"
              className="mb-4"
              onClick={() => update({ q: "" })}
            >
              {search.q}
              <X />
            </Button>
          )}
          {buses.length ? (
            <div className={`grid gap-6 ${list ? "" : "md:grid-cols-2"}`}>
              {buses.map((bus) => (
                <BusCard
                  key={bus.id}
                  bus={bus}
                  operator={data.operators.find((o) => o.id === bus.operator_id)}
                  list={list}
                />
              ))}
            </div>
          ) : (
            <EmptyState />
          )}
          <p className="mt-8 text-xs text-muted-foreground">
            Starting prices are indicative. Fuel, tolls and other charges vary by package. Confirm
            all details with the operator.
          </p>
        </section>
      </div>
    </div>
  );
}
