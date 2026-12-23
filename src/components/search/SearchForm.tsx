import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { MapPin, CalendarDays, Users, Search, ChevronDown,SlidersHorizontal,ShieldCheck, } from "lucide-react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { catalogQuery } from "@/lib/marketplace";
import { Button } from "@/components/ui/button";
import { BUS_CATEGORIES } from "@/constants";
import { toISODate } from "@/utils/format";
export function SearchForm() {
  const { data } = useSuspenseQuery(catalogQuery);
  const nav = useNavigate();
  const [more, setMore] = useState(false);
  return (
    <form
      className="relative rounded-2xl border border-border/90 bg-card p-5 text-foreground shadow-lift md:p-7"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        void nav({
          to: "/buses",
          search: {
            q: String(f.get("pickup") ?? ""),
            start_date: String(f.get("start") ?? ""),
            end_date: String(f.get("end") ?? ""),
            ...(Number(f.get("passengers")) > 0 ? { passengers: Number(f.get("passengers")) } : {}),
            ...(Number(f.get("budget")) > 0 ? { max_budget: Number(f.get("budget")) } : {}),
            category: String(f.get("category") ?? ""),
          },
        });
      }}
    >
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-xl font-medium text-foreground md:text-[22px]">
          Where’s your next journey?
        </h2>
        <span className="hidden text-xs font-medium text-foreground/80 sm:block">
          Your group. Your route. Your bus.
        </span>
      </div>
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_0.95fr_auto]">
        <label className="search-field sm:col-span-2 lg:col-span-1">
          <span>
            <MapPin />
            Pickup location
          </span>
          <input name="pickup" list="kerala-places" placeholder="District or locality" />
          <datalist id="kerala-places">
            {data.locations.map((l) => (
              <option value={l.name} key={l.id} />
            ))}
          </datalist>
        </label>
        <label className="search-field">
          <span>
            <CalendarDays />
            Departure
          </span>
          <input type="date" name="start" min={toISODate(new Date())} aria-label="Departure date" className="cursor-pointer" />
        </label>
        <label className="search-field">
          <span>
            <CalendarDays />
            Return
          </span>
          <input type="date" name="end" min={toISODate(new Date())} aria-label="Return date" className="cursor-pointer" />
        </label>
        <label className="search-field">
          <span>
            <Users />
            Passengers
          </span>
          <input type="number" min="1" name="passengers" placeholder="How many?" />
        </label>
        <Button
          type="submit"
          className="h-12 self-end bg-accent px-3 text-accent-foreground hover:bg-accent/90 md:h-14 md:px-6"
        >
          <Search />
          Search buses
        </Button>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-4 ">
        <Button
          type="button"
          variant="link"
          aria-expanded={more}
          className="h-auto gap-2 p-0 text-xs font-semibold text-foreground/85 no-underline hover:text-primary hover:no-underline"
          onClick={() => setMore(!more)}
        >
          <SlidersHorizontal className="size-3.5" />

          Budget & bus category
          <ChevronDown className={`size-3.5 transition-transform ${more ? "rotate-180" : ""}`} />
        </Button>
        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <ShieldCheck className="size-3.5" />
          No booking fees. Talk directly to operators.
        </span>
      </div>
      <div className={more ? "mt-4 grid gap-4 border-t border-border/60 pt-4 sm:grid-cols-2" : "hidden"}>
        <label className="field">
          Maximum budget / day (₹)
          <input name="budget" type="number" min="0" placeholder="Any budget" />
        </label>
        <label className="field">
          Bus category
          <select name="category">
            <option value="">All categories</option>
            {BUS_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
      </div>
    </form>
  );
}
