import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { portalQuery, customerName, pageHead } from "@/lib/marketplace";
import { boundaries } from "@/components/common/States";
import { inquiryService } from "@/services/api/inquiryService";
import { chatService } from "@/services/api/chatService";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { INQUIRY_STATUS_LABEL } from "@/constants";
import { formatINR, fmtDate } from "@/utils/format";
import type { Inquiry, InquiryStatus } from "@/types";
export const Route = createFileRoute("/operator/inquiries")({
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(portalQuery(context.user.operator_id)),
  ...boundaries,
  head: () =>
    pageHead("Customer inquiries", "Review trip requests and send customized bus rental offers."),
  component: Inquiries,
});
function Inquiries() {
  const { user } = Route.useRouteContext();
  const { data } = useSuspenseQuery(portalQuery(user.operator_id));
  const [selected, setSelected] = useState<Inquiry | null>(null);
  const [busy, setBusy] = useState(false);
  const q = useQueryClient();
  return (
    <>
      <h1 className="text-3xl">Customer inquiries</h1>
      <div className="mt-7 space-y-5">
        {data.inquiries.map((i) => (
          <article key={i.id} className="rounded-lg border bg-card p-6">
            <div className="flex flex-wrap justify-between gap-3">
              <div>
                <h2 className="font-sans text-base font-bold">{customerName(i.customer_id)}</h2>
                <p className="mt-1 text-xs text-primary">
                  {data.buses.find((b) => b.id === i.bus_id)?.name}
                </p>
              </div>
              <select
                aria-label={`Inquiry status for ${i.id}`}
                className="rounded border p-2 text-xs"
                value={i.status}
                onChange={async (e) => {
                  await inquiryService.setStatus(i.id, e.target.value as InquiryStatus);
                  await q.invalidateQueries();
                }}
              >
                {Object.entries(INQUIRY_STATUS_LABEL).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              {fmtDate(i.start_date)} – {fmtDate(i.end_date)} · {i.passenger_count} passengers ·
              Budget {formatINR(i.budget)}
            </p>
            <p className="mt-2 text-sm">
              {i.pickup_locality} → {i.destination}
            </p>
            <p className="mt-3 text-xs leading-6 text-muted-foreground">{i.message}</p>
            <div className="mt-4 flex gap-2">
              {i.conversation_id && (
                <Button asChild variant="outline" size="sm">
                  <Link to="/operator/messages" search={{ c: i.conversation_id }}>
                    Open conversation
                  </Link>
                </Button>
              )}
              <Button size="sm" disabled={!i.conversation_id} onClick={() => setSelected(i)}>
                Send custom package
              </Button>
            </div>
          </article>
        ))}
      </div>
      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Customized package offer</DialogTitle>
            <DialogDescription>Send a priced package directly to the customer.</DialogDescription>
          </DialogHeader>
          <form
            className="grid gap-4"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!selected?.conversation_id) return;
              const f = new FormData(e.currentTarget);
              setBusy(true);
              try {
                await chatService.send({
                  conversation_id: selected.conversation_id,
                  sender_id: user.operator_id,
                  sender_role: "operator",
                  kind: "package_offer",
                  body: "Here’s a customized package for your trip.",
                  offer: {
                    package_name: String(f.get("name")),
                    price: Number(f.get("price")),
                    duration: String(f.get("duration")),
                    included_services: String(f.get("included"))
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  },
                });
                await inquiryService.setStatus(selected.id, "responded");
                await q.invalidateQueries();
                setSelected(null);
                toast.success("Package offer sent");
              } finally {
                setBusy(false);
              }
            }}
          >
            <label className="field">
              Package name
              <input
                required
                name="name"
                defaultValue={`${selected?.destination ?? "Tour"} Special`}
              />
            </label>
            <div className="grid grid-cols-2 gap-4">
              <label className="field">
                Price (₹)
                <input
                  required
                  type="number"
                  min="1"
                  name="price"
                  defaultValue={selected?.budget}
                />
              </label>
              <label className="field">
                Duration
                <input required name="duration" placeholder="3 days / 2 nights" />
              </label>
            </div>
            <label className="field">
              Included services, comma-separated
              <textarea required name="included" defaultValue="Driver, fuel, sound system" />
            </label>
            <Button disabled={busy}>Send offer</Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
