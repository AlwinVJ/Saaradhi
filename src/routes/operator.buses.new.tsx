import { createFileRoute } from "@tanstack/react-router";
import { catalogQuery, pageHead } from "@/lib/marketplace";
import { boundaries } from "@/components/common/States";
import { BusEditor } from "@/components/operator/BusEditor";
export const Route = createFileRoute("/operator/buses/new")({
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQuery),
  ...boundaries,
  head: () =>
    pageHead(
      "Add a bus",
      "Create a tourist bus listing with photographs, amenities and rental packages.",
    ),
  component: () => <BusEditor />,
});
