import { describe, it, expect } from "vitest";
import { mockBuses } from "@/services/mock/data";
import { filterBuses, isFreeForRange } from "@/utils/filterBuses";
import type { Bus } from "@/types";
const komban = mockBuses.find((b) => b.id === "bus-1");
if (!komban) throw new Error("Missing test bus");
const bus: Bus = {
  ...komban,
  availability: [
    { id: "a", bus_id: komban.id, date: "2026-12-12", status: "available" },
    { id: "b", bus_id: komban.id, date: "2026-12-13", status: "booked" },
    { id: "c", bus_id: komban.id, date: "2026-12-14", status: "on_request" },
  ],
};
describe("Combined marketplace discovery", () => {
  it("combines Kochi, date, budget, 40-passenger capacity and amenities", () => {
    expect(
      filterBuses([bus], {
        locality: "Kochi",
        start_date: "2026-12-12",
        end_date: "2026-12-12",
        max_budget: 15000,
        passengers: 40,
        amenities: ["am-ac", "am-woofer"],
      }).map((b) => b.id),
    ).toEqual(["bus-1"]);
    expect(filterBuses([bus], { locality: "Kochi", max_budget: 14000, passengers: 40 })).toEqual(
      [],
    );
  });
  it("excludes any booked, maintenance or unavailable date in a range", () => {
    for (const status of ["booked", "maintenance", "unavailable"] as const) {
      expect(
        isFreeForRange(
          { ...bus, availability: [{ id: "x", bus_id: bus.id, date: "2026-12-12", status }] },
          "2026-12-12",
          "2026-12-12",
        ),
      ).toBe(false);
    }
    expect(isFreeForRange(bus, "2026-12-12", "2026-12-13")).toBe(false);
  });
  it("keeps on-request dates distinct from guaranteed booking", () => {
    expect(isFreeForRange(bus, "2026-12-14")).toBe(true);
    expect(bus.availability.find((a) => a.date === "2026-12-14")?.status).toBe("on_request");
  });
  it("requires every requested amenity rather than just one", () => {
    expect(filterBuses([bus], { amenities: ["am-ac", "am-washroom"] })).toEqual([]);
  });
  it("searches independent operator names", () => {
    expect(
      filterBuses([bus], { q: "Green Valley" }, { "op-1": "Green Valley Holidays" }).map(
        (b) => b.id,
      ),
    ).toEqual(["bus-1"]);
  });
  it("sorts on price and passenger capacity", () => {
    const other = { ...bus, id: "other", starting_price: 5000, capacity: 17 };
    expect(filterBuses([bus, other], { sort: "price_asc" }).map((b) => b.starting_price)).toEqual([
      5000, 14500,
    ]);
    expect(filterBuses([other, bus], { sort: "price_desc" }).map((b) => b.starting_price)).toEqual([
      14500, 5000,
    ]);
    expect(filterBuses([other, bus], { sort: "capacity" }).map((b) => b.capacity)).toEqual([
      49, 17,
    ]);
  });
});
