export type SupportQuery = {
  id: string;
  customer_name: string;
  query_text: string;
  status: string;
  created_at: string;
};

export type QueryDraft = {
  query_id: string;
  ai_draft: string;
  final_draft: string | null;
  source_ref: string[];
  confidence: number;
  confidence_level: "low" | "medium" | "high";
  draft_status?: "generated" | "fallback";
  llm_error?: boolean;
};

export type AuditLog = {
  id: string;
  query_id: string;
  status: string;
  original_draft: string;
  final_draft: string;
  created_at: string;
};
