type StepConfig = { title?: string; ownsNavigation?: boolean; unframed?: boolean };

export const PROJECT_STEP_CONFIG: Record<'start' | 'questionnaire' | 'project' | 'review' | 'data_engineering', StepConfig> = {
  start: {},
  // Temporário até a integração #129 centralizar também a navegação do formulário.
  questionnaire: { title: 'Formulário FIAR', ownsNavigation: true },
  project: { title: 'Projeto de pesquisa', unframed: true },
  review: {},
  data_engineering: { title: 'Engenharia de dados', ownsNavigation: true, unframed: true },
};
