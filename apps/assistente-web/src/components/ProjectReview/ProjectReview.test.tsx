import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NiarProvider } from '@niar/ui';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProjectReview, type ProjectReviewProps } from './ProjectReview';
import { PROJECT_REVIEW_TEXTS } from '../../pages/Project/Project.steps';

afterEach(cleanup);
function setup(overrides: Partial<ProjectReviewProps> = {}) {
  const props: ProjectReviewProps = {
    status: 'idle', results: [], progress: null, hasProjectContent: false, disabled: false,
    texts: PROJECT_REVIEW_TEXTS, onReviewProject: vi.fn(), onRunChecklist: vi.fn(), ...overrides,
  };
  render(<NiarProvider><ProjectReview {...props} /></NiarProvider>);
  return props;
}
describe('Revisão do projeto', () => {
  it('omite todo o bloco FIAR quando o callback está ausente', () => {
    setup();
    expect(screen.queryByText('Formulário FIAR')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Revisar formulário' })).not.toBeInTheDocument();
  });
  it('retorna ao formulário e ao projeto pelos eventos recebidos', async () => {
    const props = setup({ onReviewQuestionnaire: vi.fn(), progress: { pending: ['Riscos'] } });
    expect(screen.getByText('Campos obrigatórios pendentes: Riscos.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Revisar formulário' }));
    await userEvent.click(screen.getByRole('button', { name: 'Revisar projeto' }));
    expect(props.onReviewQuestionnaire).toHaveBeenCalledOnce();
    expect(props.onReviewProject).toHaveBeenCalledOnce();
  });
  it('solicita a verificação pelo callback sem gerenciar a operação', async () => {
    const props = setup({ hasProjectContent: true });
    await userEvent.click(screen.getByRole('button', { name: 'Executar lista de verificação' }));
    expect(props.onRunChecklist).toHaveBeenCalledOnce();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
  it('exibe o carregamento e bloqueia nova execução', () => {
    setup({ status: 'pending', texts: { ...PROJECT_REVIEW_TEXTS, run: 'Executando lista...' } });
    expect(screen.getByRole('status')).toHaveTextContent('Verificando o projeto...');
    expect(screen.getByRole('button', { name: 'Executando lista...' })).toBeDisabled();
  });
  it('apresenta os resultados em uma única lista com textos de status', () => {
    setup({ status: 'succeeded', hasProjectContent: true, results: [
      { id: 'context', title: 'Contexto', status: 'passed' },
      { id: 'methods', title: 'Métodos', status: 'failed' },
    ] });
    const results = screen.getByRole('region', { name: 'Resultado da verificação' });
    expect(within(results).getAllByRole('listitem')).toHaveLength(2);
    expect(within(results).getByText('Atendido:')).toBeInTheDocument();
    expect(within(results).getByText('Pendente:')).toBeInTheDocument();
    expect(screen.getByText('1 critérios atendidos · 1 pendentes')).toBeInTheDocument();
  });
  it('apresenta falha e permite solicitar novamente', async () => {
    const props = setup({ status: 'failed', texts: { ...PROJECT_REVIEW_TEXTS, run: 'Tentar novamente' } });
    expect(screen.getByText('Não foi possível executar a verificação.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(props.onRunChecklist).toHaveBeenCalledOnce();
    expect(screen.queryByRole('button', { name: /Salvar/ })).not.toBeInTheDocument();
  });
});
