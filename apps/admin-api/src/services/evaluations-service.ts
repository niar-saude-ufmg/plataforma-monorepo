import { API_MESSAGES } from "@niar/contracts";
import { AppError } from "../errors/app-error.js";
import type { ReportDeliveryResponse } from "@niar/contracts";
import type { AuthenticatedUser } from "../middlewares/auth.js";
import { evaluationsRepository, type EvaluationDetails } from "../repositories/evaluations-repository.js";
import type { AssignEvaluationInput, ReceiveReportInput, UpdateEvaluationInput } from "../schemas/evaluation-schema.js";

const toUser = (user: { id: number; fullName: string; email: string; role: string } | null) =>
  user ? { user_id: user.id, full_name: user.fullName, email: user.email, role: user.role } : null;

const toResponse = (evaluation: EvaluationDetails) => ({
  id: evaluation.id,
  round_number: evaluation.roundNumber,
  delivery_number: evaluation.deliveryNumber,
  committee_member_user_id: evaluation.committeeMemberUserId,
  project_version: {
    id: evaluation.projectVersion.id,
    project_id: evaluation.projectVersion.projectId,
    version_number: evaluation.projectVersion.versionNumber,
    status: evaluation.projectVersion.status,
    submitted_at: evaluation.projectVersion.submittedAt?.toISOString() ?? null,
    created_at: evaluation.projectVersion.createdAt.toISOString()
  },
  project: {
    id: evaluation.projectVersion.project.id,
    owner_user_id: evaluation.projectVersion.project.ownerUserId,
    title: evaluation.projectVersion.project.title
  },
  assigned_to: toUser(evaluation.assignedTo),
  assigned_by: toUser(evaluation.assignedBy),
  evaluated_by: toUser(evaluation.evaluatedBy),
  status: evaluation.status,
  justification: evaluation.justification,
  certification_decision: evaluation.certificationDecision,
  certification_reason: evaluation.certificationReason,
  evaluated_at: evaluation.evaluatedAt?.toISOString() ?? null,
  created_at: evaluation.createdAt.toISOString(),
  updated_at: evaluation.updatedAt.toISOString()
});

export const evaluationsService = {
  assign: async (projectVersionId: number, data: AssignEvaluationInput, currentUser: AuthenticatedUser, ipAddress: string) => {
    const assignedToUserId = data.assigned_to_user_id ?? (currentUser.role === "committee" ? currentUser.id : undefined);
    if (!assignedToUserId) throw new AppError(API_MESSAGES.assignmentTargetRequired, 400);
    if (currentUser.role !== "admin" && currentUser.role !== "committee") {
      throw new AppError(API_MESSAGES.assignmentForbidden, 403);
    }
    return toResponse(await evaluationsRepository.assign({ projectVersionId, assignedToUserId, actorUserId: currentUser.id, actorRole: currentUser.role, ipAddress }));
  },
  get: async (projectVersionId: number, currentUser: AuthenticatedUser) => {
    if (currentUser.role !== "admin" && currentUser.role !== "committee") {
      throw new AppError(API_MESSAGES.evaluationReadForbidden, 403);
    }
    return toResponse(await evaluationsRepository.findByProjectVersionId(projectVersionId));
  },
  receiveReport: async (projectVersionId: number, data: ReceiveReportInput, currentUser: AuthenticatedUser, ipAddress: string): Promise<ReportDeliveryResponse> => {
    const evaluation = await evaluationsRepository.receiveReport({
      projectVersionId,
      actorUserId: currentUser.id,
      actorRole: currentUser.role,
      ipAddress,
      deliveryNumber: data.delivery_number,
      documents: data.documents.map((document) => ({
        sourceExportArtifactId: document.source_export_artifact_id,
        questionnaireId: document.questionnaire_id
      }))
    });
    return { project_version_id: projectVersionId, delivery_number: evaluation.deliveryNumber };
  },

  update: async (projectVersionId: number, data: UpdateEvaluationInput, currentUser: AuthenticatedUser, ipAddress: string) => {
    if (currentUser.role !== "committee") throw new AppError(API_MESSAGES.committeeDecisionOnly, 403);
    return toResponse(await evaluationsRepository.decide({
      projectVersionId,
      actorUserId: currentUser.id,
      status: data.status,
      evaluationId: data.evaluation_id,
      justification: data.justification?.trim() ?? "",
      certificationDecision: data.certification_decision,
      certificationReason: data.certification_reason?.trim(),
      ipAddress
    }));
  }
};
