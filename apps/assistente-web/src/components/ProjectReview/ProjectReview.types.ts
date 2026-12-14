import type { QuestionnaireDefinition, QuestionnaireDraftAnswersInput } from '@niar/contracts';
import type { VerificationResult } from '../VerificationResults';

export type ProjectReviewQuestionnaire = {
  definition: QuestionnaireDefinition;
  answers: QuestionnaireDraftAnswersInput | null;
};

export type ProjectReviewTexts = {
  questionnaireTitle: string;
  questionnaireDescription: string;
  pending: string;
  pendingSummary: (total: number, required: number) => string;
  complete: string;
  noRequiredFields: string;
  noFields: string;
  reviewQuestionnaire: string;
  projectTitle: string;
  projectDescription: string;
  projectPending: string;
  projectPendingSummary: (total: number, required: number) => string;
  projectComplete: string;
  projectNoFields: string;
  projectNoRequiredFields: string;
  noContent: string;
  reviewProject: string;
  run: string;
  idle: string;
  running: string;
  runningDescription: string;
  resultTitle: string;
  resultDescription: (passed: number, total: number) => string;
  statusLabels: Record<VerificationResult['status'], string>;
  continueConfirmationTitle: string;
  continueConfirmationDescription: string;
  continueConfirmationConfirm: string;
  continueConfirmationCancel: string;
};

export type ProjectReviewProps = {
  onReviewQuestionnaire?: () => void;
  onReviewProject: () => void;
  onRunChecklist: () => void;
  status: 'idle' | 'pending' | 'succeeded' | 'failed';
  results: VerificationResult[];
  progress: { total: number; requiredTotal: number; pending: { label: string; required: boolean }[] } | null;
  projectProgress: { total: number; requiredTotal: number; pending: { label: string; required: boolean }[] } | null;
  hasProjectContent: boolean;
  disabled: boolean;
  error?: string;
  onRetry?: () => void;
  continueConfirmationOpen: boolean;
  onCancelContinue: () => void;
  onConfirmContinue: () => void;
  texts: ProjectReviewTexts;
};
