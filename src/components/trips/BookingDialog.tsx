import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/auth/AuthContext";
import { tripService } from "@/services/api/tripService";
import { formatINR } from "@/utils/format";
import type { Trip, Passenger, BookingType, TripBooking } from "@/types/trips";
export function BookingDialog({
  trip,
  type,
  available,
  open,
  onOpenChange,
}: {
  trip: Trip;
  type: BookingType;
  available: number;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const auth = useAuth();
  const q = useQueryClient();
  const [count, setCount] = useState(1);
  const [passengers, setPassengers] = useState<Passenger[]>([{ full_name: "", age: 30 }]);
  const [group, setGroup] = useState("");
  const [notes, setNotes] = useState("");
  const [review, setReview] = useState(false);
  const [result, setResult] = useState<TripBooking | null>(null);
  const [error, setError] = useState("");
  const mutation = useMutation({
    mutationFn: () =>
      type === "individual"
        ? tripService.createSeatBooking({ trip_id: trip.id, passengers })
        : tripService.createEntireBusRequest({
            trip_id: trip.id,
            group_name: group,
            seats: count,
            notes,
          }),
    onSuccess: async (b) => {
      setResult(b);
      await q.invalidateQueries({ queryKey: ["trips"] });
    },
    onError: (e) => setError(e.message),
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {type === "individual" ? "Reserve individual seats" : "Request the entire bus"}
          </DialogTitle>
          <DialogDescription>
            {trip.title} ·{" "}
            {type === "individual" ? "Individual seat request" : "Exclusive group booking"}
          </DialogDescription>
        </DialogHeader>
        {auth.role !== "customer" ? (
          <>
            <p className="text-sm">Please sign in as a customer to request this trip.</p>
            <Button asChild>
              <Link to="/login/customer">Customer login</Link>
            </Button>
          </>
        ) : result ? (
          <div className="space-y-4">
            <h3 className="text-xl">Booking request submitted</h3>
            <p className="text-sm">
              Reference: <strong>{result.reference}</strong>
            </p>
            <p className="text-sm">
              Pending operator approval. Your request does not yet count toward occupancy.
            </p>
            <Button asChild>
              <Link to="/my-trips">View My Trips</Link>
            </Button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setError("");
              if (!review) {
                setReview(true);
                return;
              }
              mutation.mutate();
            }}
            className="space-y-5"
          >
            {!review ? (
              <>
                <label className="field">
                  {type === "individual" ? "Number of seats" : "Group size"}
                  <input
                    type="number"
                    min="1"
                    max={type === "individual" ? available : trip.bus.capacity}
                    value={count}
                    onChange={(e) => {
                      const n = Math.max(
                        1,
                        Math.min(
                          type === "individual" ? available : trip.bus.capacity,
                          Number(e.target.value) || 1,
                        ),
                      );
                      setCount(n);
                      setPassengers((prev) =>
                        Array.from({ length: n }, (_, i) => prev[i] ?? { full_name: "", age: 30 }),
                      );
                    }}
                  />
                </label>
                {type === "individual" ? (
                  passengers.map((p, i) => (
                    <fieldset key={i} className="grid grid-cols-[1fr_80px] gap-3 border-t pt-3">
                      <label className="field">
                        Passenger {i + 1} name
                        <input
                          required
                          minLength={2}
                          value={p.full_name}
                          onChange={(e) =>
                            setPassengers((prev) =>
                              prev.map((x, j) =>
                                j === i ? { ...x, full_name: e.target.value } : x,
                              ),
                            )
                          }
                        />
                      </label>
                      <label className="field">
                        Age
                        <input
                          type="number"
                          required
                          min="1"
                          max="120"
                          value={p.age}
                          onChange={(e) =>
                            setPassengers((prev) =>
                              prev.map((x, j) =>
                                j === i ? { ...x, age: Number(e.target.value) } : x,
                              ),
                            )
                          }
                        />
                      </label>
                    </fieldset>
                  ))
                ) : (
                  <>
                    <p className="text-sm">
                      Entire capacity: {trip.bus.capacity} seats. Acceptance makes this an exclusive
                      trip and closes individual bookings.
                    </p>
                    <label className="field">
                      Group name
                      <input required value={group} onChange={(e) => setGroup(e.target.value)} />
                    </label>
                    <label className="field">
                      Group requirements
                      <textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
                    </label>
                  </>
                )}
              </>
            ) : (
              <div className="space-y-3 text-sm">
                <h3 className="text-xl">Review your request</h3>
                <p>
                  {count} {type === "individual" ? "seats" : "group members"} ·{" "}
                  {type === "individual" ? passengers.map((p) => p.full_name).join(", ") : group}
                </p>
                <p>
                  Contact: {auth.user?.full_name} · {auth.user?.email} · {auth.user?.phone}
                </p>
                <p>{trip.cancellation_policy}</p>
                <Button variant="outline" type="button" onClick={() => setReview(false)}>
                  Edit details
                </Button>
              </div>
            )}
            <div className="border-t pt-4">
              <p className="text-sm">
                {type === "individual"
                  ? `${formatINR(trip.package.price_per_seat)} × ${count} seats`
                  : "Entire bus package"}
              </p>
              <p className="mt-2 text-2xl font-bold">
                {type === "individual"
                  ? formatINR(trip.package.price_per_seat * count)
                  : trip.package.entire_bus_price === null
                    ? "Quotation required"
                    : formatINR(trip.package.entire_bus_price)}
              </p>
              <p className="mt-3 text-xs leading-6 text-muted-foreground">
                No payment is collected. Operator approval reserves seats; trip confirmation is a
                separate step.
              </p>
            </div>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Button className="w-full" disabled={mutation.isPending}>
              {mutation.isPending
                ? "Submitting…"
                : review
                  ? "Submit booking request"
                  : "Review booking"}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
