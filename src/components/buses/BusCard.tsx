import { useAuth } from "@/auth/AuthContext";
import { Link, useNavigate, ClientOnly } from "@tanstack/react-router";
import { Heart, MapPin, Users, Star, ArrowUpRight, BadgeCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { categoryLabel } from "@/constants";
import { formatINR } from "@/utils/format";
import { AmenityIcon } from "@/components/common/AmenityIcon";
import { authService } from "@/services/api/authService";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { customerProfileQuery } from "@/lib/marketplace";
import { toast } from "sonner";
import type { Bus, Operator } from "@/types";
export function SaveButton({ busId }: { busId: string }) {
  return (
    <ClientOnly fallback={<span className="block size-9" />}>
      <CustomerSaveButton busId={busId} />
    </ClientOnly>
  );
}
function CustomerSaveButton({ busId }: { busId: string }) {
  const auth = useAuth();
  const navigate = useNavigate();
  const profileQuery = customerProfileQuery(auth.user?.id ?? "guest");
  const { data } = useQuery({ ...profileQuery, enabled: auth.hasRole("customer") });
  const query = useQueryClient();
  const saved = data?.saved_bus_ids.includes(busId) ?? false;
  if (auth.hasRole("operator")) return null;
  return (
    <Button
      disabled={auth.status === "loading"}
      variant="secondary"
      size="icon"
      className="size-9 rounded-full bg-card/95 shadow-sm"
      aria-label={saved ? "Unsave bus" : "Save bus"}
      onClick={async () => {
        if (!auth.hasRole("customer")) {
          await navigate({ to: "/login/customer" });
          return;
        }
        const savedIds = await authService.toggleSavedBus(busId);
        query.setQueryData(profileQuery.queryKey, (profile) =>
          profile ? { ...profile, saved_bus_ids: savedIds } : profile,
        );
        await query.invalidateQueries({ queryKey: ["customer"] });
        toast.success(saved ? "Bus removed from saved" : "Bus saved");
      }}
    >
      <Heart className={saved ? "fill-accent text-accent" : "text-foreground"} />
    </Button>
  );
}
export function BusCard({
  bus,
  operator,
  list = false,
}: {
  bus: Bus;
  operator?: Operator | undefined;
  list?: boolean;
}) {
  return (
    <article
      className={`group overflow-hidden rounded-lg border bg-card shadow-card transition-shadow hover:shadow-lift ${list ? "sm:grid sm:grid-cols-[300px_1fr]" : ""}`}
    >
      <div className="relative aspect-[1.55] overflow-hidden">
        <Link to="/buses/$busId" params={{ busId: bus.id }}>
          <img
            src={bus.images[0]?.image_url ?? "/images/hero-bus.jpg"}
            alt={bus.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>
        <span className="absolute left-4 top-4 rounded bg-card/95 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider">
          {categoryLabel(bus.category)}
        </span>
        <div className="absolute right-4 top-4">
          <SaveButton busId={bus.id} />
        </div>
        <span className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded bg-card/95 px-2 py-1 text-xs">
          <MapPin className="size-3 text-primary" />
          {bus.locality}, {bus.district}
        </span>
      </div>
      <div className="p-5">
        <div className="flex items-center justify-between gap-2">
          <Link to="/buses/$busId" params={{ busId: bus.id }}>
            <h3 className="font-sans text-lg font-bold">{bus.name}</h3>
          </Link>
          <span className="flex items-center gap-1 text-xs font-semibold">
            <Star className="size-3.5 fill-warning text-warning" />
            {bus.rating.toFixed(1)}
            <span className="text-muted-foreground">({bus.review_count})</span>
          </span>
        </div>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
          {operator?.business_name ?? "Independent operator"}
          {operator?.is_verified && <BadgeCheck className="size-3.5 text-primary" />}
        </p>
        <p className="my-4 flex items-center gap-2 text-xs text-muted-foreground">
          <Users className="size-4" />
          {bus.capacity} seats<span className="mx-1">·</span>
          {bus.seating_configuration}
        </p>
        <div className="flex gap-3 border-b pb-4 text-muted-foreground">
          {bus.amenities.slice(0, 5).map((a) => (
            <span key={a.id} title={a.name}>
              <AmenityIcon name={a.icon} />
            </span>
          ))}
          {bus.amenities.length > 5 && <span className="text-xs">+{bus.amenities.length - 5}</span>}
          <span className="ml-auto flex items-center gap-1 text-[10px] text-primary">
            <span className="size-1.5 rounded-full bg-success" />
            Check dates
          </span>
        </div>
        <div className="mt-4 flex items-center justify-between">
          <div>
            <span className="text-[10px] text-muted-foreground">Starting from</span>
            <p className="text-lg font-bold">
              {formatINR(bus.starting_price)}
              <span className="text-xs font-normal text-muted-foreground"> / day</span>
            </p>
          </div>
          <Button asChild variant="outline" size="sm" className="border-primary/25 text-primary">
            <Link to="/buses/$busId" params={{ busId: bus.id }}>
              View details
              <ArrowUpRight />
            </Link>
          </Button>
        </div>
        <Button asChild variant="link" size="sm" className="mt-2 h-6 px-0 text-xs">
          <Link to="/buses/$busId" params={{ busId: bus.id }} search={{ contact: true }}>
            Contact operator
          </Link>
        </Button>
      </div>
    </article>
  );
}
