import type { ProjectQuestionnaireResponse, QuestionnaireDraftAnswersInput, QuestionnaireItem, QuestionnaireSection as SectionDefinition } from '@niar/contracts';

export type QuestionnaireNavigationViewItem = {
  section: SectionDefinition;
  item?: QuestionnaireItem;
  label: string;
  description?: string;
  completed: boolean;
  sourceName?: string;
};

export type ProjectQuestionnaireTexts = {
  version: (version: number) => string;
  navigationTitle: string;
  selectedTasks: string;
  empty: string;
  noTasks: (source: string) => string;
  taskDescription: (count: number, source: string) => string;
  taskHint: (source: string) => string;
};

export type ProjectQuestionnaireProps = {
  texts: ProjectQuestionnaireTexts;
  questionnaire: ProjectQuestionnaireResponse;
  answers: QuestionnaireDraftAnswersInput;
  navigationItems: QuestionnaireNavigationViewItem[];
  activeIndex: number;
  currentLabel: string;
  nextLabel: string;
  nextDescription: string;
  readOnly?: boolean;
  saving: boolean;
  onChange: (answers: QuestionnaireDraftAnswersInput) => void;
  onStepChange: (index: number) => void;
  onBack: () => void;
  onNext: () => void;
  onExit: () => void;
};

export type QuestionnaireReferenceOverviewProps = {
  definition: ProjectQuestionnaireResponse['definition_json'];
  section: SectionDefinition;
  answers: QuestionnaireDraftAnswersInput;
  sourceName: string;
  texts: ProjectQuestionnaireTexts;
};
