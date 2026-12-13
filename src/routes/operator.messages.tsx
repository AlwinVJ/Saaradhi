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
export const Route = createFileRoute("/operator/messages")({
  validateSearch: (s: Record<string, unknown>): { c?: string } =>
    typeof s["c"] === "string" ? { c: s["c"] } : {},
  loaderDeps: ({ search }) => search,
  loader: async ({ context, deps }) => {
    await context.queryClient.ensureQueryData(catalogQuery);
    const c = await context.queryClient.ensureQueryData(
      conversationsQuery("operator", context.user.operator_id),
    );
    await context.queryClient.ensureQueryData(
      conversationBusesQuery([...new Set(c.map((x) => x.bus_id))]),
    );
    if (deps.c && !c.some((x) => x.id === deps.c)) throw notFound();
    if (deps.c) await context.queryClient.ensureQueryData(messagesQuery(deps.c));
  },
  ...boundaries,
  head: () =>
    pageHead("Operator messages", "Negotiate tour packages and respond to customer messages."),
  component: Messages,
});
function Messages() {
  const { c } = Route.useSearch();
  const { user } = Route.useRouteContext();
  return <ChatWorkspace role="operator" ownerId={user.operator_id} activeId={c} />;
}
