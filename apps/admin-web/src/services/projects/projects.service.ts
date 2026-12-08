import { requestJson, requestDownload } from '../api/api.service';

import type {
  AssignedProjectEvaluation,
  AssignProjectEvaluationInput,
  EvaluateProjectInput,
  ProjectListPagination,
  Project,
  ProjectDocument,
  ProjectEvaluation,
  ProjectListParams,
  ProjectListResponse,
  ProjectStatusEntry,
  ResearcherSummary,
} from '../../types/project.types';

import { type DownloadedFile } from '../../utils/download-file';

export function toResearcher(raw: any): ResearcherSummary {
  return {
    id: raw.id,
    fullName: raw.full_name,
    email: raw.email,
  };
}

export function toStatusEntry(raw: any): ProjectStatusEntry {
  return {
    code: raw.code,
    label: raw.label,
    versionNumber: raw.version_number,
    createdAt: raw.created_at,
    notes: raw.notes,
  };
}

export function toDocument(raw: any): ProjectDocument {
  return {
    id: raw.id,
    versionNumber: raw.version_number,
    documentType: raw.document_type,
    originalFilename: raw.original_filename,
    createdAt: raw.created_at,
  };
}

export function toEvaluation(raw: any): ProjectEvaluation {
  return {
    id: raw.id,
    projectVersionId: raw.project_version_id,
    assignedToUserId: raw.assigned_to_user_id,
    versionNumber: raw.version_number,
    status: raw.status,
    justification: raw.justification,
    certificationDecision: raw.certification_decision,
    certificationReason: raw.certification_reason,
    evaluatedAt: raw.evaluated_at,
    updatedAt: raw.updated_at,
  };
}

export function toProject(raw: any): Project {
  const project: Project = {
    id: raw.id,
    projectVersionId: raw.project_version_id ?? null,
    title: raw.title,
    updatedAt: raw.updated_at,
    researcher: toResearcher(raw.researcher),
    status: (raw.status ?? []).map(toStatusEntry),
    documents: (raw.documents ?? []).map(toDocument),
  };

  // Só admin e committee recebem esses campos.
  if (raw.evaluation_status !== undefined) {
    project.evaluationStatus = raw.evaluation_status;
  }
  if (raw.evaluations !== undefined) {
    project.evaluations = raw.evaluations.map(toEvaluation);
  }

  return project;
}

const toEvaluationUser = (raw: any): AssignedProjectEvaluation['assignedTo'] =>
  raw
    ? {
        userId: raw.user_id,
        fullName: raw.full_name,
        email: raw.email,
        role: raw.role,
      }
    : null;

export function toAssignedProjectEvaluation(raw: any): AssignedProjectEvaluation {
  return {
    id: raw.id,
    projectVersion: {
      id: raw.project_version.id,
      projectId: raw.project_version.project_id,
      versionNumber: raw.project_version.version_number,
      status: raw.project_version.status,
      submittedAt: raw.project_version.submitted_at,
      createdAt: raw.project_version.created_at,
    },
    project: {
      id: raw.project.id,
      ownerUserId: raw.project.owner_user_id,
      title: raw.project.title,
    },
    assignedTo: toEvaluationUser(raw.assigned_to),
    assignedBy: toEvaluationUser(raw.assigned_by),
    evaluatedBy: toEvaluationUser(raw.evaluated_by),
    status: raw.status,
    justification: raw.justification,
    certificationDecision: raw.certification_decision,
    certificationReason: raw.certification_reason,
    evaluatedAt: raw.evaluated_at,
    createdAt: raw.created_at,
    updatedAt: raw.updated_at,
  };
}

export function toProjectListPagination(raw: any): ProjectListPagination {
  return {
    page: raw.page,
    pageSize: raw.page_size,
    totalItems: raw.total_items,
    totalPages: raw.total_pages,
  };
}

export async function getProjectsRequest(
  params: ProjectListParams = {},
): Promise<ProjectListResponse> {
  const query = new URLSearchParams();
  if (params.page !== undefined) query.set('page', String(params.page));
  if (params.pageSize !== undefined) query.set('page_size', String(params.pageSize));
  if (params.status) query.set('status', params.status);
  if (params.evaluationStatus) query.set('evaluation_status', params.evaluationStatus);
  if (params.submittedFrom) query.set('submitted_from', params.submittedFrom);
  if (params.submittedTo) query.set('submitted_to', params.submittedTo);
  if (params.updatedFrom) query.set('updated_from', params.updatedFrom);
  if (params.updatedTo) query.set('updated_to', params.updatedTo);
  if (params.versionNumber !== undefined) query.set('version_number', String(params.versionNumber));
  if (params.documentType) query.set('document_type', params.documentType);
  if (params.hasDocument !== undefined) query.set('has_document', String(params.hasDocument));
  if (params.search) query.set('search', params.search);
  if (params.orderBy) query.set('order_by', params.orderBy);
  if (params.orderDirection) query.set('order_direction', params.orderDirection);

  const queryString = query.toString();
  const url = `/projects${queryString ? `?${queryString}` : ''}`;

  const body = await requestJson<{
    items: Parameters<typeof toProject>[0][];
    pagination: Parameters<typeof toProjectListPagination>[0];
  }>(url);
  return {
    items: body.items.map(toProject),
    pagination: toProjectListPagination(body.pagination),
  };
}

export async function getProjectRequest(projectId: number): Promise<Project> {
  return toProject(await requestJson<Parameters<typeof toProject>[0]>(`/projects/${projectId}`));
}

export function downloadProjectDocumentRequest(
  projectId: number,
  documentId: number,
): Promise<DownloadedFile> {
  return requestDownload(
    `/projects/${projectId}/documents/${documentId}/download`,
    `documento-projeto-${projectId}-${documentId}`,
  );
}

export async function assignProjectEvaluationRequest(
  input: AssignProjectEvaluationInput,
): Promise<AssignedProjectEvaluation> {
  return toAssignedProjectEvaluation(
    await requestJson<Parameters<typeof toAssignedProjectEvaluation>[0]>(
      `/project-versions/${input.projectVersionId}/evaluation`,
      {
        method: 'POST',
        body: JSON.stringify(
          input.assignedToUserId === undefined
            ? {}
            : { assigned_to_user_id: input.assignedToUserId },
        ),
      },
    ),
  );
}

export async function getProjectEvaluationRequest(
  projectVersionId: number,
): Promise<AssignedProjectEvaluation> {
  return toAssignedProjectEvaluation(
    await requestJson<Parameters<typeof toAssignedProjectEvaluation>[0]>(
      `/project-versions/${projectVersionId}/evaluation`,
    ),
  );
}
export async function evaluateProjectRequest(
  input: EvaluateProjectInput,
): Promise<AssignedProjectEvaluation> {
  return toAssignedProjectEvaluation(
    await requestJson<Parameters<typeof toAssignedProjectEvaluation>[0]>(
      `/project-versions/${input.projectVersionId}/evaluation`,
      {
        method: 'PUT',
        body: JSON.stringify({
          evaluation_id: input.evaluationId,
          status: input.status,
          ...(input.justification !== undefined ? { justification: input.justification } : {}),
          ...(input.status === 'report_approved'
            ? {
                certification_decision: input.certificationDecision,
                ...(input.certificationDecision === 'not_granted'
                  ? { certification_reason: input.certificationReason }
                  : {}),
              }
            : {}),
        }),
      },
    ),
  );
}
