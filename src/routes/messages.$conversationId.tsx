import { createFileRoute, notFound } from "@tanstack/react-router";
import {
  catalogQuery,
  conversationsQuery,
  conversationBusesQuery,
  messagesQuery,
  pageHead,
} from "@/lib/marketplace";
import { boundaries } from "@/components/common/States";
import { ChatWorkspace } from "@/components/chat/ChatWorkspace";
import { requireRole } from "@/auth/guards";
export const Route = createFileRoute("/messages/$conversationId")({
  ssr: false,
  beforeLoad: () => requireRole("customer"),
  loader: async ({ context, params }) => {
    await context.queryClient.ensureQueryData(catalogQuery);
    const c = await context.queryClient.ensureQueryData(
      conversationsQuery("customer", context.user.id),
    );
    if (!c.some((x) => x.id === params.conversationId)) throw notFound();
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
  const { user } = Route.useRouteContext();
  return <ChatWorkspace role="customer" ownerId={user.id} activeId={conversationId} />;
}
