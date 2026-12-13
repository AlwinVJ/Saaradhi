import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { portalQuery, pageHead } from "@/lib/marketplace";
import { boundaries } from "@/components/common/States";
import { busService } from "@/services/api/busService";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { formatINR } from "@/utils/format";
export const Route = createFileRoute("/operator/buses/")({
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(portalQuery(context.user.operator_id)),
  ...boundaries,
  head: () => pageHead("My fleet", "Add, edit and manage your tourist bus listings."),
  component: Fleet,
});
function Fleet() {
  const { user } = Route.useRouteContext();
  const { data } = useSuspenseQuery(portalQuery(user.operator_id));
  const q = useQueryClient();
  return (
    <>
      <div className="flex justify-between">
        <h1 className="text-3xl">Your bus listings</h1>
        <Button asChild>
          <Link to="/operator/buses/new">
            <Plus />
            Add bus
          </Link>
        </Button>
      </div>
      <div className="mt-7 space-y-5">
        {data.buses.map((b) => (
          <article
            key={b.id}
            className="grid gap-4 rounded-lg border bg-card p-4 sm:grid-cols-[160px_1fr_auto]"
          >
            <img
              src={b.images[0]?.image_url ?? "/images/hero-bus.jpg"}
              alt={b.name}
              className="aspect-[1.5] w-full rounded object-cover"
            />
            <div>
              <h2 className="font-sans text-lg font-bold">{b.name}</h2>
              <p className="mt-2 text-xs text-muted-foreground">
                {b.capacity} seats · {b.locality} · {formatINR(b.starting_price)} / day
              </p>
              <label className="mt-4 flex items-center gap-2 text-xs">
                <Switch
                  checked={b.is_active}
                  aria-label={`Activate ${b.name}`}
                  onCheckedChange={async (active) => {
                    await busService.setActive(b.id, active);
                    await q.invalidateQueries();
                    toast.success(active ? "Listing activated" : "Listing paused");
                  }}
                />
                {b.is_active ? "Active" : "Paused"}
              </label>
            </div>
            <div className="flex items-center gap-2">
              <Button asChild variant="outline" size="icon" aria-label={`Edit ${b.name}`}>
                <Link to="/operator/buses/$busId/edit" params={{ busId: b.id }}>
                  <Pencil />
                </Link>
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Delete ${b.name}`}
                className="text-destructive"
                onClick={async () => {
                  if (!window.confirm(`Delete ${b.name}? This cannot be undone.`)) return;
                  await busService.remove(b.id);
                  await q.invalidateQueries();
                  toast.success("Listing deleted");
                }}
              >
                <Trash2 />
              </Button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
