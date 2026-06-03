export type SupportQuery = {
  id: string;
  customer_name: string;
  query_text: string;
  status: string;
  created_at: string;
};

export type AuditLog = {
  id: string;
  query_id: string;
  status: string;
  original_draft: string;
  final_draft: string;
  created_at: string;
};
