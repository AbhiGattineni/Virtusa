import { useQuery } from "@tanstack/react-query";
import { fetchQueryDraft } from "../api/queries";

export function useQueryDraft(queryId: string | null) {
  return useQuery({
    queryKey: ["draft", queryId],
    queryFn: () => fetchQueryDraft(queryId!),
    enabled: Boolean(queryId),
  });
}
