import { api } from "./client";
import type { SupportQuery } from "./types";

export async function fetchQueries(): Promise<SupportQuery[]> {
  const { data } = await api.get<SupportQuery[]>("/api/query/list");
  return data;
}
