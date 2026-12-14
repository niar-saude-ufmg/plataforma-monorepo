import { useEffect, useRef, useState } from 'react';
import type { WizardSession } from '../../types/assistant.types';
import type { ProjectNavigationOptions, ProjectStep } from './use-project.types';
import { createProjectNavigation } from './use-project.steps';

const REVISION_EVALUATION_ID_KEY = '_revision_evaluation_id';

export type UseProjectArgs = {
  steps: readonly { key: ProjectStep; label: string }[];
  id?: string;
  session: WizardSession | null;
  loading: boolean;
  saving: boolean;
  apiError?: string;
  canRetry: boolean;
  onRetry: () => void;
  onNavigateToProjects: () => void;
  onSaveDraft: (title: string, step: ProjectStep, data: Partial<WizardSession['section_data']>) => Promise<WizardSession>;
};

export function useProject({
  id, session, steps, loading, saving, apiError, canRetry,
  onRetry, onNavigateToProjects, onSaveDraft: persistDraft,
}: UseProjectArgs) {
  const navigationPending = useRef(false);
  const draftProviders = useRef(new Map<ProjectStep, () => Partial<WizardSession['section_data']>>());
  const [title, setTitle] = useState(id ? session?.title ?? '' : '');
  const [activeStepKey, setActiveStepKey] = useState<ProjectStep>('start');
  const [furthestStep, setFurthestStep] = useState(0);
  const [error, setError] = useState('');
  const readOnly = false;
  const initializedSession = useRef<number | null>(null);

  useEffect(() => {
    if (loading || initializedSession.current === session?.id || !session) return;
    // Uma sessão criada a partir desta tela já possui edição local; preservá-la.
    if (id) {
      setTitle(session.title);
      const revisionEvaluationId = session.submission?.revision_request?.evaluation_id;
      const hasStartedThisRevision = revisionEvaluationId != null
        && session.section_data[REVISION_EVALUATION_ID_KEY] === revisionEvaluationId;
      const savedStep = revisionEvaluationId != null && !hasStartedThisRevision
        ? steps[0]
        : steps.find(({ key }) => key === session.section_data._assistant_step);
      const savedStepIndex = savedStep ? steps.indexOf(savedStep) : 0;
      setActiveStepKey(savedStep?.key ?? 'start');
      setFurthestStep(savedStepIndex);
    }
    initializedSession.current = session.id;
  }, [session?.id, id, loading, steps]);

  const activeStep = Math.max(0, steps.findIndex(({ key }) => key === activeStepKey));
  const currentStep = steps[activeStep];
  const activateStep = (step: ProjectStep) => {
    const stepIndex = steps.findIndex(({ key }) => key === step);
    if (stepIndex < 0) return;
    setActiveStepKey(step);
    setFurthestStep((furthest) => Math.max(furthest, stepIndex));
  };
  const saveDraft = async (next: ProjectStep, data: Partial<WizardSession['section_data']> = {}) => {
    if (readOnly) return;
    const draft = Object.assign({}, ...Array.from(draftProviders.current.values(), (getDraft) => getDraft()), data);
    const revisionEvaluationId = session?.submission?.revision_request?.evaluation_id;
    if (revisionEvaluationId != null) draft[REVISION_EVALUATION_ID_KEY] = revisionEvaluationId;
    await persistDraft(title, next, draft);
    setError('');
  };

  const runAction = async (action: () => Promise<void>) => {
    if (loading || saving || navigationPending.current) return;
    navigationPending.current = true;
    try {
      await action();
    } catch {
      // A operação rejeitada já deixa o erro no Redux para a página exibir.
    } finally {
      navigationPending.current = false;
    }
  };

  const goToStep = (next: ProjectStep) => runAction(async () => {
    await saveDraft(next);
    activateStep(next);
  });
  const saveAndExit = () => { void runAction(async () => {
    await saveDraft(currentStep.key);
    onNavigateToProjects();
  }); };
  const goBack = () => activeStep === 0
    ? onNavigateToProjects()
    : void goToStep(steps[activeStep - 1].key);
  const goNext = () => { void goToStep(steps[Math.min(activeStep + 1, steps.length - 1)].key); };
  const goToPreviousStep = () => {
    const previous = steps[Math.max(0, activeStep - 1)];
    if (previous) void goToStep(previous.key);
  };
  const createNavigation = <TItem,>(options: ProjectNavigationOptions<TItem>) => {
    const getDraft = options.getDraft;
    if (getDraft) draftProviders.current.set(options.step, () => getDraft(options.items[options.activeIndex]));
    return createProjectNavigation({
      readOnly, saving,
      steps,
      activeStep,
      onActivateStep: activateStep,
      onSaveDraft: saveDraft,
      onError: () => undefined,
      onNavigateToProjects,
    }, options, navigationPending);
  };

  return {
    createNavigation, id, session, title, setTitle, loading, saving, readOnly, furthestStep,
    retry: onRetry, error: apiError || error, canRetry, steps, activeStep, currentStep,
    onSaveDraft: saveDraft,
    onActivateStep: activateStep,
    onNavigateToProjects,
    onError: (cause: unknown, fallback: string) => setError(cause instanceof Error ? cause.message : fallback),
    goToStep, goToPreviousStep, goBack, goNext, saveAndExit,
  };
}
