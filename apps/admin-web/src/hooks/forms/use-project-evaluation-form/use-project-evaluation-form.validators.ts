import { z } from 'zod';

export type ProjectEvaluationPhase = 'project' | 'report';

export const PROJECT_EVALUATION_DECISIONS = [
  'project_approved',
  'project_rejected',
  'project_changes_requested',
] as const;
export const REPORT_EVALUATION_DECISIONS = [
  'report_approved',
  'report_rejected',
  'report_changes_requested',
] as const;

const fields = z.object({
  decision: z.enum(['', ...PROJECT_EVALUATION_DECISIONS, ...REPORT_EVALUATION_DECISIONS]),
  certificationDecision: z.enum(['', 'granted', 'not_granted']),
  justification: z.string().trim(),
  documentsReviewed: z.boolean(),
});

export type ProjectEvaluationFormValues = z.infer<typeof fields>;

export function evaluationFormState(values: ProjectEvaluationFormValues) {
  const showCertification = values.decision === 'report_approved';
  const certificateDenied = showCertification && values.certificationDecision === 'not_granted';
  return {
    showCertification,
    certificateDenied,
    justificationRequired:
      certificateDenied ||
      values.decision.endsWith('rejected') ||
      values.decision.endsWith('changes_requested'),
  };
}

export const projectEvaluationSchema = (phase: ProjectEvaluationPhase) =>
  fields.superRefine((values, context) => {
    const choices = phase === 'report' ? REPORT_EVALUATION_DECISIONS : PROJECT_EVALUATION_DECISIONS;
    if (!choices.some((value) => value === values.decision)) {
      context.addIssue({ code: 'custom', path: ['decision'], message: 'Selecione uma decisão.' });
    }
    const { showCertification, certificateDenied, justificationRequired } =
      evaluationFormState(values);
    if (showCertification && !values.certificationDecision) {
      context.addIssue({
        code: 'custom',
        path: ['certificationDecision'],
        message: 'Selecione a decisão sobre a certificação.',
      });
    }
    if (justificationRequired && !values.justification) {
      context.addIssue({
        code: 'custom',
        path: ['justification'],
        message: certificateDenied
          ? 'Justifique por que o certificado não será concedido.'
          : 'Justifique a rejeição ou a solicitação de alterações.',
      });
    }
    if (!values.documentsReviewed) {
      context.addIssue({
        code: 'custom',
        path: ['documentsReviewed'],
        message: 'Confirme a leitura e avaliação de todos os arquivos.',
      });
    }
  });
