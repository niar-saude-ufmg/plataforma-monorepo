import { PROJECT_STATUS_LABELS } from '@niar/contracts';
import type { ProjectStatus } from '@niar/contracts';
import type { StatusChipStatus } from '@niar/ui';
import type { WizardSession } from '../../types/assistant.types';

const statusColors: Partial<Record<ProjectStatus, StatusChipStatus>> = {
  under_review: 'info', report_under_review: 'info', under_safe_room: 'info',
  needs_changes: 'warning', changes_requested: 'warning', safe_room_reuse_requested: 'warning',
  approved: 'success', approved_to_schedule: 'success', approved_for_safe_room: 'success', reapproved_for_safe_room: 'success',
  rejected: 'error', rejected_to_safe_room: 'error',
};
export function projectPresentation(project: WizardSession) {
  const submission = project.submission;
  const status = submission?.status ?? 'draft';
  const label = Object.prototype.hasOwnProperty.call(PROJECT_STATUS_LABELS, status)
    ? PROJECT_STATUS_LABELS[status as ProjectStatus] : 'Status indisponível';
  const editable = submission?.revision_request != null && ['needs_changes', 'changes_requested'].includes(status);
  return {
    label, color: statusColors[status as ProjectStatus] ?? 'default',
    version: submission ? String(submission.version_number) : '—',
    action: !submission ? 'Continuar' : editable ? 'Editar' : 'Acompanhar na Plataforma',
    editable: !submission || editable,
  };
}

export function projectUpdatedAt(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short', timeStyle: 'short',
  }).format(date);
}
