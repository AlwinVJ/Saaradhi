import { queryOptions } from "@tanstack/react-query";
import { busService } from "@/services/api/busService";
import { operatorService } from "@/services/api/operatorService";
import { locationService } from "@/services/api/locationService";
import { authService } from "@/services/api/authService";
import { inquiryService } from "@/services/api/inquiryService";
import { bookingService } from "@/services/api/bookingService";
import { chatService } from "@/services/api/chatService";
import type { BusSearchParams, UserRole } from "@/types";
export const catalogQuery = queryOptions({
  queryKey: ["catalog"],
  queryFn: async () => ({
    buses: await busService.list(),
    operators: await operatorService.list(),
    locations: await locationService.list(),
    amenities: await busService.amenities(),
  }),
});
export const searchQuery = (params: BusSearchParams) =>
  queryOptions({ queryKey: ["search", params], queryFn: () => busService.search(params) });
export const busQuery = (id: string) =>
  queryOptions({ queryKey: ["bus", id], queryFn: () => busService.get(id) });
export const operatorQuery = (id: string) =>
  queryOptions({
    queryKey: ["operator", id],
    queryFn: async () => ({
      operator: await operatorService.get(id),
      buses: await busService.byOperator(id),
    }),
  });
export const customerProfileQuery = (id: string) =>
  queryOptions({ queryKey: ["customer", "profile", id], queryFn: () => authService.me() });
export const customerQuery = queryOptions({
  queryKey: ["customer"],
  queryFn: async () => {
    const profile = await authService.me();
    return {
      profile,
      buses: await busService.getMany(profile.saved_bus_ids),
      inquiries: await inquiryService.forCustomer(profile.id),
      bookings: await bookingService.forCustomer(profile.id),
    };
  },
});
export const portalQuery = (id: string) =>
  queryOptions({
    queryKey: ["portal", id],
    queryFn: async () => ({
      buses: await busService.byOperator(id),
      inquiries: await inquiryService.forOperator(id),
      bookings: await bookingService.forOperator(id),
    }),
  });
export const conversationsQuery = (role: UserRole, id: string) =>
  queryOptions({
    queryKey: ["conversations", role, id],
    queryFn: () => chatService.conversations(role, id),
  });
export const messagesQuery = (id: string) =>
  queryOptions({ queryKey: ["messages", id], queryFn: () => chatService.messages(id) });
export function pageHead(
  title: string,
  description: string,
  documentTitle = `${title} · Saaradhi`,
) {
  return {
    meta: [
      { title: documentTitle },
      { name: "description", content: description },
      { property: "og:title", content: documentTitle },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
// Participant display names stay in the mock layer until conversation responses include them.
export { customerName } from "@/services/mock/authStore";
export const conversationBusesQuery = (ids: string[]) =>
  queryOptions({ queryKey: ["conversation-buses", ids], queryFn: () => busService.getMany(ids) });
