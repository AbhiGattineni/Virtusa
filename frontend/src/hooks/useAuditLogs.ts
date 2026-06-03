import { useQuery } from "@tanstack/react-query";
import { fetchAuditLogs } from "../api/audit";

export function useAuditLogs() {
  return useQuery({
    queryKey: ["auditLogs"],
    queryFn: fetchAuditLogs,
  });
}
