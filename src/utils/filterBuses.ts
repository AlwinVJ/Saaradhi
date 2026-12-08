import type { Bus, BusSearchParams } from "@/types";
import { datesBetween, toISODate } from "./format";

const BLOCKING = new Set(["booked", "unavailable", "maintenance"]);

/** True when no date in the range is booked, unavailable or under maintenance. */
export function isFreeForRange(bus: Bus, start?: string, end?: string): boolean {
  if (!start) return true;
  const range = datesBetween(start, end && end >= start ? end : start);
  return range.every(
    (d) => !BLOCKING.has(bus.availability.find((a) => a.date === d)?.status ?? "available"),
  );
}

export function filterBuses(
  buses: Bus[],
  p: BusSearchParams,
  operatorNames: Record<string, string> = {},
  today = toISODate(new Date()),
): Bus[] {
  const q = p.q?.trim().toLowerCase();
  const res = buses.filter((b) => {
    if (q) {
      const hay = [b.name, b.district, b.locality, operatorNames[b.operator_id] ?? ""]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (p.district && b.district !== p.district) return false;
    if (p.locality && b.locality !== p.locality) return false;
    if (p.min_budget !== undefined && b.starting_price < p.min_budget) return false;
    if (p.max_budget !== undefined && b.starting_price > p.max_budget) return false;
    if (p.passengers !== undefined && b.capacity < p.passengers) return false;
    if (p.categories?.length && !p.categories.includes(b.category)) return false;
    if (p.amenities?.length && !p.amenities.every((id) => b.amenities.some((a) => a.id === id)))
      return false;
    if (p.start_date && !isFreeForRange(b, p.start_date, p.end_date)) return false;
    if (!p.start_date && p.availability === "available" && !isFreeForRange(b, today, today))
      return false;
    return true;
  });
  const sorted = [...res];
  switch (p.sort) {
    case "price_asc":
      sorted.sort((a, b) => a.starting_price - b.starting_price);
      break;
    case "price_desc":
      sorted.sort((a, b) => b.starting_price - a.starting_price);
      break;
    case "capacity":
      sorted.sort((a, b) => b.capacity - a.capacity);
      break;
    case "recent":
      sorted.sort((a, b) => b.created_at.localeCompare(a.created_at));
      break;
  }
  return sorted;
}
