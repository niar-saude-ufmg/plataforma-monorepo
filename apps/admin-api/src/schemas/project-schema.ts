import { API_MESSAGES } from "@niar/contracts";
import { z } from "zod";

export const projectStatusSchema = z.enum([
  "submitted_for_review",
  "submitted_to_committee",
  "approved_to_schedule",
  "rejected_to_safe_room",
  "resubmitted_for_review",
  "resubmitted_to_committee",
  "under_review",
  "scheduled_for_safe_room",
  "approved_for_safe_room",
  "under_safe_room",
  "report_submitted",
  "report_under_review",
  "safe_room_reuse_requested",
  "rescheduled_for_safe_room",
  "reapproved_for_safe_room",
  "report_resubmitted",
  "needs_changes",
  "approved",
  "rejected"
]);

export const projectEvaluationStatusSchema = z.enum([
  "sent_to_committee",
  "approved_by_committee",
  "rejected_by_committee",
  "needs_changes_by_committee",
  "needs_changes",
  "approved",
  "rejected",
  "waiting",
  "to_review",
  "project_approved",
  "project_rejected",
  "project_changes_requested",
  "report_approved",
  "report_rejected",
  "report_changes_requested"
]);

const optionalDate = (boundary: "from" | "to") =>
  z.preprocess(
    (value) => {
      if (boundary === "to" && typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return `${value}T23:59:59.999Z`;
      }
      return value;
    },
    z.coerce.date().optional()
  );

export const listProjectsQuerySchema = z
  .object({
    page: z.coerce.number().int().positive().default(1),
    page_size: z.coerce.number().int().positive().max(100).default(20),
    status: projectStatusSchema.optional(),
    evaluation_status: projectEvaluationStatusSchema.optional(),
    submitted_from: optionalDate("from"),
    submitted_to: optionalDate("to"),
    updated_from: optionalDate("from"),
    updated_to: optionalDate("to"),
    researcher_id: z.coerce.number().int().positive().optional(),
    version_number: z.coerce.number().int().positive().optional(),
    document_type: z.string().trim().min(1).max(100).optional(),
    has_document: z.enum(["true", "false"]).transform((value) => value === "true").optional(),
    search: z.string().trim().min(1).max(255).optional(),
    order_by: z.enum(["updated_at", "submitted_at", "title", "id"]).default("updated_at"),
    order_direction: z.enum(["asc", "desc"]).default("desc")
  })
  .refine((query) => !query.submitted_from || !query.submitted_to || query.submitted_from <= query.submitted_to, {
    message: API_MESSAGES.submittedDateRangeInvalid,
    path: ["submitted_to"]
  })
  .refine((query) => !query.updated_from || !query.updated_to || query.updated_from <= query.updated_to, {
    message: API_MESSAGES.updatedDateRangeInvalid,
    path: ["updated_to"]
  });

export const projectParamsSchema = z.object({
  projectId: z.coerce.number().int().positive()
});

export const projectDocumentParamsSchema = projectParamsSchema.extend({
  documentId: z.coerce.number().int().positive()
});

export type ProjectStatusCode = z.infer<typeof projectStatusSchema>;
export type ProjectEvaluationStatusCode = z.infer<typeof projectEvaluationStatusSchema>;
export type ListProjectsQuery = z.infer<typeof listProjectsQuerySchema>;

export type ProjectStatusResponse = {
  evaluation_id: number | null;
  code: ProjectStatusCode;
  label: string;
  version_number: number;
  project_version_id: number;
  created_at: string;
  notes: string | null;
};

export type ProjectDocumentResponse = {
  delivery_number: number;
  questionnaire_id: number | null;
  id: number;
  version_number: number;
  project_version_id: number;
  document_type: string;
  original_filename: string;
  created_at: string;
  download_url: string;
};

export type ProjectResearcherResponse = {
  id: number;
  full_name: string;
  email: string;
};

export type ProjectEvaluationResponse = {
  assigned_to_user_id: number | null;
  round_number: number;
  delivery_number: number;
  id: number;
  version_number: number;
  project_version_id: number;
  status: ProjectEvaluationStatusCode;
  justification: string | null;
  certification_decision: "granted" | "not_granted" | null;
  certification_reason: string | null;
  evaluated_at: string | null;
  updated_at: string;
};

export type ProjectResponse = {
  id: number;
  project_version_id: number | null;
  title: string;
  updated_at: string;
  researcher: ProjectResearcherResponse;
  versions: {
    id: number;
    version_number: number;
    source_wizard_session_id: number;
    status: ProjectStatusCode;
    revision_evaluation_id: number | null;
    characterization_snapshot: unknown;
    submitted_at: string | null;
  }[];
  current_version: { id: number; version_number: number; status: ProjectStatusCode; revision_evaluation_id: number | null } | null;
  evaluation_status?: ProjectEvaluationStatusCode;
  status: ProjectStatusResponse[];
  documents: ProjectDocumentResponse[];
  evaluations?: ProjectEvaluationResponse[];
};

export type ProjectListResponse = {
  items: ProjectResponse[];
  pagination: {
    page: number;
    page_size: number;
    total_items: number;
    total_pages: number;
  };
};

export const projectDocumentsArchiveQuerySchema = z.object({
  document_ids: z.string().min(1).transform((value) => value.split(",")).pipe(
    z.array(z.coerce.number().int().positive()).min(1).max(100)
  ).refine((ids) => new Set(ids).size === ids.length, "Os IDs dos documentos não podem se repetir")
}).strict();
