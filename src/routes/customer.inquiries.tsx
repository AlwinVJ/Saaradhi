import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { catalogQuery, customerQuery, pageHead } from "@/lib/marketplace";
import { boundaries } from "@/components/common/States";
import { INQUIRY_STATUS_LABEL } from "@/constants";
import { formatINR, fmtDate } from "@/utils/format";
export const Route = createFileRoute("/customer/inquiries")({
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(catalogQuery);
    return context.queryClient.ensureQueryData(customerQuery);
  },
  ...boundaries,
  head: () => pageHead("Inquiries and bookings", "Track your quote requests and booking requests."),
  component: Inquiries,
});
function Inquiries() {
  const { data } = useSuspenseQuery(customerQuery);
  const { data: c } = useSuspenseQuery(catalogQuery);
  const bus = (id: string) => c.buses.find((b) => b.id === id)?.name ?? "Bus listing";
  return (
    <div className="grid gap-10 py-8 lg:grid-cols-2">
      <section>
        <h1 className="text-3xl">Previous inquiries</h1>
        <div className="mt-6 space-y-4">
          {data.inquiries.map((i) => (
            <article key={i.id} className="rounded-lg border bg-card p-5">
              <div className="flex justify-between">
                <b>{bus(i.bus_id)}</b>
                <span className="rounded bg-accent-soft px-2 py-1 text-[10px]">
                  {INQUIRY_STATUS_LABEL[i.status]}
                </span>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                {fmtDate(i.start_date)} – {fmtDate(i.end_date)} · {i.passenger_count} passengers ·{" "}
                {formatINR(i.budget)}
              </p>
              <p className="mt-2 text-sm">
                {i.pickup_locality} → {i.destination}
              </p>
              {i.conversation_id && (
                <Link
                  to="/messages/$conversationId"
                  params={{ conversationId: i.conversation_id }}
                  className="mt-3 inline-block text-xs font-semibold text-primary"
                >
                  Open conversation
                </Link>
              )}
            </article>
          ))}
        </div>
      </section>
      <section>
        <h2 className="text-3xl">Booking requests</h2>
        <div className="mt-6 space-y-4">
          {data.bookings.map((b) => (
            <article key={b.id} className="rounded-lg border bg-card p-5">
              <div className="flex justify-between">
                <b>{bus(b.bus_id)}</b>
                <span className="text-xs capitalize text-primary">{b.status}</span>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                {fmtDate(b.start_date)} – {fmtDate(b.end_date)} · {b.passenger_count} passengers
              </p>
              <p className="mt-2 font-bold">{formatINR(b.agreed_price)}</p>
            </article>
          ))}
        </div>
        <p className="mt-5 text-xs text-muted-foreground">
          A booking is confirmed only after your operator accepts it.
        </p>
      </section>
    </div>
  );
}
