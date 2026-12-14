import type { QuestionnaireWizardSectionData } from '@niar/contracts';
export type AssistantMessage = {
  id: number;
  role: string;
  content: string;
  created_at: string;
  channel?: string;
  section_key?: string | null;
};

export type ProjectSectionDraft = {
  content: string;
  complete: boolean;
  missing: string[];
};

export type SectionData = QuestionnaireWizardSectionData;

export type ProjectSubmission = {
  project_id: number;
  project_version_id: number;
  version_number: number;
  source_wizard_session_id: number;
  status: string;
  snapshot: Record<string, unknown>;
  revision_request: {
    evaluation_id: number;
    justification: string | null;
    requested_at: string | null;
  } | null;
};

export type ProjectSubmissionAcknowledgement = {
  submitted: boolean;
  project_id: number;
  version_number: number;
};

export interface WizardSession {
  submission?: ProjectSubmission | null;
  id: number;
  wizard_type: string;
  current_step: string;
  title: string;
  dataset_id: number | null;
  linked_project_id: number | null;
  section_data: SectionData;
  script_content: string;
  validation_result: Record<string, unknown>;
  quality_checklist: {
    items?: Array<{
      id?: string;
      item: string;
      passed: boolean;
      note: string;
      step?: string;
    }>;
  };
  llm_model_used: string;
  created_at: string;
  updated_at: string;
  messages: AssistantMessage[];
  linked_cleaning_step?: string | null;
  section_template?: {
    id: number;
    template_key: string;
    version: number;
    sections: Array<{ key: string; label: string; guidance: string[]; required: boolean }>;
  } | null;
}

export type CleaningVersion = {
  id: number;
  session_id: number;
  version_number: number;
  label: string;
  script_content: string;
  validation_result: Record<string, unknown>;
  messages_snapshot: Array<{ role: string; content: string }>;
  notes: string;
  created_at: string;
};

export type DatasetSummary = {
  id: number;
  name: string;
  description: string;
};

export type DatasetSchema = DatasetSummary & {
  schema_text: string;
  tables: Array<{
    id: number;
    name: string;
    description: string;
    sample_rows: Array<Record<string, unknown>>;
    columns: Array<{
      id: number;
      name: string;
      data_type: string;
      nullable: boolean;
      is_primary_key: boolean;
      is_foreign_key: boolean;
      description: string;
      valid_values: string;
      is_phi: boolean;
    }>;
  }>;
};

export type AdminDataset = DatasetSummary & { enabled: boolean };
export type Setting = { key: string; value: string };
export type AuditEntry = Record<string, unknown>;
export type AdminUser = {
  id: number;
  email: string;
  full_name: string;
  role: string;
  account_status: string;
};

export type DownloadedFile = { blob: Blob; filename: string };
