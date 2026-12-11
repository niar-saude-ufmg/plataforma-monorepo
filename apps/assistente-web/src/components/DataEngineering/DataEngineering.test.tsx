import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NiarProvider } from '@niar/ui';
import { afterEach, expect, it, vi } from 'vitest';
import { DATA_ENGINEERING_PRESENTATION, DATA_ENGINEERING_TEXTS, getProjectSteps } from '../../pages/Project/Project.steps';
import { useProject } from '../../hooks/use-project/use-project';
import { projectSession } from '../../tests/fixtures/project-api.fixture';
import { useProjectDataEngineering, type ProjectDataEngineeringOptions } from '../../hooks/use-project-data-engineering/use-project-data-engineering';
import { DataEngineering } from './DataEngineering';

function Harness({ includeForm, options, onExit, onTrack }: {
  includeForm: boolean;
  options: ProjectDataEngineeringOptions;
  onExit: () => void;
  onTrack: () => void;
}) {
  const project = useProject({
    steps: getProjectSteps(includeForm), session: null, loading: false, saving: false,
    canRetry: false, onRetry: vi.fn(), onNavigateToProjects: onExit,
    onSaveDraft: vi.fn().mockResolvedValue(projectSession()),
  });
  const controller = useProjectDataEngineering({ project, ...options });
  return <DataEngineering
    props={controller.props}
    navigation={controller.navigation}
    texts={DATA_ENGINEERING_TEXTS}
    stepLabels={DATA_ENGINEERING_PRESENTATION.stepLabels}
    formatVersionDate={DATA_ENGINEERING_PRESENTATION.formatVersionDate}
    notice={controller.props.notice ? DATA_ENGINEERING_PRESENTATION.notices[controller.props.notice.kind](controller.props.notice.version) : ''}
    actionLabels={controller.navigation.activeStep === 5 ? {
      back: 'Voltar', next: controller.props.submission === 'sending' ? 'Enviando...' : controller.props.submission === 'error' ? 'Tentar novamente' : 'Enviar para avaliação',
    } : DATA_ENGINEERING_PRESENTATION.actions[controller.navigation.activeStep]}
    includeForm={includeForm}
    onExit={onExit}
    onTrack={onTrack}
  />;
}

const setup = (includeForm = false, options: ProjectDataEngineeringOptions = {}) => {
  const onExit = vi.fn();
  const onTrack = vi.fn();
  render(<NiarProvider><Harness includeForm={includeForm} options={options} onExit={onExit} onTrack={onTrack} /></NiarProvider>);
  return { user: userEvent.setup({ delay: null }), onExit, onTrack };
};
const go = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
  await user.click(screen.queryByRole('tab', { name }) ?? screen.getByRole('button', { name }));
};
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('leva o foco ao conteúdo da nova subetapa ao navegar', async () => {
  const { user } = setup();
  await go(user, 'Explorar dados');
  expect(screen.getByRole('region', { name: 'Explorar dados' })).toHaveFocus();
  await go(user, 'Continuar');
  expect(screen.getByRole('region', { name: 'Planejamento' })).toHaveFocus();
});

it('percorre as seis etapas vazias, sem requests ou persistência', async () => {
  const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher);
  const { user, onExit } = setup();
  for (const title of ['Explorar dados', 'Planejamento', 'Script', 'Validação', 'Submissão']) {
    await go(user, title);
    expect(screen.getByRole('heading', { name: ({ Script: 'Script de engenharia de dados', Validação: 'Resultados da validação', Submissão: 'Submeter para avaliação' } as Record<string, string>)[title] ?? title })).toBeInTheDocument();
  }
  expect(screen.queryByText('Formulário FIAR')).not.toBeInTheDocument();
  await go(user, 'Sair'); expect(onExit).toHaveBeenCalledOnce();
  expect(fetcher).not.toHaveBeenCalled();
});

