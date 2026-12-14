export const DOC_SECTIONS = [
  { key: 'background', label: 'Contexto' },
  { key: 'research_questions', label: 'Perguntas de Pesquisa / Hipóteses' },
  { key: 'objectives', label: 'Objetivos' },
  { key: 'data_sources', label: 'Fontes de Dados' },
  { key: 'study_population', label: 'População do Estudo' },
  { key: 'variables_endpoints', label: 'Variáveis e Desfechos' },
  { key: 'methods_analysis', label: 'Métodos, Plano e Fluxo de Análise' },
  { key: 'responsible_ai', label: 'IA Responsável: Viés, Justiça e Explicabilidade' },
  { key: 'expected_artifacts', label: 'Artefatos e Entregáveis Esperados' },
  { key: 'risks_limitations', label: 'Riscos e Limitações' },
  { key: 'references', label: 'Referências' },
];

export const DOC_SECTION_DESCRIPTIONS: Record<string, string> = {
  background: 'Contextualiza o problema em saúde, a lacuna de evidência e a motivação do estudo no âmbito do SUS.',
  research_questions: 'Formula as questões centrais e hipóteses que o projeto pretende responder ou testar.',
  objectives: 'Especifica o que o estudo busca alcançar de forma clara e verificável.',
  data_sources: 'Lista bases de dados, tabelas, vínculos entre fontes e condições de acesso.',
  study_population: 'Define a população-alvo, janelas temporais e regras de inclusão e exclusão.',
  variables_endpoints: 'Detalha variáveis preditoras, desfechos, codificação e tratamento de ausentes.',
  methods_analysis: 'Descreve desenho analítico, modelos, validação e fluxo de execução da análise.',
  responsible_ai: 'Documenta riscos de viés, equidade, transparência e explicabilidade quando há uso de IA.',
  expected_artifacts: 'Enumera entregáveis esperados: tabelas, gráficos, modelos, scripts e relatórios.',
  risks_limitations: 'Registra limitações de dados, generalização, viés residual e aspectos éticos.',
  references: 'Reúne referências bibliográficas, normas e documentação de apoio.',
};

export const DATASET_SYNTHETIC_ALERT =
  'Os conjuntos disponíveis usam dados sintéticos de demonstração. Apenas o esquema (tabelas e colunas) está disponível; as amostras exibidas são fictícias e servem só como referência.';
