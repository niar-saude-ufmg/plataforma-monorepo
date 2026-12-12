import { configureStore } from '@reduxjs/toolkit';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ProjectQuestionnaireResponse } from '@niar/contracts';
import { rootReducer } from '../../store';
import { AssistantRoutes } from '../../routes/AssistantRoutes';
import { projectBackend, projectSession } from '../../tests/fixtures/project-api.fixture';
import { FIAR_QUESTIONNAIRE } from '../../tests/fixtures/questionnaire.fixture';

vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ user: {
  id: 1, role: 'researcher', full_name: 'Pesquisadora Teste',
  profile: { institution: 'UFMG', organizational_unit: 'Faculdade de Medicina' },
}, loading: false, logout: vi.fn() }) }));
const questionnaire: ProjectQuestionnaireResponse = {
  id: 7, key: 'custom_form', version: 1, title: 'Modelo vinculado', is_active: false,
  use_in_project: true, published_at: '2026-01-01T00:00:00Z', definition_json: {
    key: 'custom_form', version: 1, title: 'Modelo vinculado', sections: [
      { id: 'identification', title: 'Identificação', questions: [{ id: 'purpose', type: 'textarea', label: 'Finalidade', required: true }] },
      { id: 'confirmation', title: 'Confirmação', questions: [{ id: 'confirmation_field', type: 'radio', label: 'Confirmar', required: false, options: [{ id: 'yes', value: 'Confirmado' }] }] },
    ],
  },
};
function setup(path = '/assistente/novo/projetos/12') {
  const store = configureStore({ reducer: rootReducer });
  render(<Provider store={store}><MemoryRouter initialEntries={[path]}><Routes><Route path="/assistente/novo/*" element={<AssistantRoutes />} /></Routes></MemoryRouter></Provider>);
  return store;
}
function existingBackend(saveError?: string) {
  return projectBackend({ form: questionnaire, saveError, session: projectSession({
    section_data: { _assistant_step: 'questionnaire', background: 'Projeto preservado',
      _questionnaire: { questionnaire_id: 7, sections: { identification: { purpose: 'Texto inicial' } } } },
  }) });
}
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
describe('Salvamento comum do projeto', () => {
  it('salva respostas e posição pelo Redux antes de navegar, preservando outras seções', async () => {
    const api = existingBackend(); vi.stubGlobal('fetch', api.fetcher); const store = setup();
    const input = await screen.findByRole('textbox', { name: /Finalidade/ });
    expect(input).toHaveValue('Texto inicial');
    await userEvent.clear(input); await userEvent.click(input); await userEvent.paste('Preenchimento parcial');
    await userEvent.click(screen.getByRole('button', { name: 'Próximo item' }));
    expect(await screen.findByRole('radio', { name: 'Confirmado' })).toBeInTheDocument();
    expect(store.getState().projects.selected?.section_data._questionnaire?.sections.identification).toEqual({ purpose: 'Preenchimento parcial' });
    expect(api.getSession().section_data._questionnaire?.sections.identification).toEqual({ purpose: 'Preenchimento parcial' });
    expect(api.getSession().section_data.background).toBe('Projeto preservado');
    expect(store.getState().projects.operations.save.status).toBe('succeeded');
    await userEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(await screen.findByRole('textbox', { name: /Finalidade/ })).toHaveValue('Preenchimento parcial');

    cleanup();
    setup();
    expect(await screen.findByRole('textbox', { name: /Finalidade/ })).toHaveValue('Preenchimento parcial');
  });
  it('permite continuar e salvar mesmo com campo obrigatório vazio', async () => {
    const api = existingBackend(); vi.stubGlobal('fetch', api.fetcher); setup();
    await userEvent.clear(await screen.findByRole('textbox', { name: /Finalidade/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Próximo item' }));
    expect(await screen.findByRole('radio', { name: 'Confirmado' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(await screen.findByRole('heading', { name: 'Projeto de pesquisa' })).toBeInTheDocument();
    expect(api.getSession().section_data._assistant_step).toBe('project');
    await userEvent.click(screen.getByRole('button', { name: 'Próxima seção' }));
    await userEvent.click(screen.getByRole('button', { name: 'Revisão' }));
    expect(await screen.findByText('Campos em branco')).toBeInTheDocument();
    const questionnaireCard = screen.getByText('Campos em branco').closest('.MuiCard-root');
    expect(questionnaireCard).not.toBeNull();
    expect(within(questionnaireCard as HTMLElement).getByText('Identificação · Finalidade')).toBeInTheDocument();
    expect(within(questionnaireCard as HTMLElement).getAllByText('Obrigatório').length).toBeGreaterThan(0);
  });
  it('permite voltar e reabrir qualquer etapa já alcançada no stepper', async () => {
    const api = projectBackend({
      form: questionnaire,
      session: projectSession({ section_data: {
        _assistant_step: 'review',
        background: 'Projeto preservado',
        _questionnaire: { questionnaire_id: 7, sections: { identification: { purpose: 'Texto inicial' } } },
      } }),
    });
    vi.stubGlobal('fetch', api.fetcher);
    setup();

    expect(await screen.findByRole('heading', { name: 'Revisão' })).toBeInTheDocument();
    const stepper = screen.getByRole('tablist', { name: 'Etapas do projeto' });
    const writingStep = within(stepper).getByRole('tab', { name: /Projeto de pesquisa/ });
    const reviewStep = within(stepper).getByRole('tab', { name: /Revisão/ });
    const engineeringStep = within(stepper).getByRole('tab', { name: /Engenharia de dados/ });

    expect(writingStep).toBeEnabled();
    expect(reviewStep).toBeEnabled();
    expect(engineeringStep).toBeDisabled();
    await userEvent.click(writingStep);
    expect(await screen.findByRole('heading', { name: 'Projeto de pesquisa' })).toBeInTheDocument();
    await userEvent.click(reviewStep);
    expect(await screen.findByRole('heading', { name: 'Revisão' })).toBeInTheDocument();
  });
  it('permanece no item atual e exibe o erro do Redux quando o salvamento falha', async () => {
    const api = existingBackend('Não foi possível salvar'); vi.stubGlobal('fetch', api.fetcher); const store = setup();
    const input = await screen.findByRole('textbox', { name: /Finalidade/ });
    await userEvent.type(input, ' alterado');
    await userEvent.click(screen.getByRole('button', { name: 'Próximo item' }));
    expect(await screen.findByText('Não foi possível salvar')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /Finalidade/ })).toHaveValue('Texto inicial alterado');
    expect(screen.queryByRole('radio', { name: 'Confirmado' })).not.toBeInTheDocument();
    expect(store.getState().projects.operations.save).toMatchObject({ status: 'failed', error: { status: 503 } });
  });
  it('cria uma única sessão no primeiro avanço e salva o texto escrito nas próximas etapas', async () => {
    const api = projectBackend(); vi.stubGlobal('fetch', api.fetcher); const store = setup('/assistente/novo/projetos/novo');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Continuar' })).toBeEnabled());
    await userEvent.type(screen.getByRole('textbox', { name: /Título do projeto/ }), 'Pesquisa piloto');
    expect(api.fetcher.mock.calls.filter(([url, options]) => url.endsWith('/projects') && options?.method === 'POST')).toHaveLength(0);
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    await userEvent.type(await screen.findByRole('textbox', { name: 'Escreva ou edite esta seção' }), 'Texto da pesquisa');
    await userEvent.click(screen.getByRole('button', { name: 'Próxima seção' }));
    await waitFor(() => expect(store.getState().projects.selected?.section_data.background).toBe('Texto da pesquisa'));
    await userEvent.click(screen.getByRole('button', { name: 'Revisão' }));
    expect(await screen.findByRole('heading', { name: 'Revisão' })).toBeInTheDocument();
    expect(store.getState().projects.selected?.section_data.background).toBe('Texto da pesquisa');
    expect(api.fetcher.mock.calls.filter(([url, options]) => url.endsWith('/projects') && options?.method === 'POST')).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'Executar lista de verificação' }));
    expect(await screen.findByRole('region', { name: 'Resultado da verificação' })).toBeInTheDocument();
  });
  it('importa texto, avança ao formulário e Redux conserva os dados para a etapa 3', async () => {
    const api = projectBackend({ form: FIAR_QUESTIONNAIRE }); vi.stubGlobal('fetch', api.fetcher); const store = setup('/assistente/novo/projetos/novo');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Continuar' })).toBeEnabled());
    await userEvent.type(screen.getByRole('textbox', { name: /Título do projeto/ }), 'Pesquisa piloto');
    await userEvent.click(screen.getByRole('tab', { name: 'Importar texto' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Texto completo do projeto' }), 'Resumo');
    await userEvent.click(screen.getByRole('button', { name: 'Importar e continuar' }));
    expect(await screen.findByRole('heading', { name: 'Formulário FIAR' })).toBeInTheDocument();
    expect(api.getSession().section_data.background).toBe('Texto importado: Resumo');
    expect(store.getState().projects.selected?.section_data.background).toBe('Texto importado: Resumo');
    expect(api.fetcher.mock.calls.filter(([url]) => url.endsWith('/import-text'))).toHaveLength(1);
  });
  it('preenche os dados automáticos do modelo FIAR ao abrir um projeto salvo', async () => {
    const api = projectBackend({
      form: FIAR_QUESTIONNAIRE,
      session: projectSession({
        title: 'Projeto restaurado',
        created_at: '2026-01-02T00:00:00Z',
        updated_at: '2026-03-04T00:00:00Z',
        section_data: { _assistant_step: 'questionnaire', _questionnaire: { questionnaire_id: FIAR_QUESTIONNAIRE.id, sections: {} } },
      }),
    });
    vi.stubGlobal('fetch', api.fetcher);
    setup();

    expect(await screen.findByRole('textbox', { name: 'Nome do projeto' })).toHaveValue('Projeto restaurado');
    expect(screen.getByRole('textbox', { name: 'Data de abertura' })).toHaveValue('02/01/2026');
    expect(screen.getByRole('textbox', { name: 'Última atualização' })).toHaveValue('04/03/2026');
    expect(screen.getByRole('textbox', { name: 'Atualizado por' })).toHaveValue('Pesquisadora Teste');
  });
  it('não cria sessão com título vazio e exige texto antes de importar', async () => {
    const api = projectBackend(); vi.stubGlobal('fetch', api.fetcher); setup('/assistente/novo/projetos/novo');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Continuar' })).toBeEnabled());
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(await screen.findByText('Informe o título do projeto.')).toBeInTheDocument();
    await userEvent.type(screen.getByRole('textbox', { name: /Título do projeto/ }), 'Pesquisa piloto');
    await userEvent.click(screen.getByRole('tab', { name: 'Importar texto' }));
    await userEvent.click(screen.getByRole('button', { name: 'Importar e continuar' }));
    expect(await screen.findByText('Informe o texto do projeto.')).toBeInTheDocument();
    expect(api.fetcher.mock.calls.filter(([url, options]) => url.endsWith('/projects') && options?.method === 'POST')).toHaveLength(0);
  });
  it('preserva texto e sessão após falha de importação e permite tentar novamente', async () => {
    const api = projectBackend({ importError: 'Importação indisponível' }); vi.stubGlobal('fetch', api.fetcher); setup('/assistente/novo/projetos/novo');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Continuar' })).toBeEnabled());
    await userEvent.type(screen.getByRole('textbox', { name: /Título do projeto/ }), 'Pesquisa piloto');
    await userEvent.click(screen.getByRole('tab', { name: 'Importar texto' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Texto completo do projeto' }), 'Resumo');
    await userEvent.click(screen.getByRole('button', { name: 'Importar e continuar' }));
    expect(await screen.findByText('Importação indisponível')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Texto completo do projeto' })).toHaveValue('Resumo');
    await userEvent.click(screen.getByRole('button', { name: 'Importar e continuar' }));
    await waitFor(() => expect(api.fetcher.mock.calls.filter(([url]) => url.endsWith('/import-text'))).toHaveLength(2));
    expect(api.fetcher.mock.calls.filter(([url, options]) => url.endsWith('/projects') && options?.method === 'POST')).toHaveLength(1);
  });
  it('usa Sair na revisão sem disparar um novo salvamento', async () => {
    const api = projectBackend(); vi.stubGlobal('fetch', api.fetcher); setup('/assistente/novo/projetos/novo');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Continuar' })).toBeEnabled());
    await userEvent.type(screen.getByRole('textbox', { name: /Título do projeto/ }), 'Projeto de teste');
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(await screen.findByRole('textbox', { name: 'Escreva ou edite esta seção' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Próxima seção' }));
    await userEvent.click(screen.getByRole('button', { name: 'Revisão' }));
    expect(await screen.findByRole('heading', { name: 'Revisão' })).toBeInTheDocument();
    const footer = document.querySelector('.step-navigation') as HTMLElement;
    expect(within(footer).queryByRole('button', { name: 'Salvar e sair' })).not.toBeInTheDocument();
    const saves = api.fetcher.mock.calls.filter(([url]) => url.endsWith('/save-draft')).length;
    await userEvent.click(within(footer).getByRole('button', { name: 'Sair' }));
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Revisão' })).not.toBeInTheDocument());
    expect(api.fetcher.mock.calls.filter(([url]) => url.endsWith('/save-draft'))).toHaveLength(saves);
  });
});