it('preserva código no cancelamento e mostra alterado, salvo e restaurado sem perder o histórico', async () => {
  const { user } = setup(); await go(user, 'Script');
  await user.type(screen.getByRole('textbox', { name: 'data_clean.py' }), 'print(1)');
  for (const action of ['Gerar novamente', 'Replanejar']) {
    await go(user, action);
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByRole('textbox', { name: 'data_clean.py' })).toHaveValue('print(1)');
  }
  await go(user, 'Salvar esta versão');
  expect(screen.getByRole('button', { name: 'Salvar esta versão' })).toBeDisabled();
  await user.type(screen.getByRole('textbox', { name: 'data_clean.py' }), '\nprint(2)');
  expect(screen.getByText(/Rascunho com alterações/)).toBeInTheDocument();
  await go(user, 'Salvar esta versão');
  await go(user, 'Restaurar');
  await user.selectOptions(screen.getByLabelText('Versão salva'), '1');
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(screen.getByRole('textbox', { name: 'data_clean.py' })).toHaveValue('print(1)\nprint(2)');
  await go(user, 'Restaurar');
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Restaurar versão' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(screen.getByRole('textbox', { name: 'data_clean.py' })).toHaveValue('print(1)');
  expect(screen.getByText('Versão v1 restaurada')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Restaurar' })).toBeEnabled();
  await go(user, 'Restaurar');
  expect(screen.getByRole('option', { name: /v2/ })).toBeInTheDocument();
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' }));
}, 10000);

it('invalida resultado ao editar e restaura a validação do snapshot', async () => {
  const { user } = setup(); await go(user, 'Script');
  await user.type(screen.getByRole('textbox', { name: 'data_clean.py' }), 'print(1)');
  await go(user, 'Validação'); await go(user, 'Validar script (simulação)');
  expect(screen.getByRole('progressbar')).toBeInTheDocument();
  await screen.findByText('Script validado (simulação)');
  await go(user, 'Script'); await go(user, 'Salvar esta versão');
  await user.type(screen.getByRole('textbox', { name: 'data_clean.py' }), '# editado');
  await go(user, 'Validação');
  expect(screen.getByText(/Resultado anterior obsoleto/)).toBeInTheDocument();
  expect(screen.queryByText('Script validado (simulação)')).not.toBeInTheDocument();
  await go(user, 'Script'); await go(user, 'Restaurar');
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Restaurar versão' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  await go(user, 'Validação'); expect(screen.getByText('Script validado (simulação)')).toBeInTheDocument();
}, 10000);

it('replaneja preservando conjunto e versões; sair não cria snapshot', async () => {
  const { user, onExit } = setup();
  await user.click(screen.getByRole('radio', { name: 'Conjunto de Saúde de Exemplo' }));
  await go(user, 'Script'); await user.type(screen.getByRole('textbox', { name: 'data_clean.py' }), 'print(1)');
  await go(user, 'Salvar esta versão'); await go(user, 'Replanejar');
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Replanejar' }));
  await screen.findByRole('heading', { name: 'Planejamento' });
  await go(user, 'Selecionar conjunto'); expect(screen.getByRole('radio', { name: 'Conjunto de Saúde de Exemplo' })).toBeChecked();
  await go(user, 'Script'); expect(screen.getByRole('textbox', { name: 'data_clean.py' })).toHaveValue('');
  expect(screen.getByRole('button', { name: 'Restaurar' })).toBeEnabled();
  await go(user, 'Salvar e sair'); expect(onExit).toHaveBeenCalledOnce();
  await go(user, 'Restaurar');
  expect(screen.getAllByRole('option')).toHaveLength(1);
});

it('mostra formulário condicional e envio com erro, repetição e sucesso locais', async () => {
  const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher);
  const { user } = setup(true, { initialSubmissionFail: true }); await go(user, 'Submissão');
  expect(screen.getByText('Formulário FIAR')).toBeInTheDocument();
  await go(user, 'Enviar para avaliação'); expect(screen.getByText(/Enviando projeto.*na simulação/)).toBeInTheDocument();
  await screen.findByText(/Não foi possível concluir o envio simulado/);
  cleanup();
  const success = setup(true); await go(success.user, 'Submissão');
  await go(success.user, 'Enviar para avaliação'); await screen.findByText(/Projeto enviado para avaliação na simulação/);
  await go(success.user, 'Acompanhar na Plataforma'); expect(success.onTrack).toHaveBeenCalledOnce(); expect(fetcher).not.toHaveBeenCalled();
});

