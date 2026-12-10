import { useEffect, useRef, useState } from 'react';
import type { WizardSession } from '../../types/assistant.types';
import type { ProjectNavigationOptions, ProjectStep } from './use-project.types';
import { createProjectNavigation } from './use-project.steps';

const errorMessage = (cause: unknown, fallback: string) => cause instanceof Error ? cause.message : fallback;

export type UseProjectArgs = {
  steps: readonly { key: ProjectStep; label: string }[];
  id?: string;
  session: WizardSession | null;
  loading: boolean;
  apiError?: string;
  canRetry: boolean;
  onRetry: () => void;
  onNavigateToProjects: () => void;
};

export function useProject({
  id,
  session: sourceSession,
  steps,
  loading,
  apiError,
  canRetry,
  onRetry,
  onNavigateToProjects,
}: UseProjectArgs) {
  const navigationPending = useRef(false);
  const [session, setSession] = useState<WizardSession | null>(sourceSession);
  const [title, setTitle] = useState(sourceSession?.title ?? '');
  const [activeStepKey, setActiveStepKey] = useState<ProjectStep>('start');
  const [error, setError] = useState('');
  const saving = false;
  const readOnly = false;

  useEffect(() => {
    setSession(sourceSession);
    setTitle(sourceSession?.title ?? '');
    setActiveStepKey(sourceSession && steps.some(({ key }) => key === sourceSession.section_data._assistant_step)
      ? sourceSession.section_data._assistant_step as ProjectStep
      : 'start');
    setError('');
  }, [sourceSession]);

  const activeStep = Math.max(0, steps.findIndex(({ key }) => key === activeStepKey));
  const currentStep = steps[activeStep];
  const updateLocalDraft = async (next: ProjectStep, data: Partial<WizardSession['section_data']> = {}) => {
    setSession((current) => current ? {
      ...current,
      title,
      section_data: {
        ...current.section_data,
        _assistant_step: next,
        ...data,
      },
    } : null);
  };

  const runAction = async (action: () => Promise<void>, fallback: string) => {
    setError('');
    try {
      await action();
    } catch (cause) {
      setError(errorMessage(cause, fallback));
    }
  };

  const goToStep = (next: ProjectStep) => runAction(async () => {
    if (loading) return;
    if (!session) {
      setActiveStepKey(next);
      return;
    }
    await updateLocalDraft(next);
    setActiveStepKey(next);
  }, 'Não foi possível salvar.');

  const saveAndExit = session && !readOnly
    ? () => { void runAction(async () => { await updateLocalDraft(currentStep.key); onNavigateToProjects(); }, 'Não foi possível salvar.'); }
    : undefined;
  const goBack = () => activeStep === 0
    ? onNavigateToProjects()
    : void goToStep(steps[activeStep - 1].key);
  const goNext = () => { void goToStep(steps[Math.min(activeStep + 1, steps.length - 1)].key); };
  const goToPreviousStep = () => {
    const previousStep = steps[Math.max(0, activeStep - 1)];
    if (previousStep) void goToStep(previousStep.key);
  };

  const createNavigation = <TItem,>(options: ProjectNavigationOptions<TItem>) => createProjectNavigation({
    readOnly,
    saving,
    onSaveDraft: updateLocalDraft,
    onError: (cause, fallback) => setError(errorMessage(cause, fallback)),
    onNavigateToProjects,
  }, options, navigationPending);

  return {
    createNavigation,
    id,
    session,
    title,
    setTitle,
    loading,
    saving,
    readOnly,
    retry: onRetry,
    error: error || apiError,
    canRetry,
    steps,
    activeStep,
    currentStep,
    onSaveDraft: updateLocalDraft,
    onActivateStep: setActiveStepKey,
    onNavigateToProjects,
    onError: (cause: unknown, fallback: string) => setError(errorMessage(cause, fallback)),
    goToStep,
    goToPreviousStep,
    goBack,
    goNext,
    saveAndExit,
  };
}
