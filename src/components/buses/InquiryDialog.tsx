import { useAuth } from "@/auth/AuthContext";
import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { inquiryService } from "@/services/api/inquiryService";
import { toISODate } from "@/utils/format";
import { toast } from "sonner";
import type { Bus } from "@/types";
export function InquiryDialog({
  bus,
  open,
  onOpenChange,
  startDate = "",
}: {
  bus: Bus;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  startDate?: string;
}) {
  const auth = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const nav = useNavigate();
  const query = useQueryClient();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Plan your trip with {bus.name}</DialogTitle>
          <DialogDescription>
            Share your plans to request a quote. This is not a confirmed booking.
          </DialogDescription>
        </DialogHeader>
        {!auth.hasRole("customer") ? (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {auth.isAuthenticated
                ? "Trip inquiries are available to customer accounts."
                : "Log in as a customer to request a quote."}
            </p>
            {!auth.isAuthenticated && (
              <Button asChild>
                <Link to="/login/customer">Customer login</Link>
              </Button>
            )}
          </div>
        ) : (
          <form
            className="grid gap-4"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const start = String(f.get("start"));
              const end = String(f.get("end"));
              if (end < start) {
                setError("Return date must be on or after departure.");
                return;
              }
              setBusy(true);
              setError("");
              try {
                const result = await inquiryService.create({
                  bus_id: bus.id,
                  start_date: start,
                  end_date: end,
                  passenger_count: Number(f.get("passengers")),
                  budget: Number(f.get("budget")),
                  pickup_locality: String(f.get("pickup")),
                  destination: String(f.get("destination")),
                  message: String(f.get("message")),
                });
                await query.invalidateQueries();
                onOpenChange(false);
                toast.success("Inquiry sent — talk to your operator");
                if (result.conversation_id)
                  void nav({
                    to: "/messages/$conversationId",
                    params: { conversationId: result.conversation_id },
                  });
              } catch (err) {
                setError(err instanceof Error ? err.message : "Could not send inquiry");
              } finally {
                setBusy(false);
              }
            }}
          >
            <div className="grid grid-cols-2 gap-4">
              <label className="field">
                Departure
                <input
                  required
                  type="date"
                  name="start"
                  defaultValue={startDate}
                  min={toISODate(new Date())}
                />
              </label>
              <label className="field">
                Return
                <input
                  required
                  type="date"
                  name="end"
                  defaultValue={startDate}
                  min={toISODate(new Date())}
                />
              </label>
              <label className="field">
                Passengers
                <input
                  required
                  type="number"
                  name="passengers"
                  min="1"
                  max={bus.capacity}
                  defaultValue={bus.capacity}
                />
              </label>
              <label className="field">
                Estimated total budget (₹)
                <input
                  required
                  type="number"
                  name="budget"
                  min="1"
                  defaultValue={bus.starting_price}
                />
              </label>
            </div>
            <label className="field">
              Pickup locality
              <input required name="pickup" defaultValue={bus.locality} />
            </label>
            <label className="field">
              Destination
              <input required name="destination" placeholder="e.g. Munnar" />
            </label>
            <label className="field">
              Your plans
              <textarea name="message" rows={3} placeholder="Route, stops, special requests…" />
            </label>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Button disabled={busy} type="submit">
              {busy ? "Sending…" : "Send inquiry & start chatting"}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
