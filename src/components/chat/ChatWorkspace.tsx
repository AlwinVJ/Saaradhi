import { Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Send, ArrowLeft, BusFront } from "lucide-react";
import {
  catalogQuery,
  conversationBusesQuery,
  conversationsQuery,
  customerName,
  messagesQuery,
} from "@/lib/marketplace";
import { chatService } from "@/services/api/chatService";
import { inquiryService } from "@/services/api/inquiryService";
import { Button } from "@/components/ui/button";
import { formatINR, fmtDate, fmtTime } from "@/utils/format";
import type { Conversation, Inquiry, UserRole } from "@/types";
export function ChatWorkspace({
  role,
  ownerId,
  activeId,
}: {
  role: UserRole;
  ownerId: string;
  activeId?: string | undefined;
}) {
  const { data: conversations } = useSuspenseQuery(conversationsQuery(role, ownerId));
  const { data: catalog } = useSuspenseQuery(catalogQuery);
  const { data: buses } = useSuspenseQuery(
    conversationBusesQuery([...new Set(conversations.map((c) => c.bus_id))]),
  );
  const active = conversations.find((c) => c.id === activeId);
  const name = (c: Conversation) =>
    role === "operator"
      ? customerName(c.customer_id)
      : (catalog.operators.find((o) => o.id === c.operator_id)?.business_name ?? "Operator");
  return (
    <div className="container-page py-8">
      <h1 className="text-3xl">
        {role === "operator" ? "Customer conversations" : "Your conversations"}
      </h1>
      <div className="mt-6 grid min-h-[620px] overflow-hidden rounded-lg border bg-card md:grid-cols-[280px_1fr]">
        <aside className={`${active ? "hidden md:block" : ""} border-r`}>
          {conversations.map((c) => (
            <Link
              key={c.id}
              to={role === "operator" ? "/operator/messages" : "/messages/$conversationId"}
              params={{ conversationId: c.id }}
              search={role === "operator" ? { c: c.id } : {}}
              className={`block border-b p-5 ${activeId === c.id ? "bg-primary-soft" : ""}`}
            >
              <b className="text-sm">{name(c)}</b>
              <p className="mt-1 text-xs text-primary">
                {buses.find((b) => b.id === c.bus_id)?.name}
              </p>
              <p className="mt-3 truncate text-xs text-muted-foreground">
                {c.last_message_preview}
              </p>
              <p className="mt-2 text-[9px] text-muted-foreground">
                {fmtTime(c.last_message_at)} ·{" "}
                {(role === "operator" ? c.unread_operator : c.unread_customer) > 0
                  ? "Unread"
                  : "Read"}
              </p>
            </Link>
          ))}
          {conversations.length === 0 && (
            <p className="p-6 text-sm text-muted-foreground">
              No conversations yet. Contact an operator from a bus listing.
            </p>
          )}
        </aside>
        {active ? (
          <Thread
            key={active.id}
            role={role}
            ownerId={ownerId}
            c={active}
            title={name(active)}
            busName={buses.find((b) => b.id === active.bus_id)?.name ?? "Bus listing"}
          />
        ) : (
          <div className="flex items-center justify-center p-8 text-center text-sm text-muted-foreground">
            Choose a conversation to start chatting.
          </div>
        )}
      </div>
    </div>
  );
}
function Thread({
  role,
  ownerId,
  c,
  title,
  busName,
}: {
  role: UserRole;
  ownerId: string;
  c: Conversation;
  title: string;
  busName: string;
}) {
  const { data: messages } = useSuspenseQuery(messagesQuery(c.id));
  const query = useQueryClient();
  const [text, setText] = useState("");
  const [inquiry, setInquiry] = useState<Inquiry | undefined>();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    void chatService
      .markRead(c.id, role)
      .then(() => query.invalidateQueries({ queryKey: ["conversations"] }));
    void (
      role === "operator"
        ? inquiryService.forOperator(ownerId)
        : inquiryService.forCustomer(ownerId)
    ).then((items) => setInquiry(items.find((i) => i.id === c.inquiry_id)));
    return chatService.subscribe(c.id, () => {
      void query.invalidateQueries({ queryKey: ["messages", c.id] });
      void query.invalidateQueries({ queryKey: ["conversations"] });
    });
  }, [c.id, c.inquiry_id, ownerId, query, role]);
  return (
    <section className="flex min-w-0 flex-col">
      <header className="border-b p-5">
        <Button variant="link" asChild className="mb-2 p-0 md:hidden">
          <Link to={role === "operator" ? "/operator/messages" : "/messages"} search={{}}>
            <ArrowLeft />
            Conversations
          </Link>
        </Button>
        <h2 className="font-sans text-base font-bold">{title}</h2>
        <Link
          to="/buses/$busId"
          params={{ busId: c.bus_id }}
          className="mt-1 flex items-center gap-1 text-xs text-primary"
        >
          <BusFront className="size-3" />
          {busName}
        </Link>
        {inquiry && (
          <div className="mt-4 rounded bg-secondary p-3 text-[11px] leading-5 text-muted-foreground">
            {fmtDate(inquiry.start_date)} – {fmtDate(inquiry.end_date)} · {inquiry.passenger_count}{" "}
            passengers
            <br />
            {inquiry.pickup_locality} → {inquiry.destination} · Budget {formatINR(inquiry.budget)}
          </div>
        )}
      </header>
      <div className="max-h-[560px] flex-1 space-y-4 overflow-y-auto bg-background p-5">
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.sender_role === role ? "justify-end" : ""}`}>
            <div
              className={`max-w-[85%] rounded-lg p-4 text-sm ${m.sender_role === role ? "bg-primary text-primary-foreground" : "border bg-card"}`}
            >
              {m.offer ? (
                <>
                  <p className="text-[10px] uppercase">Custom package offer</p>
                  <b className="mt-2 block">{m.offer.package_name}</b>
                  <p className="text-lg font-bold">{formatINR(m.offer.price)}</p>
                  <p className="mt-1 text-xs">{m.offer.duration}</p>
                  <p className="mt-2 text-xs">{m.offer.included_services.join(" · ")}</p>
                </>
              ) : (
                <p className="whitespace-pre-line leading-6">{m.body}</p>
              )}
              <p className="mt-2 text-right text-[9px] opacity-60">{fmtTime(m.created_at)}</p>
            </div>
          </div>
        ))}
      </div>
      {error && (
        <p role="alert" className="px-5 text-xs text-destructive">
          {error}
        </p>
      )}
      <form
        className="flex gap-2 border-t p-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!text.trim()) return;
          setSending(true);
          setError("");
          try {
            await chatService.send({
              conversation_id: c.id,
              sender_id: ownerId,
              sender_role: role,
              kind: "text",
              body: text.trim(),
            });
            setText("");
            await query.invalidateQueries({ queryKey: ["messages", c.id] });
            await query.invalidateQueries({ queryKey: ["conversations"] });
          } catch {
            setError("Message could not be sent. Try again.");
          } finally {
            setSending(false);
          }
        }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label="Message"
          placeholder="Write a message…"
          className="min-w-0 flex-1 rounded border bg-background px-3 py-2 text-sm"
        />
        <Button type="submit" disabled={sending || !text.trim()} aria-label="Send message">
          <Send />
        </Button>
      </form>
    </section>
  );
}
