import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Plus, ArrowRight, BusFront, CheckCircle, Inbox, CalendarDays } from "lucide-react";
import { portalQuery, pageHead } from "@/lib/marketplace";
import { boundaries } from "@/components/common/States";
import { Button } from "@/components/ui/button";
import { fmtDate, formatINR } from "@/utils/format";
export const Route = createFileRoute("/operator/dashboard")({
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(portalQuery(context.user.operator_id)),
  ...boundaries,
  head: () =>
    pageHead("Operator overview", "Manage your tourist bus fleet, inquiries and upcoming trips."),
  component: Dashboard,
});
function Dashboard() {
  const { user } = Route.useRouteContext();
  const { data } = useSuspenseQuery(portalQuery(user.operator_id));
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="section-label">Welcome back, {user.full_name.split(" ")[0]}</p>
          <h1 className="mt-2 text-3xl">Your fleet at a glance</h1>
        </div>
        <Button asChild>
          <Link to="/operator/buses/new">
            <Plus />
            Add a bus
          </Link>
        </Button>
      </div>
      <div className="mt-7 grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[
          { label: "Total listed buses", value: data.buses.length, icon: BusFront },
          {
            label: "Active listings",
            value: data.buses.filter((b) => b.is_active).length,
            icon: CheckCircle,
          },
          {
            label: "Pending inquiries",
            value: data.inquiries.filter((i) => i.status === "new").length,
            icon: Inbox,
          },
          {
            label: "Upcoming bookings",
            value: data.bookings.filter((b) => b.status === "confirmed").length,
            icon: CalendarDays,
          },
        ].map((s) => (
          <div key={s.label} className="rounded-lg border bg-card p-5">
            <s.icon className="mb-4 size-5 text-primary" />
            <b className="text-3xl">{s.value}</b>
            <p className="mt-2 text-xs text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>
      <section className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl">Recent inquiries</h2>
          <Button asChild variant="link" size="sm">
            <Link to="/operator/inquiries">
              View all
              <ArrowRight />
            </Link>
          </Button>
        </div>
        <div className="mt-5 divide-y border-y">
          {data.inquiries.slice(0, 3).map((i) => (
            <div key={i.id} className="flex flex-wrap justify-between gap-3 py-5">
              <div>
                <b className="text-sm">{data.buses.find((b) => b.id === i.bus_id)?.name}</b>
                <p className="mt-2 text-xs text-muted-foreground">
                  {i.pickup_locality} → {i.destination} · {i.passenger_count} passengers
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs">
                  {fmtDate(i.start_date)} – {fmtDate(i.end_date)}
                </p>
                <p className="mt-2 text-xs font-bold text-primary">
                  {formatINR(i.budget)} · {i.status}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
      <section className="mt-9">
        <h2 className="text-2xl">Upcoming trips</h2>
        {data.bookings.map((b) => (
          <div
            className="mt-4 flex flex-wrap justify-between gap-3 border-b pb-4 text-sm"
            key={b.id}
          >
            <b>{data.buses.find((x) => x.id === b.bus_id)?.name}</b>
            <span>{fmtDate(b.start_date)}</span>
            <span className="capitalize text-primary">{b.status}</span>
          </div>
        ))}
      </section>
      <section className="mt-9">
        <h2 className="text-2xl">Recently updated listings</h2>
        {[...data.buses]
          .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
          .slice(0, 3)
          .map((b) => (
            <Link
              key={b.id}
              to="/operator/buses/$busId/edit"
              params={{ busId: b.id }}
              className="mt-4 flex justify-between border-b pb-4 text-sm"
            >
              <b>{b.name}</b>
              <span className="text-muted-foreground">Updated {fmtDate(b.updated_at)}</span>
            </Link>
          ))}
        <Button asChild variant="outline" className="mt-5">
          <Link to="/operator/availability">
            <CalendarDays />
            Manage availability
          </Link>
        </Button>
      </section>
    </>
  );
}
