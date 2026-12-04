import type { ReactNode } from 'react';
import { QuestionnaireItemCard } from '../QuestionnaireItemCard/QuestionnaireItemCard';

export type QuestionnaireGroupEditorProps = {
  children: ReactNode;
  'aria-label'?: string;
};

/** Cabeçalho, questões/tabelas, informação e ações são compostos por children. */
export function QuestionnaireGroupEditor({ children, 'aria-label': ariaLabel = 'Grupo de questões' }: QuestionnaireGroupEditorProps) {
  return <QuestionnaireItemCard aria-label={ariaLabel}>{children}</QuestionnaireItemCard>;
}
