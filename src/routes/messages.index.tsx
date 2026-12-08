import { createFileRoute } from "@tanstack/react-router";
import {
  catalogQuery,
  conversationsQuery,
  conversationBusesQuery,
  pageHead,
} from "@/lib/marketplace";
import { boundaries } from "@/components/common/States";
import { ChatWorkspace } from "@/components/chat/ChatWorkspace";
import { RoleGate } from "@/components/common/RoleGate";
export const Route = createFileRoute("/messages/")({
  ssr: false,
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(catalogQuery);
    const c = await context.queryClient.ensureQueryData(conversationsQuery("customer", "cus-1"));
    await context.queryClient.ensureQueryData(
      conversationBusesQuery([...new Set(c.map((x) => x.bus_id))]),
    );
  },
  ...boundaries,
  head: () => pageHead("Messages", "Chat with Kerala tourist bus operators about your trip."),
  component: () => (
    <RoleGate role="customer">
      <ChatWorkspace role="customer" ownerId="cus-1" />
    </RoleGate>
  ),
});
