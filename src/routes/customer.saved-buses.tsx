import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { catalogQuery, customerQuery, pageHead } from "@/lib/marketplace";
import { boundaries, EmptyState } from "@/components/common/States";
import { BusCard } from "@/components/buses/BusCard";
export const Route = createFileRoute("/customer/saved-buses")({
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(catalogQuery);
    return context.queryClient.ensureQueryData(customerQuery);
  },
  ...boundaries,
  head: () => pageHead("Saved buses", "Your shortlisted Kerala tourist buses."),
  component: Saved,
});
function Saved() {
  const { data } = useSuspenseQuery(customerQuery);
  const { data: c } = useSuspenseQuery(catalogQuery);
  return (
    <div className="py-8">
      <h1 className="text-3xl">Your saved buses</h1>
      {data.buses.length ? (
        <div className="mt-7 grid gap-6 md:grid-cols-3">
          {data.buses.map((b) => (
            <BusCard
              key={b.id}
              bus={b}
              operator={c.operators.find((o) => o.id === b.operator_id)}
            />
          ))}
        </div>
      ) : (
        <EmptyState title="Nothing saved yet" detail="Tap the heart on a bus to shortlist it." />
      )}
    </div>
  );
}
