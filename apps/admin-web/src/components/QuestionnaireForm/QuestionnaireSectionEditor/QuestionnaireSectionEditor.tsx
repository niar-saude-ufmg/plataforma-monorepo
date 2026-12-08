import type { ReactNode } from 'react';
import { Stepper } from '@niar/ui';
import { QuestionnaireItemCard } from '../QuestionnaireItemCard/QuestionnaireItemCard';

export type QuestionnaireSectionEditorProps = {
  title: string;
  activeStep: number;
  children: ReactNode;
};

export function QuestionnaireSectionEditor({ title, activeStep, children }: QuestionnaireSectionEditorProps) {
  return <QuestionnaireItemCard aria-label={title}>
    <div><h3 className="questionnaire-form__subtitle">{title}</h3>
      <p className="questionnaire-form__description">Preencha as etapas para adicionar uma seção ao artefato.</p></div>
    <div className="questionnaire-form__stepper"><Stepper activeStep={activeStep} aria-label="Etapas do cadastro da seção" steps={[
      { label: 'Dados da seção', description: 'Identifique a seção' },
      { label: 'Questões', description: 'Individual ou grupo' },
      { label: 'Configuração', description: 'Alternativas e campos' },
      { label: 'Revisão', description: 'Confira e confirme' },
    ]} /></div>
    {children}
  </QuestionnaireItemCard>;
}
