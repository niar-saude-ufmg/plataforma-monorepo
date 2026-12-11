import type { QuestionnaireDefinition, QuestionnaireDraftAnswersInput } from '@niar/contracts';
import type { VerificationResult } from '../VerificationResults';

export type ProjectReviewQuestionnaire = {
  definition: QuestionnaireDefinition;
  answers: QuestionnaireDraftAnswersInput | null;
};

export type ProjectReviewTexts = {
  questionnaireTitle: string;
  questionnaireDescription: string;
  pending: (sections: string[]) => string;
  complete: string;
  reviewQuestionnaire: string;
  projectTitle: string;
  projectDescription: string;
  noContent: string;
  reviewProject: string;
  run: string;
  idle: string;
  running: string;
  runningDescription: string;
  resultTitle: string;
  resultDescription: (passed: number, total: number) => string;
  statusLabels: Record<VerificationResult['status'], string>;
  error: string;
  errorDescription: string;
};

export type ProjectReviewProps = {
  onReviewQuestionnaire?: () => void;
  onReviewProject: () => void;
  onRunChecklist: () => void;
  status: 'idle' | 'pending' | 'succeeded' | 'failed';
  results: VerificationResult[];
  progress: { pending: string[] } | null;
  hasProjectContent: boolean;
  disabled: boolean;
  texts: ProjectReviewTexts;
};
