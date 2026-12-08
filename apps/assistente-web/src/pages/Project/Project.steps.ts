type StepConfig = { title?: string; ownsNavigation?: boolean; unframed?: boolean };

export const PROJECT_STEP_CONFIG: Record<'start' | 'questionnaire' | 'project' | 'review' | 'data_engineering', StepConfig> = {
  // A etapa de início traz a própria navegação dentro do cartão, como no Figma.
  start: { ownsNavigation: true },
  // Temporário até a integração #129 centralizar também a navegação do formulário.
  questionnaire: { title: 'Formulário FIAR', ownsNavigation: true },
  project: { title: 'Projeto de pesquisa', unframed: true },
  // A revisão traz os próprios cartões, sem o cartão único das outras etapas.
  review: { unframed: true },
  data_engineering: {},
};
