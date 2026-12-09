import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NiarProvider } from '@niar/ui';
import { afterEach, expect, it, vi } from 'vitest';
import { DataEngineering } from './DataEngineering';

const setup = (includeForm = false) => {
  const onExit = vi.fn();
  const onTrack = vi.fn();
  render(<NiarProvider><DataEngineering includeForm={includeForm} onExit={onExit} onTrack={onTrack} /></NiarProvider>);
  return { user: userEvent.setup(), onExit, onTrack };
};
const demo = async (user: ReturnType<typeof userEvent.setup>) => {
  const controls = screen.getByText('Controles de demonstração');
  if (!controls.parentElement?.hasAttribute('open')) await user.click(controls);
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
  await user.type(screen.getByRole('textbox', { name: 'Código Python' }), 'print(1)');
  for (const action of ['Gerar novamente', 'Replanejar']) {
    await go(user, action);
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByRole('textbox', { name: 'Código Python' })).toHaveValue('print(1)');
  }
  await go(user, 'Salvar esta versão');
  expect(screen.getByRole('button', { name: 'Salvar esta versão' })).toBeDisabled();
  await user.type(screen.getByRole('textbox', { name: 'Código Python' }), '\nprint(2)');
  expect(screen.getByText(/Rascunho com alterações/)).toBeInTheDocument();
  await go(user, 'Salvar esta versão');
  await go(user, 'Restaurar');
  await user.selectOptions(screen.getByLabelText('Versão salva'), '1');
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(screen.getByRole('textbox', { name: 'Código Python' })).toHaveValue('print(1)\nprint(2)');
  await go(user, 'Restaurar');
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Restaurar versão' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(screen.getByRole('textbox', { name: 'Código Python' })).toHaveValue('print(1)');
  expect(screen.getByText('Versão v1 restaurada')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Restaurar' })).toBeEnabled();
  await go(user, 'Restaurar');
  expect(screen.getByRole('option', { name: /v2/ })).toBeInTheDocument();
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' }));
}, 10000);

it('invalida resultado ao editar e restaura a validação do snapshot', async () => {
  const { user } = setup(); await go(user, 'Script');
  await user.type(screen.getByRole('textbox', { name: 'Código Python' }), 'print(1)');
  await go(user, 'Validação'); await go(user, 'Validar script (simulação)');
  expect(screen.getByRole('progressbar')).toBeInTheDocument();
  await screen.findByText('Script validado (simulação)');
  await go(user, 'Script'); await go(user, 'Salvar esta versão');
  await user.type(screen.getByRole('textbox', { name: 'Código Python' }), '# editado');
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
  await go(user, 'Script'); await user.type(screen.getByRole('textbox', { name: 'Código Python' }), 'print(1)');
  await go(user, 'Salvar esta versão'); await go(user, 'Replanejar');
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Replanejar' }));
  await screen.findByRole('heading', { name: 'Planejamento' });
  await go(user, 'Selecionar conjunto'); expect(screen.getByRole('radio', { name: 'Conjunto de Saúde de Exemplo' })).toBeChecked();
  await go(user, 'Script'); expect(screen.getByRole('textbox', { name: 'Código Python' })).toHaveValue('');
  expect(screen.getByRole('button', { name: 'Restaurar' })).toBeEnabled();
  await go(user, 'Salvar e sair'); expect(onExit).toHaveBeenCalledOnce();
  await go(user, 'Restaurar');
  expect(screen.getAllByRole('option')).toHaveLength(1);
});

it('mostra formulário condicional e envio com erro, repetição e sucesso locais', async () => {
  const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher);
  const { user, onTrack } = setup(true); await go(user, 'Submissão');
  expect(screen.getByText('Formulário FIAR')).toBeInTheDocument();
  await demo(user);
  await user.selectOptions(screen.getByLabelText('Resultado do envio (demonstração)'), 'error');
  await go(user, 'Enviar para avaliação'); expect(screen.getByText(/Enviando projeto.*na simulação/)).toBeInTheDocument();
  await screen.findByText(/Não foi possível concluir o envio simulado/);
  await user.selectOptions(screen.getByLabelText('Resultado do envio (demonstração)'), 'success');
  await go(user, 'Tentar novamente'); await screen.findByText(/Projeto enviado para avaliação na simulação/);
  await go(user, 'Acompanhar na Plataforma'); expect(onTrack).toHaveBeenCalledOnce(); expect(fetcher).not.toHaveBeenCalled();
});

