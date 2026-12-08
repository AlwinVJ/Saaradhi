import { USE_MOCK, WS_BASE_URL } from "@/constants/config";
import type { Conversation, Message, UserRole } from "@/types";
import { tempId } from "@/utils/format";
import { mockConversations, mockMessages } from "../mock/data";
import { apiClient, mockDelay } from "./client";

type Listener = (m: Message) => void;
const listeners = new Map<string, Set<Listener>>();
const emit = (m: Message) => listeners.get(m.conversation_id)?.forEach((l) => l(m));

function store(m: Message) {
  mockMessages.push(m);
  const c = mockConversations.find((x) => x.id === m.conversation_id);
  if (c) {
    c.last_message_preview = m.kind === "package_offer" ? "Sent a package offer" : m.body;
    c.last_message_at = m.created_at;
    if (m.sender_role === "customer") c.unread_operator += 1;
    else c.unread_customer += 1;
  }
}

const AUTO_REPLIES = [
  "Thanks for the message! Let me check the schedule and get back shortly.",
  "Noted. We can adjust the package — could you share the exact route?",
  "Sure, that works for us. Shall I send a revised offer?",
];

export const chatService = {
  conversations: (role: UserRole, ownerId: string): Promise<Conversation[]> =>
    USE_MOCK
      ? mockDelay(
          mockConversations
            .filter((c) => (role === "operator" ? c.operator_id : c.customer_id) === ownerId)
            .sort((a, b) => b.last_message_at.localeCompare(a.last_message_at)),
        )
      : apiClient.get("/conversations", { role }),
  messages: (conversationId: string): Promise<Message[]> =>
    USE_MOCK
      ? mockDelay(mockMessages.filter((m) => m.conversation_id === conversationId))
      : apiClient.get(`/conversations/${conversationId}/messages`),
  markRead: async (conversationId: string, role: UserRole): Promise<void> => {
    if (!USE_MOCK) return apiClient.post(`/conversations/${conversationId}/read`);
    const c = mockConversations.find((x) => x.id === conversationId);
    if (c) {
      if (role === "operator") c.unread_operator = 0;
      else c.unread_customer = 0;
    }
  },
  send: async (msg: Omit<Message, "id" | "created_at" | "read">): Promise<Message> => {
    if (!USE_MOCK) return apiClient.post(`/conversations/${msg.conversation_id}/messages`, msg);
    const full: Message = {
      ...msg,
      id: tempId("msg"),
      created_at: new Date().toISOString(),
      read: true,
    };
    store(full);
    // Simulated counterpart reply, delivered the way a WebSocket push would be.
    setTimeout(() => {
      const reply: Message = {
        id: tempId("msg"),
        conversation_id: msg.conversation_id,
        sender_id: msg.sender_role === "customer" ? "operator" : "customer",
        sender_role: msg.sender_role === "customer" ? "operator" : "customer",
        kind: "text",
        body: AUTO_REPLIES[mockMessages.length % AUTO_REPLIES.length] ?? "Okay!",
        created_at: new Date().toISOString(),
        read: false,
      };
      store(reply);
      emit(reply);
    }, 1800);
    return mockDelay(full, 80);
  },
  /** Subscribe to pushed messages. Mock: in-memory events. Live: FastAPI WebSocket at /ws/conversations/{id}. */
  subscribe: (conversationId: string, cb: Listener): (() => void) => {
    if (!USE_MOCK && typeof WebSocket !== "undefined") {
      const ws = new WebSocket(`${WS_BASE_URL}/ws/conversations/${conversationId}`);
      ws.onmessage = (e) => cb(JSON.parse(String(e.data)) as Message);
      return () => ws.close();
    }
    const set = listeners.get(conversationId) ?? new Set();
    set.add(cb);
    listeners.set(conversationId, set);
    return () => set.delete(cb);
  },
};
