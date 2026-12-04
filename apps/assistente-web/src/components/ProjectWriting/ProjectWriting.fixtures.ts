import { WritingPreview, ProjectSectionPreview } from './ProjectWriting.types';

const FIXTURE_SECTIONS: ProjectSectionPreview[] = [
  {
    key: 'background',
    label: 'Contexto',
    guidance: [
      'Contexto clínico/científico e por que este estudo é relevante.',
      'Delimite o problema e a lacuna de evidência.',
    ],
    required: true,
  },
  {
    key: 'objectives',
    label: 'Objetivos',
    guidance: ['Objetivos primários e secundários alinhados às perguntas.'],
    required: true,
  },
  {
    key: 'methods_analysis',
    label: 'Métodos, Plano e Fluxo de Análise',
    guidance: ['Descreva o desenho analítico, os modelos e a validação.'],
    required: false,
  },
  {
    key: 'references',
    label: 'Referências',
    guidance: ['Bibliografia, normas e documentos de referência.'],
    required: false,
  },
];

export const projectWritingFixture: WritingPreview = {
  sections: FIXTURE_SECTIONS,
  activeSectionKey: FIXTURE_SECTIONS[0].key,
  values: {
    background: 'Texto simulando uma seção preenchida por importação.',
    objectives: 'Objetivo geral: avaliar o desfecho principal na coorte.',
  },
};