it('exibe catálogo carregando, vazio e erro e preserva seleção de atributos ao navegar', async () => {
  const { user } = setup();
  await demo(user);
  const scenario = screen.getByLabelText('Cenário do catálogo (demonstração)');
  await user.selectOptions(scenario, 'loading'); expect(screen.getByRole('progressbar')).toBeInTheDocument();
  await user.selectOptions(scenario, 'empty'); expect(screen.getByText(/Nenhum conjunto disponível/)).toBeInTheDocument();
  await user.selectOptions(scenario, 'error'); await go(user, 'Tentar novamente');
  await user.click(screen.getByRole('radio', { name: 'Conjunto de Saúde de Exemplo' }));
  await go(user, 'Explorar dados');
  await user.click(screen.getAllByText('Selecionar tabelas e atributos para o planejamento')[0]);
  await user.click(screen.getByRole('checkbox', { name: 'Usar patients.birth_year' }));
  await go(user, 'Script'); await go(user, 'Explorar dados');
  await user.click(screen.getAllByText('Selecionar tabelas e atributos para o planejamento')[0]);
  expect(screen.getByRole('checkbox', { name: 'Usar patients.birth_year' })).toBeChecked();
  expect(screen.getByText(/dados sintéticos de demonstração/)).toBeInTheDocument();
  expect(screen.queryByRole('textbox', { name: 'Código Python' })).not.toBeInTheDocument();
});

it('gera somente após confirmar, bloqueia o diálogo durante a operação e representa falha técnica', async () => {
  const { user } = setup(); await go(user, 'Script');
  await go(user, 'Gerar novamente');
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Gerar novamente' }));
  expect(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' })).toBeDisabled();
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect((screen.getByRole('textbox', { name: 'Código Python' }) as HTMLTextAreaElement).value).toContain('import pandas');
  expect(screen.getByRole('button', { name: 'Salvar esta versão' })).toBeEnabled();
  await go(user, 'Validação');
  await demo(user);
  await user.selectOptions(screen.getByLabelText('Resultado da validação (demonstração)'), 'failure');
  await go(user, 'Validar script (simulação)');
  await screen.findByText('A simulação encontrou pontos para revisar.');
  expect(screen.getByText('Segurança')).toBeInTheDocument();
  await go(user, 'Ir para submissão'); expect(screen.getByRole('heading', { name: 'Submeter para avaliação' })).toBeInTheDocument();
});

it('preserva conversa local no snapshot e a recupera após replanejar', async () => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  const { user } = setup(); await go(user, 'Planejamento');
  await user.type(screen.getByRole('textbox', { name: 'Mensagem' }), 'Remover duplicatas');
  await go(user, 'Enviar mensagem');
  await screen.findByText(/Exemplo de planejamento:/);
  await go(user, 'Script'); await user.type(screen.getByRole('textbox', { name: 'Código Python' }), 'print(1)');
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
  const { user } = setup(); await go(user, 'Planejamento');
  await demo(user);
  await user.selectOptions(screen.getByLabelText('Resposta do planejamento (demonstração)'), 'error');
  await user.type(screen.getByRole('textbox', { name: 'Mensagem' }), 'Revisar tipos');
  await go(user, 'Enviar mensagem');
  expect(screen.getByRole('button', { name: 'Enviar mensagem' })).toBeDisabled();
  await screen.findByText('Falha simulada no planejamento. Tente enviar novamente.');
  await demo(user);
  await user.selectOptions(screen.getByLabelText('Resposta do planejamento (demonstração)'), 'success');
  await go(user, 'Enviar mensagem');
  expect(await screen.findByText(/Exemplo de planejamento:/)).toBeInTheDocument();
  expect(fetcher).not.toHaveBeenCalled();
});

it('habilita salvar uma nova versão quando só a validação muda', async () => {
  const { user } = setup(); await go(user, 'Script');
  await user.type(screen.getByRole('textbox', { name: 'Código Python' }), 'print(1)');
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
