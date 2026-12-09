import { Card } from '@niar/ui';
import type { ReactNode } from 'react';
import '../QuestionnaireForm.scss';

export type QuestionnaireItemCardProps = { children: ReactNode; 'aria-label': string };

/** O conteúdo pode ser uma questão, tabela ou grupo composto por outros cards. */
export function QuestionnaireItemCard({ children, 'aria-label': ariaLabel }: QuestionnaireItemCardProps) {
  return <Card component="section" variant="outlined" className="questionnaire-item-card" aria-label={ariaLabel}>{children}</Card>;
}
