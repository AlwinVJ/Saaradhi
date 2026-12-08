import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { BadgeCheck, MapPin, Star, ArrowUpRight } from "lucide-react";
import { catalogQuery, pageHead } from "@/lib/marketplace";
import { boundaries } from "@/components/common/States";
export const Route = createFileRoute("/operators/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQuery),
  ...boundaries,
  head: () =>
    pageHead(
      "Meet our operators",
      "Discover independent Kerala tourist bus operators and their fleets.",
    ),
  component: Operators,
});
function Operators() {
  const { data } = useSuspenseQuery(catalogQuery);
  return (
    <div className="container-page py-12">
      <p className="section-label">Local expertise. Personal service.</p>
      <h1 className="mt-3 text-4xl">Meet our bus operators</h1>
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {data.operators.map((o) => (
          <Link
            key={o.id}
            to="/operators/$operatorId"
            params={{ operatorId: o.id }}
            className="rounded-lg border bg-card p-7"
          >
            <div className="flex items-center gap-3">
              <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-xl font-bold text-primary">
                {o.business_name[0]}
              </span>
              <h2 className="font-sans text-xl font-bold">{o.business_name}</h2>
              {o.is_verified && <BadgeCheck className="size-5 text-primary" />}
              <ArrowUpRight className="ml-auto size-5" />
            </div>
            <p className="my-4 text-sm leading-7 text-muted-foreground">{o.description}</p>
            <p className="flex flex-wrap items-center gap-4 text-xs">
              <span className="flex gap-1">
                <MapPin className="size-3" />
                {o.locality}
              </span>
              <span className="flex gap-1">
                <Star className="size-3 text-warning" />
                {o.rating} · {o.review_count} reviews
              </span>
              <span>{o.years_in_service} years in service</span>
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
