import { useId, useState } from 'react';
import type { QuestionnaireDefinition, QuestionnaireDraftAnswersInput } from '@niar/contracts';
import { formatQuestionnaireVersion } from '@niar/contracts';
import { Alert, Stepper } from '@niar/ui';
import { QuestionnaireInformation, QuestionnaireSection } from '@niar/shared';
import './QuestionnairePreviewFields.scss';

export type QuestionnairePreviewFieldsProps = { definition: QuestionnaireDefinition };

const EMPTY_ANSWERS: QuestionnaireDraftAnswersInput = { questionnaire_id: 0, sections: {} };

export function QuestionnairePreviewFields({ definition }: QuestionnairePreviewFieldsProps) {
  const panelId = useId();
  // Apenas seleção visual da seção; não controla respostas nem submissão.
  const [selectedId, setSelectedId] = useState('');
  const section = definition.sections.find(({ id }) => id === selectedId) ?? definition.sections[0];
  const activeStep = section ? definition.sections.indexOf(section) : 0;
  // A prévia mostra a definição uma vez; a repetição depende do preenchimento real.
  const displaySection = section ? { ...section, reference: undefined } : undefined;
  return <div className="questionnaire-preview-fields">
    <header className="questionnaire-preview-fields__header">
      <h2>{definition.title}</h2>
      <p>Modelo {formatQuestionnaireVersion(definition.version)}</p>
    </header>
    <Alert severity="info">Esta é uma prévia do questionário. As respostas não são salvas.</Alert>
    <QuestionnaireInformation information={definition.information} />
    {section && displaySection && <div className="questionnaire-preview-fields__layout">
      <nav aria-label="Seções do formulário" className="questionnaire-preview-fields__navigation">
        <p>Seções do formulário</p>
        <Stepper orientation="vertical" variant="clickable" aria-label="Seções do formulário" activeStep={activeStep}
          onStepChange={(index) => setSelectedId(definition.sections[index].id)}
          steps={definition.sections.map((entry) => ({
            label: [entry.index, entry.title].filter(Boolean).join(' · '),
            description: entry.description,
            controls: panelId,
          }))} />
      </nav>
      <div id={panelId} role="tabpanel" aria-label={section.title} className="questionnaire-preview-fields__content">
        <QuestionnaireSection key={section.id} definition={definition} section={displaySection} answers={EMPTY_ANSWERS} />
      </div>
    </div>}
  </div>;
}
