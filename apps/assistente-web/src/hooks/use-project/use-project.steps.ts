import type { ProjectContext, ProjectNavigation, ProjectNavigationOptions, ProjectStep } from './use-project.types';

export function createProjectNavigation<TItem>(
  project: Pick<ProjectContext, 'readOnly' | 'saving' | 'onSaveDraft' | 'onError' | 'onNavigateToProjects' | 'onActivateStep' | 'steps' | 'activeStep'>,
  { step, items, activeIndex, getDraft, onSelect, onBeforeSelect, previousStep, nextStep }: ProjectNavigationOptions<TItem>,
  pending: { current: boolean },
): ProjectNavigation<TItem> {
  const current = items[activeIndex];
  const previous = items[activeIndex - 1];
  const next = items[activeIndex + 1];

  const savePosition = async (index: number, destination: ProjectStep = step) => {
    if (project.readOnly || !getDraft) return;
    const item = items[index];
    await project.onSaveDraft(destination, getDraft(item));
  };

  const run = async (action: () => Promise<void>) => {
    if (project.saving || pending.current) return;
    pending.current = true;
    try {
      await action();
    } catch (error) {
      project.onError(error, 'Não foi possível salvar o projeto.');
    } finally {
      pending.current = false;
    }
  };

  const selectStep = async (index: number) => {
    const destination = items[index];
    if (!destination || index === activeIndex) return;
    await run(async () => {
      await savePosition(index);
      onBeforeSelect?.(current, destination);
      onSelect(index);
    });
  };

  const onBack = () => {
    if (previous) {
      void selectStep(activeIndex - 1);
      return;
    }
    void run(async () => {
      await savePosition(activeIndex, previousStep);
      project.onActivateStep(previousStep);
    });
  };

  const onNext = () => {
    if (next) {
      void selectStep(activeIndex + 1);
      return;
    }
    void run(async () => {
      await savePosition(activeIndex, nextStep);
      project.onActivateStep(nextStep);
    });
  };

  const onExit = () => run(async () => {
    await savePosition(activeIndex);
    project.onNavigateToProjects();
  });

  return { items, activeIndex, current, previous, next, onSelectStep: selectStep, onBack, onNext, onExit };
}
