import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { useProjectAssignmentForm } from './use-project-assignment-form';

function Harness({
  mode = 'select-member',
  open = true,
  projectId = 1,
  onSubmit = () => {},
}: {
  mode?: 'select-member' | 'self';
  open?: boolean;
  projectId?: number;
  onSubmit?: (values: {
    selectedMemberId: number | null;
    selfAssignmentConfirmed: boolean;
  }) => void;
}) {
  const form = useProjectAssignmentForm({ mode, open, projectId });
  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      {mode === 'select-member' ? (
        <select
          aria-label="Membro"
          value={form.fields.selectedMemberId.field.value ?? ''}
          onChange={(event) =>
            form.fields.selectedMemberId.field.onChange(
              event.target.value ? Number(event.target.value) : null,
            )
          }
        >
          <option value="">Selecione</option>
          <option value="12">Membro do Comitê</option>
        </select>
      ) : (
        <label>
          <input
            type="checkbox"
            checked={form.fields.selfAssignmentConfirmed.field.value}
            onChange={(event) =>
              form.fields.selfAssignmentConfirmed.field.onChange(event.target.checked)
            }
          />
          Assumir avaliação
        </label>
      )}
      {form.fieldError('selectedMemberId') && (
        <p role="alert">{form.fieldError('selectedMemberId')}</p>
      )}
      {form.fieldError('selfAssignmentConfirmed') && (
        <p role="alert">{form.fieldError('selfAssignmentConfirmed')}</p>
      )}
      <button type="submit">Salvar</button>
    </form>
  );
}

describe('useProjectAssignmentForm', () => {
  it('exige membro e entrega os valores controlados ao confirmar', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Harness onSubmit={onSubmit} />);
    await user.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Selecione um membro do Comitê.');
    expect(onSubmit).not.toHaveBeenCalled();
    await user.selectOptions(screen.getByLabelText('Membro'), '12');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(onSubmit).toHaveBeenCalledWith(
      { selectedMemberId: 12, selfAssignmentConfirmed: false },
      expect.anything(),
    );
  });
  it('exige confirmação na autoatribuição sem exigir seleção de membro', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Harness mode="self" onSubmit={onSubmit} />);
    await user.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Confirme que deseja atribuir este projeto para você.',
    );
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(onSubmit).toHaveBeenCalledWith(
      { selectedMemberId: null, selfAssignmentConfirmed: true },
      expect.anything(),
    );
  });
  it('limpa a seleção ao trocar o projeto ou reabrir o formulário', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Harness projectId={1} />);
    await user.selectOptions(screen.getByLabelText('Membro'), '12');
    rerender(<Harness projectId={2} />);
    expect(screen.getByLabelText('Membro')).toHaveValue('');
    await user.selectOptions(screen.getByLabelText('Membro'), '12');
    rerender(<Harness projectId={2} open={false} />);
    rerender(<Harness projectId={2} open />);
    expect(screen.getByLabelText('Membro')).toHaveValue('');
  });
});
