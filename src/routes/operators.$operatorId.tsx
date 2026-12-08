import { createFileRoute, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { BadgeCheck, MapPin, Star } from "lucide-react";
import { operatorQuery, customerQuery, pageHead } from "@/lib/marketplace";
import { boundaries } from "@/components/common/States";
import { BusCard } from "@/components/buses/BusCard";
export const Route = createFileRoute("/operators/$operatorId")({
  loader: async ({ context, params }) => {
    await context.queryClient.ensureQueryData(customerQuery);
    const data = await context.queryClient.ensureQueryData(operatorQuery(params.operatorId));
    if (!data.operator) throw notFound();
    return data;
  },
  ...boundaries,
  head: ({ loaderData }) =>
    pageHead(
      loaderData?.operator?.business_name ?? "Operator",
      loaderData?.operator?.description ?? "Explore a Kerala tourist bus operator and their fleet.",
    ),
  component: Profile,
});
function Profile() {
  const { operatorId } = Route.useParams();
  const { data } = useSuspenseQuery(operatorQuery(operatorId));
  const o = data.operator;
  if (!o) return null;
  return (
    <div className="container-page py-12">
      <p className="section-label">Independent Kerala operator</p>
      <h1 className="mt-3 flex items-center gap-3 text-4xl">
        {o.business_name}
        {o.is_verified && <BadgeCheck className="size-7 text-primary" />}
      </h1>
      <p className="mt-5 max-w-2xl text-sm leading-7 text-muted-foreground">{o.description}</p>
      <p className="mt-4 flex flex-wrap gap-5 text-xs">
        <span className="flex gap-1">
          <MapPin className="size-4" />
          {o.locality}, {o.district}
        </span>
        <span className="flex gap-1">
          <Star className="size-4 text-warning" />
          {o.rating} ({o.review_count} reviews)
        </span>
        <span>{o.years_in_service} years in service</span>
        <span>Owner: {o.owner_name}</span>
      </p>
      <h2 className="mb-6 mt-12 text-3xl">Explore the fleet</h2>
      <div className="grid gap-6 md:grid-cols-3">
        {data.buses
          .filter((b) => b.is_active)
          .map((b) => (
            <BusCard key={b.id} bus={b} operator={o} />
          ))}
      </div>
    </div>
  );
}
