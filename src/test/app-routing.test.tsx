import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
  it.each([
    ["/find-my-trip", "/find-my-trip/"],
    ["/find-my-trip/trip-1", "/find-my-trip/$tripId"],
    ["/my-trips", "/my-trips"],
    ["/operator/trips", "/operator/trips/"],
    ["/operator/trips/create", "/operator/trips/create"],
    ["/operator/trips/trip-1", "/operator/trips/$tripId"],
    ["/operator/trips/trip-1/bookings", "/operator/trips/$tripId_/bookings"],
    ["/login/customer", "/login/customer"],
    ["/login/operator", "/login/operator"],
    ["/register/customer", "/register/customer"],
    ["/register/operator", "/register/operator"],
    ["/buses", "/buses/"],
    ["/buses/bus-1", "/buses/$busId"],
    ["/operators/op-1", "/operators/$operatorId"],
    ["/customer/profile", "/customer/profile"],
    ["/customer/saved-buses", "/customer/saved-buses"],
    ["/customer/inquiries", "/customer/inquiries"],
    ["/messages/conv-1", "/messages/$conversationId"],
    ["/operator/dashboard", "/operator/dashboard"],
    ["/operator/buses", "/operator/buses/"],
    ["/operator/buses/new", "/operator/buses/new"],
    ["/operator/buses/bus-1/edit", "/operator/buses/$busId/edit"],
    ["/operator/inquiries", "/operator/inquiries"],
    ["/operator/availability", "/operator/availability"],
    ["/operator/messages", "/operator/messages"],
  ])("matches %s to its requested page", (url, routeId) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes(url).at(-1)?.routeId).toBe(routeId);
  });
});
