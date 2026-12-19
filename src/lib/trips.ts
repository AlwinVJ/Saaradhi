import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { tripService } from "@/services/api/tripService";
import type { TripSearch } from "@/types/trips";
import { toast } from "sonner";
export const tripsQuery = (s: TripSearch = {}) =>
  queryOptions({
    queryKey: ["trips", "discovery", s],
    queryFn: () => tripService.getAvailableTrips(s),
  });
export const tripQuery = (id: string) =>
  queryOptions({ queryKey: ["trips", "detail", id], queryFn: () => tripService.getTripById(id) });
export const myTripsQuery = (id: string) =>
  queryOptions({ queryKey: ["trips", "customer", id], queryFn: () => tripService.getMyTrips() });
export const operatorTripsQuery = (id: string) =>
  queryOptions({
    queryKey: ["trips", "operator", id],
    queryFn: () => tripService.getOperatorTrips(),
  });
export const tripBookingsQuery = (id: string, owner: string) =>
  queryOptions({
    queryKey: ["trips", "bookings", owner, id],
    queryFn: () => tripService.getTripBookings(id),
  });
export function useTripAction() {
  const q = useQueryClient();
  return useMutation({
    mutationFn: async (action: () => Promise<unknown>) => action(),
    onSuccess: async () => {
      await q.invalidateQueries({ queryKey: ["trips"] });
      toast.success("Trip information updated");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Unable to update trip"),
  });
}
