import { USE_MOCK } from "@/constants/config";
import type { Operator } from "@/types";
import { mockOperators } from "../mock/data";
import { apiClient, mockDelay } from "./client";

export const operatorService = {
  list: (): Promise<Operator[]> =>
    USE_MOCK ? mockDelay(mockOperators, 0) : apiClient.get("/operators"),
  get: (id: string): Promise<Operator | null> =>
    USE_MOCK
      ? mockDelay(mockOperators.find((o) => o.id === id) ?? null)
      : apiClient.get(`/operators/${id}`),
};
