import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { portalQuery, pageHead } from "@/lib/marketplace";
import { boundaries } from "@/components/common/States";
import { TripEditor } from "@/components/trips/TripEditor";
export const Route = createFileRoute("/operator/trips/create")({
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(portalQuery(context.user.operator_id)),
  ...boundaries,
  head: () =>
    pageHead(
      "Create a Trip",
      "Plan a group journey with your registered bus and publish it on Saaradhi.",
    ),
  component: Create,
});
function Create() {
  const { user } = Route.useRouteContext();
  const { data } = useSuspenseQuery(portalQuery(user.operator_id));
  return <TripEditor buses={data.buses} />;
}
