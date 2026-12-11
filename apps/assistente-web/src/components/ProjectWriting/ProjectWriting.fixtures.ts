import type { WritingPreview } from './ProjectWriting.types';
import type { ChatMessage } from '@niar/ui';

const FIXTURE_RESPONSE_DELAY = 400;
const FIXTURE_GENERATION_DELAY = 600;

export async function getSectionChatFixture(sectionKey: string): Promise<ChatMessage> {
  await new Promise((resolve) => setTimeout(resolve, FIXTURE_RESPONSE_DELAY));
  return {
    id: `intake-${sectionKey}-${Date.now()}`,
    role: 'assistant',
    content: 'Posso ajudar a estruturar esta seção. Considere explicitar o contexto, o objetivo e os critérios relevantes para a pesquisa.',
    channel: 'intake',
    section_key: sectionKey,
    created_at: new Date().toISOString(),
  };
}

export async function getGeneralChatFixture(): Promise<ChatMessage> {
  await new Promise((resolve) => setTimeout(resolve, FIXTURE_RESPONSE_DELAY));
  return {
    id: `advisory-${Date.now()}`,
    role: 'assistant',
    content: 'Posso ajudar a organizar a proposta de pesquisa. Diga qual aspecto você gostaria de aprofundar.',
    channel: 'advisory',
    section_key: null,
    created_at: new Date().toISOString(),
  };
}

export async function getSectionDraftFixture(sectionKey: string): Promise<string> {
  await new Promise((resolve) => setTimeout(resolve, FIXTURE_GENERATION_DELAY));
  const sectionLabel = projectWritingFixture.sections.find(({ key }) => key === sectionKey)?.label ?? 'pesquisa';
  return `Texto de exemplo para a seção “${sectionLabel}”.`;
}

export const projectWritingFixture: WritingPreview = {
  sections: [
    {
      key: 'background',
      label: 'Contexto',
      guidance: ['Contexto clínico/científico e por que este estudo é relevante.'],
      required: true,
    },
    {
      key: 'research_questions',
      label: 'Perguntas de Pesquisa / Hipóteses',
      guidance: ['Perguntas ou hipóteses específicas e testáveis.'],
      required: true,
    },
    {
      key: 'objectives',
      label: 'Objetivos',
      guidance: ['Objetivos primários e secundários alinhados às perguntas.'],
      required: true,
    },
    {
      key: 'data_sources',
      label: 'Fontes de Dados',
      guidance: [
        'Conjuntos de dados, tabelas, vínculos, periodicidade de atualização, acesso e governança.',
      ],
      required: true,
    },
    {
      key: 'study_population',
      label: 'População do Estudo',
      guidance: [
        'Critérios de inclusão/exclusão, definição da coorte e datas de índice.',
      ],
      required: true,
    },
    {
      key: 'variables_endpoints',
      label: 'Variáveis e Desfechos',
      guidance: [
        'Preditoras, desfechos, covariáveis, campos derivados e definições de endpoints. ' +
          'Seja explícito sobre tipos, codificação e expectativas para dados ausentes.',
      ],
      required: true,
    },
    {
      key: 'methods_analysis',
      label: 'Métodos, Plano e Fluxo de Análise',
      guidance: [
        'Métodos estatísticos/ML, famílias de modelos, estratégia de validação, análises de sensibilidade, ' +
          'reprodutibilidade e como a análise será executada na prática (entradas, etapas, parâmetros e saídas).',
      ],
      required: true,
    },
    {
      key: 'responsible_ai',
      label: 'IA Responsável: Viés, Justiça e Explicabilidade',
      guidance: [
        'Riscos de viés nos dados e no modelo, estratégias de equidade e justiça (subgrupos, métricas justas), ' +
          'exigências de explicabilidade e interpretabilidade, e planos de mitigação.',
      ],
      required: true,
    },
    {
      key: 'expected_artifacts',
      label: 'Artefatos e Entregáveis Esperados',
      guidance: [
        'Entregáveis concretos que a análise deve produzir: tabelas resumo, gráficos, ' +
          'modelos ajustados, saídas de pontuação, formatos de exportação (CSV, PDF) e relatórios. ' +
          'Nomeie cada artefato e qual decisão ele apoia.',
      ],
      required: true,
    },
    {
      key: 'risks_limitations',
      label: 'Riscos e Limitações',
      guidance: ['Riscos científicos, de qualidade de dados e operacionais.'],
      required: true,
    },
    {
      key: 'references',
      label: 'Referências',
      guidance: ['Trabalhos anteriores, protocolos e literatura relevante.'],
      required: true,
    },
  ],
  activeSectionKey: 'background',
  values: {},
};
