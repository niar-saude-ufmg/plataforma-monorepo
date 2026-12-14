import { useState } from 'react';
import type { ProjectReviewProps, ProjectReviewQuestionnaire } from '../../components/ProjectReview';
import type { ProjectContext, ProjectStageResult } from '../use-project/use-project.types';
import type { OperationState } from '../../types/api.types';
import { getProjectProgress, getQuestionnaireProgress, toVerificationResults } from './use-project-review.steps';

export function useProjectReview({ project, questionnaire, values, sections, projectTitleLabel, qualityOperation, onRunQualityCheck, onRetryQualityCheck }: {
  project: ProjectContext;
  questionnaire: ProjectReviewQuestionnaire | null;
  values: Record<string, string>;
  sections: readonly { key: string; label: string; required: boolean }[];
  projectTitleLabel: string;
  qualityOperation: OperationState;
  onRunQualityCheck: () => void;
  onRetryQualityCheck: () => void;
}) {
  const [continueConfirmationOpen, setContinueConfirmationOpen] = useState(false);
  const hasProjectContent = Object.values(values).some((value) => value.trim().length > 0);
  const qualityChecklist = project.session?.quality_checklist.items ?? [];
  const status = qualityOperation.status === 'pending' || qualityOperation.status === 'failed'
    ? qualityOperation.status
    : qualityOperation.status === 'succeeded' || qualityChecklist.length > 0 ? 'succeeded' : 'idle';
  const includeQuestionnaire = project.steps.some(({ key }) => key === 'questionnaire');
  const progress = questionnaire && includeQuestionnaire ? getQuestionnaireProgress(questionnaire.definition, questionnaire.answers) : null;
  const projectProgress = getProjectProgress(sections, values, {
    label: projectTitleLabel,
    value: project.title,
    required: true,
  });
  const hasPendingFields = Boolean(
    progress?.pending.length
    || projectProgress.pending.length
    || qualityChecklist.some(({ passed }) => !passed),
  );
  const dataEngineeringStep = project.steps.findIndex(({ key }) => key === 'data_engineering');
  const dataEngineeringVisited = dataEngineeringStep >= 0 && project.furthestStep >= dataEngineeringStep;
  const continueToNextStep = () => {
    if (hasPendingFields && !dataEngineeringVisited) {
      setContinueConfirmationOpen(true);
      return;
    }
    project.goNext();
  };
  const confirmContinue = () => {
    setContinueConfirmationOpen(false);
    project.goNext();
  };
  const props: Omit<ProjectReviewProps, 'texts'> = {
    status,
    results: toVerificationResults(qualityChecklist),
    progress,
    projectProgress,
    hasProjectContent,
    disabled: project.saving || qualityOperation.status === 'pending',
    error: qualityOperation.error?.message,
    onRetry: qualityOperation.status === 'failed' ? onRetryQualityCheck : undefined,
    continueConfirmationOpen,
    onCancelContinue: () => setContinueConfirmationOpen(false),
    onConfirmContinue: confirmContinue,
    onRunChecklist: onRunQualityCheck,
    onReviewQuestionnaire: includeQuestionnaire ? () => { void project.goToStep('questionnaire'); } : undefined,
    onReviewProject: () => { void project.goToStep('project'); },
  };
  const navigation = {
    onBack: project.goBack,
    onNext: continueToNextStep,
    onExit: project.onNavigateToProjects,
  };
  return { props, navigation } satisfies ProjectStageResult<Omit<ProjectReviewProps, 'texts'>, typeof navigation>;
}
