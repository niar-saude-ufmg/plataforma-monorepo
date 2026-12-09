import userEvent from '@testing-library/user-event';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ProjectEvaluationDialog } from './ProjectEvaluationDialog';
import type { AssignedProjectEvaluation } from '../../types/project.types';

const evaluation: AssignedProjectEvaluation = {
  id: 57,
  projectVersion: {
    id: 84,
    projectId: 42,
    versionNumber: 2,
    status: 'report_under_review',
    submittedAt: null,
    createdAt: '2026-12-08T12:00:00Z',
  },
  project: { id: 42, ownerUserId: 7, title: 'Prevenção de doenças cardiovasculares' },
  assignedTo: {
    userId: 12,
    fullName: 'Membro do Comitê',
    email: 'comite@niar.local',
    role: 'committee',
  },
  assignedBy: null,
  evaluatedBy: null,
  status: 'to_review',
  justification: null,
  certificationDecision: null,
  certificationReason: null,
  evaluatedAt: null,
  createdAt: '2026-12-08T12:00:00Z',
  updatedAt: '2026-12-08T12:00:00Z',
};
const setup = (overrides: Partial<React.ComponentProps<typeof ProjectEvaluationDialog>> = {}) => {
  const onSubmit = vi.fn();
  render(
    <ProjectEvaluationDialog
      open
      evaluation={evaluation}
      onClose={vi.fn()}
      onRetry={vi.fn()}
      onSubmit={onSubmit}
      {...overrides}
    />,
  );
  return { onSubmit };
};
const select = (label: string) => fireEvent.click(screen.getByRole('radio', { name: label }));
const confirm = () => fireEvent.click(screen.getByRole('checkbox'));
const save = () => userEvent.click(screen.getByRole('button', { name: 'Salvar' }));

describe('ProjectEvaluationDialog', () => {
  it('exibe resumo do design sem metadados internos nem certificação antecipada', async () => {
    setup();
    expect(screen.getByRole('dialog', { name: 'Avaliar relatório' })).toBeInTheDocument();
    expect(screen.getByText('Relatório em avaliação')).toBeInTheDocument();
    expect(screen.queryByText('Versão do projeto')).not.toBeInTheDocument();
    expect(screen.queryByText('Rodada de avaliação')).not.toBeInTheDocument();
    expect(screen.queryByText('Entrega do relatório')).not.toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: 'Conceder certificado' })).not.toBeInTheDocument();
  });
  it('envia a justificativa única como motivo ao aprovar sem certificado', async () => {
    const { onSubmit } = setup();
    select('Aprovado');
    select('Não conceder certificado');
    fireEvent.change(screen.getByRole('textbox', { name: /Justificativa/ }), {
      target: { value: '  Requisitos FIAR não atendidos.  ' },
    });
    confirm();
    await save();
    expect(onSubmit).toHaveBeenCalledWith({
      projectVersionId: 84,
      evaluationId: 57,
      status: 'report_approved',
      certificationDecision: 'not_granted',
      certificationReason: 'Requisitos FIAR não atendidos.',
    });
    expect(screen.getAllByRole('textbox')).toHaveLength(1);
  });
  it('exige o motivo da não concessão', async () => {
    const { onSubmit } = setup();
    select('Aprovado');
    select('Não conceder certificado');
    confirm();
    await save();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(
      screen.getByText('Justifique por que o certificado não será concedido.'),
    ).toBeInTheDocument();
  });
  it('permite aprovar com certificado e sem justificativa', async () => {
    const { onSubmit } = setup();
    select('Aprovado');
    select('Conceder certificado');
    confirm();
    await save();
    expect(onSubmit).toHaveBeenCalledWith({
      projectVersionId: 84,
      evaluationId: 57,
      status: 'report_approved',
      certificationDecision: 'granted',
    });
  });
  it('limpa certificação e motivo quando troca a decisão', async () => {
    const { onSubmit } = setup();
    select('Aprovado');
    select('Não conceder certificado');
    fireEvent.change(screen.getByRole('textbox', { name: /Justificativa/ }), {
      target: { value: 'Motivo do selo' },
    });
    select('Solicitar alterações');
    expect(screen.getByRole('textbox', { name: /Justificativa/ })).toHaveValue('');
    fireEvent.change(screen.getByRole('textbox', { name: /Justificativa/ }), {
      target: { value: 'Refazer análise' },
    });
    confirm();
    await save();
    expect(onSubmit).toHaveBeenCalledWith({
      projectVersionId: 84,
      evaluationId: 57,
      status: 'report_changes_requested',
      justification: 'Refazer análise',
    });
  });
  it('não exibe formulário nem salvar sem uma avaliação carregada', async () => {
    setup({ evaluation: null });
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Salvar' })).not.toBeInTheDocument();
  });
  it('exige decisão e confirmação de leitura', async () => {
    const { onSubmit } = setup();
    await save();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Selecione uma decisão.')).toBeInTheDocument();
    expect(
      screen.getByText('Confirme a leitura e avaliação de todos os arquivos.'),
    ).toBeInTheDocument();
  });
  it('usa decisões de projeto sem certificação na primeira fase', async () => {
    const { onSubmit } = setup({
      evaluation: {
        ...evaluation,
        projectVersion: { ...evaluation.projectVersion, status: 'under_review' },
      },
    });
    select('Aprovado');
    confirm();
    await save();
    expect(onSubmit).toHaveBeenCalledWith({
      projectVersionId: 84,
      evaluationId: 57,
      status: 'project_approved',
    });
    expect(screen.queryByText('Decisão sobre a certificação')).not.toBeInTheDocument();
  });
});
