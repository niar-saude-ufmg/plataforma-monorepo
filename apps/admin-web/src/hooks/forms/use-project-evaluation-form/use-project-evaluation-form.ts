import { useEffect, useMemo } from 'react';
import { useController } from 'react-hook-form';
import { useForm } from '../use-form/use-form';
import {
  evaluationFormState,
  projectEvaluationSchema,
  PROJECT_EVALUATION_DECISIONS,
  REPORT_EVALUATION_DECISIONS,
  type ProjectEvaluationFormValues,
  type ProjectEvaluationPhase,
} from './use-project-evaluation-form.validators';

export type { ProjectEvaluationFormValues } from './use-project-evaluation-form.validators';

const EMPTY_VALUES: ProjectEvaluationFormValues = {
  decision: '',
  certificationDecision: '',
  justification: '',
  documentsReviewed: false,
};

type UseProjectEvaluationFormOptions = {
  open: boolean;
  evaluationId: number;
  phase: ProjectEvaluationPhase;
};

export function useProjectEvaluationForm({
  open,
  evaluationId,
  phase,
}: UseProjectEvaluationFormOptions) {
  const schema = useMemo(() => projectEvaluationSchema(phase), [phase]);
  const form = useForm({ schema, defaultValues: EMPTY_VALUES });
  const { control, reset, setValue, clearErrors } = form;
  const fields = {
    decision: useController({ control, name: 'decision' }),
    certificationDecision: useController({ control, name: 'certificationDecision' }),
    justification: useController({ control, name: 'justification' }),
    documentsReviewed: useController({ control, name: 'documentsReviewed' }),
  };
  const choices = phase === 'report' ? REPORT_EVALUATION_DECISIONS : PROJECT_EVALUATION_DECISIONS;
  const state = evaluationFormState({
    decision: fields.decision.field.value,
    certificationDecision: fields.certificationDecision.field.value,
    justification: fields.justification.field.value,
    documentsReviewed: fields.documentsReviewed.field.value,
  });

  useEffect(() => {
    reset(EMPTY_VALUES);
  }, [open, evaluationId, phase, reset]);

  const selectDecision = (value: string) => {
    setValue('decision', choices.find((choice) => choice === value) ?? '', { shouldDirty: true });
    setValue('certificationDecision', '');
    setValue('justification', '');
    clearErrors();
  };
  const selectCertification = (value: string) => {
    setValue('certificationDecision', value === 'granted' || value === 'not_granted' ? value : '', {
      shouldDirty: true,
    });
    setValue('justification', '');
    clearErrors();
  };

  return { ...form, fields, choices, ...state, selectDecision, selectCertification };
}
