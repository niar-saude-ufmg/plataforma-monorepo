import type { ReactNode } from 'react';
import { Form } from '@niar/ui';
import './QuestionnaireForm.scss';

export type QuestionnaireFormProps = {
  title: string;
  children: ReactNode;
};

/** Composição visual. Estado, validação e persistência pertencem à página/hook. */
export function QuestionnaireForm({ title, children }: QuestionnaireFormProps) {
  return <Form title={title} description="Defina o artefato e organize seções, blocos e questões." aria-level={2}>
    <div className="questionnaire-form">
      {children}
    </div>
  </Form>;
}
