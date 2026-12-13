import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { portalQuery, pageHead } from "@/lib/marketplace";
import { boundaries } from "@/components/common/States";
import { AvailabilityCalendar } from "@/components/buses/AvailabilityCalendar";
import { availabilityService } from "@/services/api/availabilityService";
import { Button } from "@/components/ui/button";
import { AVAILABILITY_META } from "@/constants";
import type { AvailabilityStatus } from "@/types";
export const Route = createFileRoute("/operator/availability")({
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(portalQuery(context.user.operator_id)),
  ...boundaries,
  head: () =>
    pageHead(
      "Fleet availability",
      "Manage available dates, booking blocks and maintenance for your fleet.",
    ),
  component: Availability,
});
function Availability() {
  const { user } = Route.useRouteContext();
  const { data } = useSuspenseQuery(portalQuery(user.operator_id));
  const [id, setId] = useState(data.buses[0]?.id ?? "");
  const [dates, setDates] = useState<string[]>([]);
  const [status, setStatus] = useState<AvailabilityStatus>("available");
  const [busy, setBusy] = useState(false);
  const q = useQueryClient();
  const bus = data.buses.find((b) => b.id === id);
  return (
    <>
      <h1 className="text-3xl">Fleet availability</h1>
      <div className="mt-7 grid gap-7 md:grid-cols-[1.4fr_1fr]">
        <div className="rounded-lg border bg-card p-6">
          <label className="field mb-6">
            Select bus
            <select
              value={id}
              onChange={(e) => {
                setId(e.target.value);
                setDates([]);
              }}
            >
              {data.buses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
          {bus && (
            <AvailabilityCalendar
              records={bus.availability}
              editable
              selected={dates}
              onSelect={(date) =>
                setDates((d) => (d.includes(date) ? d.filter((x) => x !== date) : [...d, date]))
              }
            />
          )}
        </div>
        <div>
          <h2 className="text-2xl">Update selected dates</h2>
          <p className="mt-4 text-xs text-muted-foreground">{dates.length} dates selected</p>
          <div className="my-5 flex flex-wrap gap-2">
            {dates.map((d) => (
              <span key={d} className="rounded bg-primary-soft px-2 py-1 text-[10px]">
                {d}
              </span>
            ))}
          </div>
          <label className="field">
            Date status
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as AvailabilityStatus)}
            >
              {Object.entries(AVAILABILITY_META).map(([value, m]) => (
                <option key={value} value={value}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>
          <Button
            className="mt-5"
            disabled={!dates.length || busy}
            onClick={async () => {
              setBusy(true);
              try {
                await availabilityService.setDates(id, dates, status);
                await q.invalidateQueries();
                setDates([]);
                toast.success("Availability updated");
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "Saving…" : "Save availability"}
          </Button>
        </div>
      </div>
    </>
  );
}
