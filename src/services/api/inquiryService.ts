import { authService } from "./authService";
import { USE_MOCK } from "@/constants/config";
import type { Inquiry, InquiryStatus, NewInquiryPayload } from "@/types";
import { tempId } from "@/utils/format";
import { mockBuses, mockConversations, mockInquiries, mockMessages } from "../mock/data";
import { apiClient, mockDelay } from "./client";

export const inquiryService = {
  forCustomer: (customerId: string): Promise<Inquiry[]> =>
    USE_MOCK
      ? mockDelay(mockInquiries.filter((i) => i.customer_id === customerId))
      : apiClient.get("/customers/me/inquiries"),
  forOperator: (operatorId: string): Promise<Inquiry[]> =>
    USE_MOCK
      ? mockDelay(mockInquiries.filter((i) => i.operator_id === operatorId))
      : apiClient.get("/operators/me/inquiries"),
  /** Creates the inquiry and its conversation; returns both ids. */
  create: async (p: NewInquiryPayload): Promise<Inquiry> => {
    if (!USE_MOCK) return apiClient.post("/inquiries", p);
    const customer = await authService.getCurrentUser();
    if (!customer || customer.role !== "customer")
      throw new Error("Log in as a customer to send an inquiry.");
    const bus = mockBuses.find((b) => b.id === p.bus_id);
    if (!bus) throw new Error("Bus not found");
    const now = new Date().toISOString();
    const inquiry: Inquiry = {
      ...p,
      id: tempId("inq"),
      customer_id: customer.id,
      operator_id: bus.operator_id,
      status: "new",
      created_at: now,
    };
    const existing = mockConversations.find(
      (c) => c.bus_id === bus.id && c.customer_id === customer.id,
    );
    const convId = existing?.id ?? tempId("conv");
    inquiry.conversation_id = convId;
    const body = `Inquiry: ${p.passenger_count} passengers, ${p.start_date} → ${p.end_date}, pickup ${p.pickup_locality}, budget ₹${p.budget.toLocaleString("en-IN")}.${p.message ? `\n${p.message}` : ""}`;
    mockMessages.push({
      id: tempId("msg"),
      conversation_id: convId,
      sender_id: customer.id,
      sender_role: "customer",
      kind: "text",
      body,
      created_at: now,
      read: true,
    });
    if (existing) {
      existing.last_message_preview = body;
      existing.last_message_at = now;
      existing.inquiry_id = inquiry.id;
    } else
      mockConversations.unshift({
        id: convId,
        customer_id: customer.id,
        operator_id: bus.operator_id,
        bus_id: bus.id,
        inquiry_id: inquiry.id,
        last_message_preview: body,
        last_message_at: now,
        unread_customer: 0,
        unread_operator: 1,
      });
    mockInquiries.unshift(inquiry);
    return mockDelay(inquiry);
  },
  setStatus: async (id: string, status: InquiryStatus): Promise<void> => {
    if (!USE_MOCK) return apiClient.patch(`/inquiries/${id}`, { status });
    const inq = mockInquiries.find((i) => i.id === id);
    if (inq) inq.status = status;
    return mockDelay(undefined);
  },
};
