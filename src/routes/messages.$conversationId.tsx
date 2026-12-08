import { createFileRoute } from "@tanstack/react-router";
import {
  catalogQuery,
  conversationsQuery,
  conversationBusesQuery,
  messagesQuery,
  pageHead,
} from "@/lib/marketplace";
import { boundaries } from "@/components/common/States";
import { ChatWorkspace } from "@/components/chat/ChatWorkspace";
import { RoleGate } from "@/components/common/RoleGate";
export const Route = createFileRoute("/messages/$conversationId")({
  ssr: false,
  loader: async ({ context, params }) => {
    await context.queryClient.ensureQueryData(catalogQuery);
    const c = await context.queryClient.ensureQueryData(conversationsQuery("customer", "cus-1"));
    await Promise.all([
      context.queryClient.ensureQueryData(
        conversationBusesQuery([...new Set(c.map((x) => x.bus_id))]),
      ),
      context.queryClient.ensureQueryData(messagesQuery(params.conversationId)),
    ]);
  },
  ...boundaries,
  head: () =>
    pageHead("Conversation", "Discuss dates, routes and packages with your bus operator."),
  component: Page,
});
function Page() {
  const { conversationId } = Route.useParams();
  return (
    <RoleGate role="customer">
      <ChatWorkspace role="customer" ownerId="cus-1" activeId={conversationId} />
    </RoleGate>
  );
}
