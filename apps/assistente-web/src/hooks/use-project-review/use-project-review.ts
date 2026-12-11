import { useEffect, useRef, useState } from 'react';
import type { ProjectReviewProps, ProjectReviewQuestionnaire } from '../../components/ProjectReview';
import type { VerificationResult } from '../../components/VerificationResults';
import type { ProjectContext, ProjectStageResult } from '../use-project/use-project.types';
import { getQuestionnaireProgress, toVerificationResults } from './use-project-review.steps';
import { PREVIEW_CHECKLIST } from './use-project-review.fixtures';

export function useProjectReview({ project, questionnaire, values }: {
  project: ProjectContext;
  questionnaire: ProjectReviewQuestionnaire | null;
  values: Record<string, string>;
}) {
  const [status, setStatus] = useState<'idle' | 'pending' | 'succeeded' | 'failed'>('idle');
  const [results, setResults] = useState<VerificationResult[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const busy = useRef(false);
  const hasProjectContent = Object.values(values).some((value) => value.trim().length > 0);
  const contentKey = JSON.stringify(values);
  useEffect(() => {
    clearTimeout(timer.current);
    busy.current = false;
    setStatus('idle');
    setResults([]);
    return () => clearTimeout(timer.current);
  }, [contentKey]);

  const runChecklist = () => {
    if (project.saving || busy.current) return;
    setResults([]);
    if (!hasProjectContent) { setStatus('failed'); return; }
    busy.current = true;
    setStatus('pending');
    timer.current = setTimeout(() => {
      busy.current = false;
      setResults(toVerificationResults(PREVIEW_CHECKLIST));
      setStatus('succeeded');
    }, 800);
  };
  const includeQuestionnaire = project.steps.some(({ key }) => key === 'questionnaire');
  const props: Omit<ProjectReviewProps, 'texts'> = {
    status,
    results,
    progress: questionnaire && includeQuestionnaire ? getQuestionnaireProgress(questionnaire.definition, questionnaire.answers) : null,
    hasProjectContent,
    disabled: project.saving,
    onRunChecklist: runChecklist,
    onReviewQuestionnaire: includeQuestionnaire ? () => { void project.goToStep('questionnaire'); } : undefined,
    onReviewProject: () => { void project.goToStep('project'); },
  };
  const navigation = {
    onBack: project.goBack,
    onNext: project.goNext,
    onExit: project.onNavigateToProjects,
  };
  return { props, navigation } satisfies ProjectStageResult<Omit<ProjectReviewProps, 'texts'>, typeof navigation>;
}
