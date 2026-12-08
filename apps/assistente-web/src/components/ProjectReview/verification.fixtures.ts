import type { WizardSession } from '../../types/assistant.types';
import type { VerificationResult } from '../VerificationResults';

export type QualityChecklistItem = NonNullable<WizardSession['quality_checklist']['items']>[number];

/**
 * Lista de verificação de exemplo no mesmo formato de `quality_checklist`
 * devolvido por `runProjectQualityCheck`, usada só enquanto a integração não existe.
 */
export const PREVIEW_CHECKLIST: QualityChecklistItem[] = [
  { id: 'context', item: 'Contextualização apresenta o problema de pesquisa', passed: true, note: '', step: 'project' },
  { id: 'objectives', item: 'Objetivos estão descritos de forma verificável', passed: true, note: '', step: 'project' },
  { id: 'methods', item: 'Métodos descrevem a origem e o tratamento dos dados', passed: false, note: 'Detalhe de onde vêm os dados e como serão tratados.', step: 'project' },
  { id: 'ethics', item: 'Aspectos éticos e de privacidade estão descritos', passed: false, note: 'Inclua como os dados pessoais serão protegidos.', step: 'project' },
];

/** `passed` é o único sinal do backend: sem ele o critério vira pendência. */
export const toVerificationResults = (items: QualityChecklistItem[]): VerificationResult[] =>
  items.map((entry, index) => ({
    id: entry.id ?? `item-${index}`,
    title: entry.item,
    description: entry.note || undefined,
    status: entry.passed ? 'passed' : 'failed',
  }));
