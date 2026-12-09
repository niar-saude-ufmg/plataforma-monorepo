import type { ReactNode } from 'react';
import '../QuestionnaireForm.scss';

export type QuestionnaireFormActionsProps = { children: ReactNode };

/** Mantém o alinhamento das ações; a composição define botões, rótulos e eventos. */
export function QuestionnaireFormActions({ children }: QuestionnaireFormActionsProps) {
  return <div className="questionnaire-form__actions">{children}</div>;
}
