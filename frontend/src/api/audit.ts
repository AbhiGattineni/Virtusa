import { api } from "./client";
import type { AuditLog } from "./types";

export async function fetchAuditLogs(): Promise<AuditLog[]> {
  const { data } = await api.get<AuditLog[]>("/api/audit/log");
  return data;
}
