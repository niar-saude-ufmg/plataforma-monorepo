import type { UserRole } from "@niar/contracts";
import type { AssignedProjectEvaluation, Project, ProjectEvaluation, ProjectStatus } from "../../types/project.types";
import type { RoleListConfig } from "../../types/role-list.types";

export type ProjectColumnId =
  | "title"
  | "researcher"
  | "status"
  | "evaluationStatus"
  | "updatedAt"
  | "actions";

export type ProjectFilterKey =
  | "search"
  | "status"
  | "evaluationStatus";

export type ProjectActionId = "assign" | "evaluate" | "history" | "documents";

export type ProjectListRoleConfig = RoleListConfig<ProjectColumnId, ProjectFilterKey> & {
  actions: readonly ProjectActionId[];
};

/** Configuração declarativa da listagem compartilhada de projetos por papel. */
export const PROJECT_LIST_CONFIG: Record<UserRole, ProjectListRoleConfig> = {
  admin: {
    title: "Projetos",
    description: "Gerencie os projetos, documentos e atribuições da comissão.",
    emptyStateDescription: "Ainda não existem projetos para exibir.",
    columnIds: [
      "title",
      "researcher",
      "status",
      "updatedAt",
      "actions",
    ],
    filters: ["search", "status"],
    actions: ["assign", "history", "documents"],
    columnLabels: { status: "Status do projeto" },
    filterLabels: { status: "Status do projeto" },
  },
  researcher: {
    title: "Meus projetos",
    description: "Acompanhe seus projetos, documentos e o status de cada etapa.",
    emptyStateDescription: "Você ainda não possui projetos cadastrados.",
    columnIds: ["title", "status", "updatedAt", "actions"],
    filters: ["search", "status"],
    actions: ["history", "documents"],
    columnLabels: { status: "Status" },
  },
  committee: {
    title: "Projetos",
    description:
      "Consulte os projetos disponíveis para avaliação, documentos e histórico de avaliações.",
    emptyStateDescription: "Ainda não existem projetos disponíveis para avaliação.",
    columnIds: [
      "title",
      "researcher",
      "status",
      "evaluationStatus",
      "updatedAt",
      "actions",
    ],
    filters: ["search", "status", "evaluationStatus"],
    actions: ["assign", "evaluate", "history", "documents"],
    columnLabels: {
      status: "Status do projeto",
      evaluationStatus: "Status da avaliação",
    },
    filterLabels: {
      status: "Status do projeto",
      evaluationStatus: "Status da avaliação",
    },
  },
};

const evaluationPhase = (status: ProjectStatus | undefined) => status === 'under_review' || status === 'report_under_review';

export function canEvaluateProject(project: Project, user: { id: number; role: UserRole } | null): boolean {
  if (user?.role !== 'committee' || !project.projectVersionId || !evaluationPhase(project.status.at(-1)?.code)) return false;
  const latest = project.evaluations?.filter(item => item.projectVersionId === project.projectVersionId)
    .reduce<ProjectEvaluation | undefined>((current, item) => !current || item.id > current.id ? item : current, undefined);
  return latest?.status === 'to_review' && latest.assignedToUserId === user.id;
}

export function canDecideEvaluation(evaluation: AssignedProjectEvaluation | null, project: Project | null, user: { id: number; role: UserRole } | null): boolean {
  return Boolean(evaluation && project && user?.role === 'committee'
    && evaluation.projectVersion.id === project.projectVersionId
    && evaluation.project.id === project.id
    && evaluation.status === 'to_review'
    && evaluation.assignedTo?.userId === user.id
    && evaluationPhase(evaluation.projectVersion.status));
}
