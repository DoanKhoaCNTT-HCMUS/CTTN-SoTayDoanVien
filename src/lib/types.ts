export type UserRole = "member" | "branch_officer" | "admin";

export interface PublicUser {
  id: number;
  email: string;
  student_id: string;
  full_name: string;
  branch_name: string;
  role: UserRole;
  position_title: string;
  avatar_url: string;
  authenticated: boolean;
}

export type DocumentStatus = "approved" | "pending" | "draft";

export interface HandbookDocument {
  id: number;
  code: string;
  title: string;
  category: string;
  issuer: string;
  issued_date: string;
  summary: string;
  content: string;
  status: DocumentStatus;
  rag_indexed: number;
  file_size: string;
  download_count: number;
  view_count: number;
  created_by: string;
  approved_by: string | null;
  updated_at: string;
  source_file?: string | null;
  source_mtime?: number | null;
}

export interface CitationItem {
  index: number;
  documentId: number;
  documentCode: string;
  documentTitle: string;
  issuer: string;
  issuedDate: string;
  sectionLabel: string;
  excerpt: string;
  fullContent: string;
}

export interface OfficerProfile {
  id: string;
  fullName: string;
  position: string;
  unit: string;
  responsibility: string;
  email?: string;
  office?: string;
  scope: "faculty" | "university";
}

export interface AttachedTemplateDoc {
  id: number;
  code: string;
  title: string;
  category: string;
  issuer: string;
  issued_date: string;
  file_size: string;
  summary: string;
  content: string;
  source_file?: string | null;
  fileExt: string;
}

export interface WorkflowStep {
  step: number;
  title: string;
  description: string;
  templateCodes?: string[];
}

export interface WorkflowGuidePayload {
  key: string;
  icon: string;
  badge: string;
  title: string;
  summary: string;
  steps: WorkflowStep[];
  templates: AttachedTemplateDoc[];
  officers: OfficerProfile[];
  defaultChecklist: string[];
}

export interface ChatSessionRecord {
  id: number;
  user_id: number | null;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface ChatMessageRecord {
  id: number;
  session_id: number;
  role: "user" | "assistant";
  content: string;
  status: "verified" | "insufficient" | null;
  citations: CitationItem[];
  followups: string[];
  workflow?: WorkflowGuidePayload | null;
  feedback: "up" | "down" | null;
  created_at: string;
}

export type TicketStatus = "Chờ tiếp nhận" | "Đang xử lý" | "Đã phản hồi";

export interface TicketRecord {
  id: number;
  code: string;
  user_id: number | null;
  sender_name: string;
  sender_branch: string;
  category: string;
  title: string;
  description: string;
  attachment_name: string | null;
  attachment_path: string | null;
  status: TicketStatus;
  admin_reply: string | null;
  replied_by: string | null;
  replied_at: string | null;
  promoted_doc_id: number | null;
  created_at: string;
}

export interface BranchChecklistItem {
  id: number;
  branch_name: string;
  workflow_key: string;
  title: string;
  is_completed: number;
  sort_order: number;
  updated_at: string;
}

export interface RedAddressRecord {
  id: number;
  name: string;
  badge: string;
  district: string;
  address: string;
  distance_km: number;
  summary: string;
  history_detail: string;
  ticket_info: string;
  opening_hours: string;
  suggested_activity: string;
  image_url: string;
  visit_count: number;
}

export interface RedAddressTripRecord {
  id: number;
  address_id: number;
  address_name?: string;
  branch_name: string;
  contact_name: string;
  contact_email: string;
  planned_date: string;
  participant_count: number;
  note: string;
  created_at: string;
}

export interface AuditLogRecord {
  id: number;
  actor_name: string;
  actor_role: string;
  action: string;
  target_type: string;
  target_label: string;
  created_at: string;
}

export interface DashboardStats {
  approvedDocuments: number;
  totalDocuments: number;
  pendingDocuments: number;
  answeredQuestions: number;
  citationAccuracy: number;
  activeBranches: number;
  satisfactionRate: number;
  openTickets: number;
  totalTickets: number;
  redAddressesCount: number;
}
