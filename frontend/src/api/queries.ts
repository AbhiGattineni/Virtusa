import { api } from "./client";
import type { QueryDraft, SupportQuery } from "./types";

export type SubmitQueryPayload = {
  customer_name: string;
  query_text: string;
};

export type EditDraftPayload = {
  edited_query_text: string;
};

export async function fetchQueries(): Promise<SupportQuery[]> {
  const { data } = await api.get<SupportQuery[]>("/api/query/list");
  return data;
}

export async function submitQuery(
  payload: SubmitQueryPayload,
): Promise<SupportQuery> {
  const { data } = await api.post<SupportQuery>("/api/query/submit", payload);
  return data;
}

export async function fetchQueryDraft(queryId: string): Promise<QueryDraft> {
  const { data } = await api.get<QueryDraft>(`/api/query/${queryId}/draft`);
  return data;
}

export async function editQueryDraft(
  queryId: string,
  payload: EditDraftPayload,
): Promise<{ message: string }> {
  const { data } = await api.put<{ message: string }>(
    `/api/query/${queryId}/edit`,
    payload,
  );
  return data;
}

export async function approveQuery(queryId: string): Promise<SupportQuery> {
  const { data } = await api.post<SupportQuery>(
    `/api/query/${queryId}/approved`,
  );
  return data;
}

export async function rejectQuery(queryId: string): Promise<SupportQuery> {
  const { data } = await api.post<SupportQuery>(`/api/query/${queryId}/reject`);
  return data;
}
