import type { QuestionnaireDefinition } from '@niar/contracts';
import { QuestionnaireInformation } from '@niar/shared';
import { QuestionnaireReadonlySection } from './QuestionnaireReadonlySection';
import './QuestionnairePreviewReadonly.scss';

export type QuestionnairePreviewReadonlyProps = { definition: QuestionnaireDefinition };

/** Documento em branco: mostra perguntas e orientações, sem respostas/configurações técnicas. */
export function QuestionnairePreviewReadonly({ definition }: QuestionnairePreviewReadonlyProps) {
  return <div className="questionnaire-readonly-preview">
    <QuestionnaireInformation information={definition.information} />
    {definition.sections.map((section) => <QuestionnaireReadonlySection key={section.id} section={section} />)}
  </div>;
}
