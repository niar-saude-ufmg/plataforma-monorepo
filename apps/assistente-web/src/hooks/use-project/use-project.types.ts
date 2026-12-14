import type { WizardSession } from '../../types/assistant.types';

export type ProjectStep = 'start' | 'questionnaire' | 'project' | 'review' | 'data_engineering';

export type ProjectNavigationOptions<TItem> = {
  step: ProjectStep;
  items: readonly TItem[];
  activeIndex: number;
  getDraft?: (item: TItem | undefined) => Partial<WizardSession['section_data']>;
  onSelect: (index: number) => void;
  onBeforeSelect?: (current: TItem | undefined, next: TItem) => void;
  previousStep: ProjectStep;
  nextStep: ProjectStep;
};

export type ProjectNavigation<TItem> = {
  items: readonly TItem[];
  activeIndex: number;
  current: TItem | undefined;
  previous: TItem | undefined;
  next: TItem | undefined;
  onSelectStep: (index: number) => Promise<void>;
  onBack: () => void;
  onNext: () => void;
  onExit: () => Promise<void>;
};

export type ProjectContext = {
  createNavigation: <TItem>(options: ProjectNavigationOptions<TItem>) => ProjectNavigation<TItem>;
  id?: string;
  session: WizardSession | null;
  title: string;
  setTitle: (title: string) => void;
  loading: boolean;
  saving: boolean;
  readOnly: boolean;
  steps: readonly { key: ProjectStep; label: string }[];
  activeStep: number;
  currentStep: { key: ProjectStep; label: string };
  goToStep: (step: ProjectStep) => Promise<void>;
  furthestStep: number;
  goBack: () => void;
  goNext: () => void;
  goToPreviousStep: () => void;
  onSaveDraft: (step: ProjectStep, data?: Partial<WizardSession['section_data']>) => Promise<void>;
  onActivateStep: (step: ProjectStep) => void;
  onNavigateToProjects: () => void;
  onError: (error: unknown, fallback: string) => void;
};

export type ProjectStageResult<TProps, TNavigation> = {
  props: TProps;
  navigation: TNavigation;
};
