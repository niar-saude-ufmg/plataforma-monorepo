import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  useProjectEvaluationForm,
  type ProjectEvaluationFormValues,
} from './use-project-evaluation-form';
import {
  projectEvaluationSchema,
  type ProjectEvaluationPhase,
} from './use-project-evaluation-form.validators';

function Harness({
  phase = 'project',
  evaluationId = 1,
  open = true,
  onSubmit = () => {},
}: {
  phase?: ProjectEvaluationPhase;
  evaluationId?: number;
  open?: boolean;
  onSubmit?: (values: ProjectEvaluationFormValues) => void;
}) {
  const form = useProjectEvaluationForm({ phase, evaluationId, open });
  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      <select
        aria-label="Decisão"
        value={form.fields.decision.field.value}
        onChange={(event) => form.selectDecision(event.target.value)}
      >
        <option value="">Selecione</option>
        {form.choices.map((value) => (
          <option key={value} value={value}>
            {value}
          </option>
        ))}
      </select>
      {form.showCertification && (
        <select
          aria-label="Certificação"
          value={form.fields.certificationDecision.field.value}
          onChange={(event) => form.selectCertification(event.target.value)}
        >
          <option value="">Selecione</option>
          <option value="granted">Conceder</option>
          <option value="not_granted">Não conceder</option>
        </select>
      )}
      <textarea aria-label="Justificativa" {...form.fields.justification.field} />
      <label>
        <input
          type="checkbox"
          checked={form.fields.documentsReviewed.field.value}
          onChange={(event) => form.fields.documentsReviewed.field.onChange(event.target.checked)}
        />
        Arquivos avaliados
      </label>
      {Object.keys(form.fields).map((name) => {
        const message = form.fieldError(name as keyof ProjectEvaluationFormValues);
        return message ? (
          <p role="alert" key={name}>
            {message}
          </p>
        ) : null;
      })}
      <button type="submit">Salvar</button>
    </form>
  );
}
const submit = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole('button', { name: 'Salvar' }));

describe('useProjectEvaluationForm', () => {
  it('exige decisão e confirmação de leitura antes de entregar os valores', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Harness onSubmit={onSubmit} />);
    await submit(user);
    expect(await screen.findByText('Selecione uma decisão.')).toBeInTheDocument();
    expect(
      screen.getByText('Confirme a leitura e avaliação de todos os arquivos.'),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });
  it.each([
    'project_rejected',
    'project_changes_requested',
    'report_rejected',
    'report_changes_requested',
  ] as const)('exige justificativa em %s', async (decision) => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <Harness phase={decision.startsWith('report_') ? 'report' : 'project'} onSubmit={onSubmit} />,
    );
    await user.selectOptions(screen.getByLabelText('Decisão'), decision);
    await user.click(screen.getByRole('checkbox'));
    await submit(user);
    expect(
      await screen.findByText('Justifique a rejeição ou a solicitação de alterações.'),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText('Justificativa'), '  Parecer do Comitê.  ');
    await submit(user);
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ decision, justification: 'Parecer do Comitê.' }),
      expect.anything(),
    );
  });
  it('na aprovação do relatório exige a decisão de certificação e o motivo da não concessão', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Harness phase="report" onSubmit={onSubmit} />);
    await user.selectOptions(screen.getByLabelText('Decisão'), 'report_approved');
    await user.click(screen.getByRole('checkbox'));
    await submit(user);
    expect(
      await screen.findByText('Selecione a decisão sobre a certificação.'),
    ).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Certificação'), 'not_granted');
    await submit(user);
    expect(
      await screen.findByText('Justifique por que o certificado não será concedido.'),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });
  it('permite aprovar com certificado sem justificativa', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Harness phase="report" onSubmit={onSubmit} />);
    await user.selectOptions(screen.getByLabelText('Decisão'), 'report_approved');
    await user.selectOptions(screen.getByLabelText('Certificação'), 'granted');
    await user.click(screen.getByRole('checkbox'));
    await submit(user);
    expect(onSubmit).toHaveBeenCalledWith(
      {
        decision: 'report_approved',
        certificationDecision: 'granted',
        justification: '',
        documentsReviewed: true,
      },
      expect.anything(),
    );
  });
  it('limpa campos ocultos ao trocar a decisão e não leva dados ao parecer seguinte', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Harness phase="report" />);
    await user.selectOptions(screen.getByLabelText('Decisão'), 'report_approved');
    await user.selectOptions(screen.getByLabelText('Certificação'), 'not_granted');
    await user.type(screen.getByLabelText('Justificativa'), 'Motivo do certificado');
    await user.selectOptions(screen.getByLabelText('Decisão'), 'report_rejected');
    expect(screen.queryByLabelText('Certificação')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Justificativa')).toHaveValue('');
    await user.type(screen.getByLabelText('Justificativa'), 'Rejeição');
    rerender(<Harness phase="report" evaluationId={2} />);
    expect(screen.getByLabelText('Decisão')).toHaveValue('');
    expect(screen.getByLabelText('Justificativa')).toHaveValue('');
  });
  it('não aceita decisão de outra fase no validador', () => {
    expect(
      projectEvaluationSchema('report').safeParse({
        decision: 'project_approved',
        certificationDecision: '',
        justification: '',
        documentsReviewed: true,
      }).success,
    ).toBe(false);
  });
});
