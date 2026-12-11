import { useId } from 'react';
import { EVALUATION_STATUS_LABELS, PROJECT_STATUS_LABELS } from '@niar/contracts';
import { Alert, Button, Checkbox, ListText, RadioGroup, StatusChip, Textarea } from '@niar/ui';
import { FixedDialog } from '@niar/shared';
import type { AssignedProjectEvaluation, EvaluateProjectInput } from '../../types/project.types';
import { useProjectEvaluationForm } from '../../hooks/forms/use-project-evaluation-form/use-project-evaluation-form';
import { formatDate } from '../../utils/formatters/date';
import './ProjectEvaluationDialog.scss';

export type ProjectEvaluationDialogProps = {
  open: boolean;
  evaluation: AssignedProjectEvaluation | null;
  loading?: boolean;
  saving?: boolean;
  error?: string | null;
  onClose: () => void;
  onRetry: () => void;
  onSubmit: (input: EvaluateProjectInput) => void;
};

function EvaluationForm({
  evaluation,
  open,
  saving = false,
  onSubmit,
  formId,
}: Pick<ProjectEvaluationDialogProps, 'open' | 'saving' | 'onSubmit'> & {
  evaluation: AssignedProjectEvaluation;
  formId: string;
}) {
  const report = evaluation.projectVersion.status === 'report_under_review';
  const errorId = useId();
  const form = useProjectEvaluationForm({
    open,
    evaluationId: evaluation.id,
    phase: report ? 'report' : 'project',
  });
  const { fields, fieldError } = form;
  const decisionError = fieldError('decision');
  const certificationError = fieldError('certificationDecision');
  const confirmationError = fieldError('documentsReviewed');
  const submit = form.handleSubmit((values) => {
    if (saving || !values.decision) return;
    const certificateDenied =
      values.decision === 'report_approved' && values.certificationDecision === 'not_granted';
    onSubmit({
      projectVersionId: evaluation.projectVersion.id,
      evaluationId: evaluation.id,
      status: values.decision,
      ...(certificateDenied
        ? { certificationReason: values.justification }
        : values.justification
          ? { justification: values.justification }
          : {}),
      ...(values.decision === 'report_approved' && values.certificationDecision
        ? { certificationDecision: values.certificationDecision }
        : {}),
    });
  });
  return (
    <form id={formId} onSubmit={submit} noValidate>
      <fieldset className="project-evaluation-dialog__form" disabled={saving}>
        <RadioGroup
          label={report ? 'Decisão sobre o relatório' : 'Decisão da avaliação'}
          row
          name={fields.decision.field.name}
          value={fields.decision.field.value}
          onBlur={fields.decision.field.onBlur}
          options={form.choices.map((value) => ({ value, label: EVALUATION_STATUS_LABELS[value] }))}
          aria-describedby={decisionError ? `${errorId}-decision` : undefined}
          onChange={(event) => form.selectDecision(event.target.value)}
        />
        {decisionError && (
          <span
            id={`${errorId}-decision`}
            role="alert"
            className="project-evaluation-dialog__error"
          >
            {decisionError}
          </span>
        )}
        {form.showCertification && (
          <div>
            <RadioGroup
              label="Decisão sobre a certificação"
              row
              name={fields.certificationDecision.field.name}
              value={fields.certificationDecision.field.value}
              onBlur={fields.certificationDecision.field.onBlur}
              aria-describedby={certificationError ? `${errorId}-certification` : undefined}
              options={[
                { value: 'granted', label: 'Conceder certificado' },
                { value: 'not_granted', label: 'Não conceder certificado' },
              ]}
              onChange={(event) => form.selectCertification(event.target.value)}
            />
            {certificationError && (
              <span
                id={`${errorId}-certification`}
                role="alert"
                className="project-evaluation-dialog__error"
              >
                {certificationError}
              </span>
            )}
          </div>
        )}
        <Textarea
          label="Justificativa"
          name={fields.justification.field.name}
          value={fields.justification.field.value}
          onChange={fields.justification.field.onChange}
          onBlur={fields.justification.field.onBlur}
          inputRef={fields.justification.field.ref}
          required={form.justificationRequired}
          error={Boolean(fieldError('justification'))}
          rows={4}
          helperText={
            fieldError('justification') ??
            (form.certificateDenied
              ? 'Informe o motivo da não concessão do certificado FIAR.'
              : 'Obrigatória para rejeitar ou solicitar alterações.')
          }
        />
        <div>
          <Checkbox
            label="Li e avaliei todos os arquivos do projeto"
            name={fields.documentsReviewed.field.name}
            checked={fields.documentsReviewed.field.value}
            onBlur={fields.documentsReviewed.field.onBlur}
            onChange={(event) => fields.documentsReviewed.field.onChange(event.target.checked)}
            slotProps={{
              input: { 'aria-describedby': confirmationError ? `${errorId}-confirmed` : undefined },
            }}
          />
          {confirmationError && (
            <span
              id={`${errorId}-confirmed`}
              role="alert"
              className="project-evaluation-dialog__error"
            >
              {confirmationError}
            </span>
          )}
        </div>
      </fieldset>
    </form>
  );
}

export function ProjectEvaluationDialog({
  open,
  evaluation,
  loading = false,
  saving = false,
  error,
  onClose,
  onRetry,
  onSubmit,
}: ProjectEvaluationDialogProps) {
  const formId = useId();
  const report = evaluation?.projectVersion.status === 'report_under_review';
  const title = report ? 'Avaliar relatório' : 'Avaliar projeto';
  return (
    <FixedDialog
      open={open}
      title={title}
      ariaLabel={title}
      minWidth="800px"
      onClose={() => {
        if (!saving) onClose();
      }}
    >
      <div className="project-evaluation-dialog">
        <p className="project-evaluation-dialog__description">
          {report
            ? 'Confira o relatório da sala segura e registre a decisão final.'
            : 'Confira os dados do projeto e registre sua avaliação.'}
        </p>
        {loading ? (
          <p role="status">Carregando avaliação...</p>
        ) : (
          <>
            {error && <Alert severity="error">{error}</Alert>}
            {evaluation && (
              <div className="project-evaluation-dialog__summary">
                <h3>Dados do projeto</h3>
                <ListText
                  dense
                  items={[
                    { label: 'Projeto', value: evaluation.project.title },
                    {
                      label: 'Status',
                      value: (
                        <StatusChip
                          status="info"
                          label={PROJECT_STATUS_LABELS[evaluation.projectVersion.status]}
                        />
                      ),
                    },
                    {
                      label: 'Atualizado',
                      value: formatDate(evaluation.updatedAt, { fallback: '—' }),
                    },
                  ]}
                />
              </div>
            )}
            {evaluation && (
              <EvaluationForm
                key={evaluation.id}
                open={open}
                evaluation={evaluation}
                saving={saving}
                onSubmit={onSubmit}
                formId={formId}
              />
            )}

            {!evaluation && (
              <Button variant="outlined" onClick={onRetry}>
                Atualizar avaliação
              </Button>
            )}
          </>
        )}
      </div>
      <FixedDialog.Actions>
        <Button variant="outlined" disabled={saving} onClick={onClose}>
          Cancelar
        </Button>
        {evaluation && !loading && (
          <Button type="submit" form={formId} variant="contained" disabled={saving}>
            {saving ? 'Salvando...' : 'Salvar'}
          </Button>
        )}
      </FixedDialog.Actions>
    </FixedDialog>
  );
}