it('exibe catálogo carregando, vazio e erro e preserva seleção de atributos ao navegar', async () => {
  let state = setup(false, { initialCatalog: 'loading' });
  expect(screen.getByRole('progressbar')).toBeInTheDocument();
  cleanup();
  state = setup(false, { initialCatalog: 'empty' });
  expect(screen.getByText(/Nenhum conjunto disponível/)).toBeInTheDocument();
  cleanup();
  state = setup(false, { initialCatalog: 'error' });
  await go(state.user, 'Tentar novamente');
  await state.user.click(screen.getByRole('radio', { name: 'Conjunto de Saúde de Exemplo' }));
  await go(state.user, 'Explorar dados');
  await state.user.click(screen.getAllByText('Selecionar tabelas e atributos para o planejamento')[0]);
  await state.user.click(screen.getByRole('checkbox', { name: 'Usar patients.birth_year' }));
  await go(state.user, 'Script'); await go(state.user, 'Explorar dados');
  await state.user.click(screen.getAllByText('Selecionar tabelas e atributos para o planejamento')[0]);
  expect(screen.getByRole('checkbox', { name: 'Usar patients.birth_year' })).toBeChecked();
  expect(screen.getByText(/dados exibidos nesta etapa são sintéticos/)).toBeInTheDocument();
  expect(screen.queryByRole('textbox', { name: 'data_clean.py' })).not.toBeInTheDocument();
});

it('gera somente após confirmar, bloqueia o diálogo durante a operação e representa falha técnica', async () => {
  const { user } = setup(); await go(user, 'Script');
  await go(user, 'Gerar novamente');
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Gerar novamente' }));
  expect(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' })).toBeDisabled();
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect((screen.getByRole('textbox', { name: 'data_clean.py' }) as HTMLTextAreaElement).value).toContain('import pandas');
  expect(screen.getByRole('button', { name: 'Salvar esta versão' })).toBeEnabled();
  cleanup();
  const failedValidation = setup(false, { initialValidationScenario: 'failure' });
  await go(failedValidation.user, 'Validação');
  await go(failedValidation.user, 'Validar script (simulação)');
  await screen.findByText('A simulação encontrou pontos para revisar.');
  expect(screen.getByText('Segurança')).toBeInTheDocument();
  await go(failedValidation.user, 'Ir para submissão'); expect(screen.getByRole('heading', { name: 'Submeter para avaliação' })).toBeInTheDocument();
});

it('preserva conversa local no snapshot e a recupera após replanejar', async () => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  const { user } = setup(); await go(user, 'Planejamento');
  await user.type(screen.getByRole('textbox', { name: 'Mensagem' }), 'Remover duplicatas');
  await go(user, 'Enviar mensagem');
  await screen.findByText(/Exemplo de planejamento:/);
  await go(user, 'Script'); await user.type(screen.getByRole('textbox', { name: 'data_clean.py' }), 'print(1)');
  await go(user, 'Salvar esta versão'); await go(user, 'Replanejar');
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Replanejar' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(screen.queryByText('Remover duplicatas')).not.toBeInTheDocument();
  await go(user, 'Script'); await go(user, 'Restaurar');
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Restaurar versão' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  await go(user, 'Planejamento'); expect(await screen.findByText('Remover duplicatas')).toBeInTheDocument();
}, 10000);

it('representa erro de planejamento sem chamar IA e permite repetir o envio', async () => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher);
  const { user } = setup(false, { initialChatFail: true }); await go(user, 'Planejamento');
  await user.type(screen.getByRole('textbox', { name: 'Mensagem' }), 'Revisar tipos');
  await go(user, 'Enviar mensagem');
  expect(screen.getByRole('button', { name: 'Enviar mensagem' })).toBeDisabled();
  await screen.findByText('Falha simulada no planejamento. Tente enviar novamente.');
  cleanup();
  const success = setup(); await go(success.user, 'Planejamento');
  await success.user.type(screen.getByRole('textbox', { name: 'Mensagem' }), 'Revisar tipos');
  await go(success.user, 'Enviar mensagem');
  expect(await screen.findByText(/Exemplo de planejamento:/)).toBeInTheDocument();
  expect(fetcher).not.toHaveBeenCalled();
});

it('habilita salvar uma nova versão quando só a validação muda', async () => {
  const { user } = setup(); await go(user, 'Script');
  await user.type(screen.getByRole('textbox', { name: 'data_clean.py' }), 'print(1)');
  await go(user, 'Salvar esta versão');
  expect(screen.getByRole('button', { name: 'Restaurar' })).toBeDisabled();
  await go(user, 'Validar script');
  await screen.findByText('Script validado (simulação)');
  await go(user, 'Script');
  expect(screen.getByRole('button', { name: 'Salvar esta versão' })).toBeEnabled();
  await go(user, 'Salvar esta versão');
  expect(screen.getByText('Versão v2 salva')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Restaurar' })).toBeEnabled();
  await go(user, 'Restaurar');
  expect(screen.getByLabelText('Versão salva')).toHaveValue('1');
  expect(screen.getByRole('option', { name: /v2/ })).toBeDisabled();
});
