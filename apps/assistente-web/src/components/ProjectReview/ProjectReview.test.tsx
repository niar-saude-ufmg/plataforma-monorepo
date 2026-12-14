import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NiarProvider } from '@niar/ui';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProjectReview, type ProjectReviewProps } from './ProjectReview';
import { PROJECT_REVIEW_TEXTS } from '../../pages/Project/Project.steps';

afterEach(cleanup);
function setup(overrides: Partial<ProjectReviewProps> = {}) {
  const props: ProjectReviewProps = {
    status: 'idle', results: [], progress: null, projectProgress: null, hasProjectContent: false, disabled: false,
    continueConfirmationOpen: false, onCancelContinue: vi.fn(), onConfirmContinue: vi.fn(),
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
    const props = setup({ onReviewQuestionnaire: vi.fn(), progress: {
      total: 2, requiredTotal: 1, pending: [{ label: 'Riscos', required: true }],
    } });
    expect(screen.getByText('Campos em branco')).toBeInTheDocument();
    expect(screen.getByText('Riscos')).toBeInTheDocument();
    expect(screen.getByText('Obrigatório')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Revisar formulário' }));
    await userEvent.click(screen.getByRole('button', { name: 'Revisar projeto' }));
    expect(props.onReviewQuestionnaire).toHaveBeenCalledOnce();
    expect(props.onReviewProject).toHaveBeenCalledOnce();
  });
  it('lista campos opcionais vazios sem marcá-los como obrigatórios', () => {
    setup({ onReviewQuestionnaire: vi.fn(), progress: {
      total: 2, requiredTotal: 0, pending: [{ label: 'Telefone', required: false }],
    } });
    expect(screen.getByText('Telefone')).toBeInTheDocument();
    expect(screen.getByText('Opcional')).toBeInTheDocument();
    expect(screen.queryByText('Obrigatório')).not.toBeInTheDocument();
  });
  it('não afirma que o FIAR está completo quando a definição não marca obrigatórios', () => {
    setup({ onReviewQuestionnaire: vi.fn(), progress: { total: 53, requiredTotal: 0, pending: [] } });
    expect(screen.getByText('O formulário não define campos obrigatórios; os campos são opcionais.')).toBeInTheDocument();
    expect(screen.queryByText('Todos os campos obrigatórios foram preenchidos.')).not.toBeInTheDocument();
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
  it('exibe o erro dentro do card e permite tentar novamente', async () => {
    const onRetry = vi.fn();
    setup({ status: 'failed', error: 'Falha na revisão.', onRetry, hasProjectContent: true });
    const alert = screen.getByText('Falha na revisão.').closest('[role="alert"]');
    expect(alert).not.toBeNull();
    expect(alert?.closest('.MuiCard-root')).not.toBeNull();
    const retryButton = within(alert as HTMLElement).getByRole('button', { name: 'Tentar novamente' });
    expect(retryButton).toHaveClass('MuiButton-colorDanger');
    expect(screen.getByRole('button', { name: 'Executar lista de verificação' })).toBeDisabled();
    await userEvent.click(retryButton);
    expect(onRetry).toHaveBeenCalledOnce();
  });
  it('mostra a confirmação de avanço e delega cancelar e confirmar', async () => {
    const props = setup({ continueConfirmationOpen: true });
    const dialog = screen.getByRole('dialog', { name: 'Continuar com campos em branco?' });
    expect(within(dialog).getByText(PROJECT_REVIEW_TEXTS.continueConfirmationDescription)).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Voltar à revisão' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Continuar mesmo assim' }));
    expect(props.onCancelContinue).toHaveBeenCalledOnce();
    expect(props.onConfirmContinue).toHaveBeenCalledOnce();
  });
});
