import { createFileRoute } from "@tanstack/react-router";
import {
  catalogQuery,
  conversationsQuery,
  conversationBusesQuery,
  pageHead,
} from "@/lib/marketplace";
import { boundaries } from "@/components/common/States";
import { ChatWorkspace } from "@/components/chat/ChatWorkspace";
import { requireRole } from "@/auth/guards";
export const Route = createFileRoute("/messages/")({
  ssr: false,
  beforeLoad: () => requireRole("customer"),
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(catalogQuery);
    const c = await context.queryClient.ensureQueryData(
      conversationsQuery("customer", context.user.id),
    );
    await context.queryClient.ensureQueryData(
      conversationBusesQuery([...new Set(c.map((x) => x.bus_id))]),
    );
  },
  ...boundaries,
  head: () => pageHead("Messages", "Chat with Kerala tourist bus operators about your trip."),
  component: Page,
});
function Page() {
  const { user } = Route.useRouteContext();
  return <ChatWorkspace role="customer" ownerId={user.id} />;
}
