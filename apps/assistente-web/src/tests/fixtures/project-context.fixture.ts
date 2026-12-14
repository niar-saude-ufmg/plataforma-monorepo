import { createProjectNavigation } from '../../hooks/use-project/use-project.steps';
import type { ProjectContext } from '../../hooks/use-project/use-project.types';

export function createProjectContext(overrides: Partial<ProjectContext> = {}): ProjectContext {
  const steps = [
    { key: 'start', label: 'Início' },
    { key: 'questionnaire', label: 'Formulário FIAR' },
    { key: 'project', label: 'Projeto de pesquisa' },
    { key: 'review', label: 'Revisão' },
    { key: 'data_engineering', label: 'Engenharia de dados' },
  ] as const;
  const navigationPending = { current: false };
  const currentStep = steps[overrides.activeStep ?? 0];

  const context: ProjectContext = {
    createNavigation: (options) => createProjectNavigation(context, options, navigationPending),
    session: null,
    title: '',
    setTitle: () => undefined,
    loading: false,
    saving: false,
    readOnly: false,
    steps,
    activeStep: 0,
    furthestStep: 0,
    currentStep,
    goToStep: async () => undefined,
    goBack: () => undefined,
    goNext: () => undefined,
    goToPreviousStep: () => undefined,
    onSaveDraft: async () => undefined,
    onActivateStep: () => undefined,
    onNavigateToProjects: () => undefined,
    onError: () => undefined,
    ...overrides,
  };
  return context;
}
