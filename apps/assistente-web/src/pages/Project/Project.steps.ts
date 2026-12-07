type StepConfig = { title?: string; ownsNavigation?: boolean; unframed?: boolean };

export const PROJECT_STEP_CONFIG: Record<'start' | 'questionnaire' | 'project' | 'review' | 'data_engineering', StepConfig> = {
  start: {},
  questionnaire: { title: 'Formulário FIAR', ownsNavigation: true },
  project: { title: 'Projeto de pesquisa', ownsNavigation: true, unframed: true },
  review: {},
  data_engineering: {},
};
