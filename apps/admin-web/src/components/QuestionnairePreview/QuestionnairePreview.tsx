import type { QuestionnaireDefinition } from '@niar/contracts';
import { QuestionnairePreviewFields } from './QuestionnairePreviewFields/QuestionnairePreviewFields';
import { QuestionnairePreviewReadonly } from './QuestionnairePreviewReadonly/QuestionnairePreviewReadonly';

export type QuestionnairePreviewProps = {
  definition: QuestionnaireDefinition;
  useInProject?: boolean;
};

/** O indicador escolhe a apresentação; ativação/publicação não bloqueiam a consulta. */
export function QuestionnairePreview({ definition, useInProject = definition.use_in_project ?? false }: QuestionnairePreviewProps) {
  return useInProject
    ? <QuestionnairePreviewFields key={`${definition.key}:${definition.version}`} definition={definition} />
    : <QuestionnairePreviewReadonly definition={definition} />;
}
