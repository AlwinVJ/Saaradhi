import { createFileRoute, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { busQuery, catalogQuery, pageHead } from "@/lib/marketplace";
import { boundaries } from "@/components/common/States";
import { BusEditor } from "@/components/operator/BusEditor";
export const Route = createFileRoute("/operator/buses/$busId/edit")({
  loader: async ({ context, params }) => {
    await context.queryClient.ensureQueryData(catalogQuery);
    const bus = await context.queryClient.ensureQueryData(busQuery(params.busId));
    if (!bus || bus.operator_id !== context.user.operator_id) throw notFound();
    return bus;
  },
  ...boundaries,
  head: () =>
    pageHead(
      "Edit bus listing",
      "Update your bus information, photographs, amenities, packages and availability.",
    ),
  component: Edit,
});
function Edit() {
  const { busId } = Route.useParams();
  const { data } = useSuspenseQuery(busQuery(busId));
  return data ? <BusEditor bus={data} /> : null;
}
