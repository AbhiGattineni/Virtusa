import { useQuery } from "@tanstack/react-query";
import { fetchQueries } from "../api/queries";

export function useQueries() {
  return useQuery({
    queryKey: ["queries"],
    queryFn: fetchQueries,
  });
}
