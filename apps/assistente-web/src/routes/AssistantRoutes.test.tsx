import { configureStore } from '@reduxjs/toolkit';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AssistantRoutes } from './AssistantRoutes';
import { rootReducer } from '../store';
import type { ProjectSubmission, WizardSession } from '../types/assistant.types';

const auth = vi.hoisted(() => ({ user: { id: 1, role: 'researcher', full_name: 'Pesquisador' } as { id: number; role: string; full_name: string } | null, loading: false, logout: vi.fn() }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => auth }));

function activeForm() {
  return { id: 12, key: 'entrada', version: 2, title: 'Formulário de entrada',
    is_active: true, use_in_project: true, published_at: '2026-11-30T10:00:00Z',
    definition_json: { key: 'entrada', version: 2, title: 'Formulário de entrada', sections: [{ id: 'a', title: 'Identificação', questions: [] }] } };
}
function projectFlowFetch(form: ReturnType<typeof activeForm> | null) {
  const project: WizardSession = { ...session(12), title: 'Pesquisa piloto', section_data: {
    _assistant_step: form ? 'questionnaire' : 'project', _project_form_enabled: form !== null,
    ...(form ? { _questionnaire: { questionnaire_id: form.id, sections: {} } } : {}),
  } };
  return vi.fn().mockImplementation((url: string, options?: RequestInit) => {
    if (url.endsWith('/questionnaire/active') || url.endsWith('/12/questionnaire')) return Promise.resolve(Response.json(form));
    if (url.endsWith('/12/save-draft') && options?.body) {
      const data = JSON.parse(String(options.body));
      project.section_data = { ...project.section_data, ...data.section_data };
    }
    return Promise.resolve(Response.json(project));
  });
}
function session(id: number, submission?: ProjectSubmission): WizardSession {
  return { id, wizard_type: 'project_doc', current_step: 'review', title: `Projeto ${id}`,
    dataset_id: null, linked_project_id: null, section_data: {}, script_content: '',
    validation_result: {}, quality_checklist: {}, llm_model_used: '',
    created_at: '2026-11-30T10:00:00Z', updated_at: '2026-11-30T12:00:00Z', messages: [], submission };
}
function submission(status = 'under_review', revision = false): ProjectSubmission {
  return { project_id: 10, project_version_id: 20, source_wizard_session_id: 2,
    version_number: 2, status, snapshot: {}, revision_request: revision ? { evaluation_id: 30, justification: 'Rever método', requested_at: null } : null };
}
function Location() { return <output aria-label="Destino">{useLocation().pathname}</output>; }
function setup(path = '/assistente/novo') {
  const store = configureStore({ reducer: rootReducer });
  return render(<Provider store={store}><MemoryRouter initialEntries={[path]}><Routes>
    <Route path="/assistente/novo/*" element={<AssistantRoutes />} />
    <Route path="*" element={<Location />} />
  </Routes></MemoryRouter></Provider>);
}
beforeEach(() => { auth.user = { id: 1, role: 'researcher', full_name: 'Pesquisador' }; auth.loading = false; auth.logout.mockReset(); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('Nova área do assistente', () => {
  it('protege acesso sem sessão', () => {
    auth.user = null; setup();
    expect(screen.getByLabelText('Destino')).toHaveTextContent('/login');
  });
  it('restringe a nova área ao pesquisador', () => {
    auth.user = { id: 1, role: 'admin', full_name: 'Gestor' }; setup();
    expect(screen.getByLabelText('Destino')).toHaveTextContent('/admin');
  });
  it('mostra o layout do DS, navega para informações e preserva a saída para a plataforma', async () => {
    setup();
    expect(screen.getByRole('heading', { name: 'Assistente de pesquisa' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Plataforma' })).toHaveAttribute('href', '/admin/pesquisador/home');
    expect(screen.queryByRole('tab', { name: 'Perfil' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Informações' }));
    expect(screen.getByRole('heading', { name: 'Sobre o NIAR-Saúde' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Sair' }));
    expect(auth.logout).toHaveBeenCalledOnce();
    expect(screen.getByLabelText('Destino')).toHaveTextContent('/login');
  });
  it('abre o esqueleto, permite avançar, voltar e selecionar etapas sem sair para o editor antigo', async () => {
    vi.stubGlobal('fetch', projectFlowFetch(activeForm()));
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar projeto' }));
    expect(screen.getByRole('heading', { name: 'Novo projeto' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Início' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Próximo' })).toBeEnabled());
    await userEvent.type(screen.getByRole('textbox', { name: /Título do projeto/ }), 'Pesquisa piloto');
    await userEvent.click(screen.getByRole('button', { name: 'Próximo' }));
    expect(await screen.findByRole('heading', { name: 'Formulário de entrada' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(await screen.findByRole('heading', { name: 'Início' })).toBeInTheDocument();
    await userEvent.click(within(screen.getByRole('tablist', { name: 'Etapas do projeto' })).getByRole('tab', { name: /Engenharia de dados/ }));
    expect(await screen.findByRole('heading', { name: 'Engenharia de dados' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeEnabled();
    expect(screen.getByRole('heading', { name: 'Selecionar conjunto de dados' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(await screen.findByRole('heading', { name: 'Revisão' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Revisar formulário' }));
    expect(await screen.findByRole('heading', { name: 'Formulário de entrada' })).toBeInTheDocument();
  });
  it.each([
    ['inexistente', null],
    ['inativo', { ...activeForm(), is_active: false }],
    ['fora do fluxo do projeto', { ...activeForm(), use_in_project: false }],
    ['não publicado', { ...activeForm(), published_at: null }],
  ])('omite o formulário %s e avança diretamente para o projeto', async (_label, form) => {
    vi.stubGlobal('fetch', vi.fn().mockImplementation((url: string, options?: RequestInit) => url.endsWith('/questionnaire/active') ? Promise.resolve(Response.json(form)) : projectFlowFetch(null)(url, options)));
    setup('/assistente/novo/projetos/novo');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Próximo' })).toBeEnabled());
    const stepper = screen.getByRole('tablist', { name: 'Etapas do projeto' });
    expect(within(stepper).getAllByRole('tab')).toHaveLength(4);
    expect(within(stepper).queryByRole('tab', { name: /Formulário FIAR/ })).not.toBeInTheDocument();
    await userEvent.type(screen.getByRole('textbox', { name: /Título do projeto/ }), 'Pesquisa piloto');
    await userEvent.click(screen.getByRole('button', { name: 'Próximo' }));
    expect(await screen.findByRole('heading', { name: 'Projeto de pesquisa' })).toBeInTheDocument();
    await userEvent.click(within(screen.getByRole('tablist', { name: 'Etapas do projeto' })).getByRole('tab', { name: /Revisão/ }));
    expect(await screen.findByRole('heading', { name: 'Revisão' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Revisar formulário' })).not.toBeInTheDocument();
  });
  it('navega no esqueleto sem criar rascunho ou exigir modelo de seções ativo', async () => {
    const fetcher = vi.fn().mockImplementation(() => Promise.resolve(Response.json(null)));
    vi.stubGlobal('fetch', fetcher);
    setup('/assistente/novo/projetos/novo');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Próximo' })).toBeEnabled());
    expect(screen.queryByText('Prévia em desenvolvimento: navegação liberada, sem salvar rascunho.')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Próximo' }));
    expect(await screen.findByRole('heading', { name: 'Projeto de pesquisa' })).toBeInTheDocument();
    const stepper = screen.getByRole('tablist', { name: 'Etapas do projeto' });
    for (const label of ['Revisão', 'Engenharia de dados']) {
      await userEvent.click(within(stepper).getByRole('tab', { name: new RegExp(label) }));
      expect(await screen.findByRole('heading', { name: label })).toBeInTheDocument();
    }
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher).toHaveBeenCalledWith(expect.stringContaining('/questionnaire/active'), expect.objectContaining({ headers: expect.anything() }));
    expect(fetcher).not.toHaveBeenCalledWith(expect.stringContaining('/save-draft'), expect.anything());
  });
  it('consulta o formulário sem bloquear a navegação do esqueleto', async () => {
    let finish: (response: Response) => void = () => {};
    const fetcher = vi.fn().mockImplementation(() => new Promise<Response>((resolve) => { finish = resolve; }));
    vi.stubGlobal('fetch', fetcher);
    setup('/assistente/novo/projetos/novo');
    expect(screen.getByRole('button', { name: 'Próximo' })).toBeEnabled();
    finish(Response.json(activeForm()));
    const stepper = screen.getByRole('tablist', { name: 'Etapas do projeto' });
    expect(await within(stepper).findByRole('tab', { name: /Formulário FIAR/ })).toBeInTheDocument();
    expect(fetcher).toHaveBeenCalledWith(expect.stringContaining('/projects/questionnaire/active'), expect.objectContaining({ headers: expect.anything() }));
  });
  it('informa erro de consulta sem bloquear navegação e permite tentar novamente', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(Response.json({ detail: 'Não foi possível consultar o formulário' }, { status: 503 }))
      .mockResolvedValueOnce(Response.json(null)));
    setup('/assistente/novo/projetos/novo');
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível consultar o formulário');
    expect(screen.getByRole('button', { name: 'Próximo' })).toBeEnabled();
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Próximo' })).toBeEnabled());
    expect(within(screen.getByRole('tablist', { name: 'Etapas do projeto' })).queryByRole('tab', { name: /Formulário FIAR/ })).not.toBeInTheDocument();
  });
  it('integra o slice e diferencia rascunhos, submetidos, revisão permitida e bloqueada', async () => {
    const fetcher = vi.fn().mockResolvedValue(Response.json([
      session(1), session(2, submission()), session(3, submission('needs_changes', true)),
      session(4, submission('needs_changes')), session(5, submission('report_under_review')),
    ]));
    vi.stubGlobal('fetch', fetcher);
    setup('/assistente/novo/projetos');
    const table = await screen.findByRole('table', { name: 'Projetos do assistente' });
    const rows = within(table).getAllByRole('row').slice(1);
    expect(fetcher).toHaveBeenCalledWith(expect.stringContaining('/projects'), expect.anything());
    expect(within(rows[0]).getByText('Rascunho')).toBeInTheDocument();
    expect(within(rows[0]).getByText('—')).toBeInTheDocument();
    expect(within(rows[0]).getByRole('button', { name: 'Continuar' })).toBeInTheDocument();
    expect(within(rows[1]).getByText('2')).toBeInTheDocument();
    expect(within(rows[1]).getByRole('link', { name: 'Acompanhar' })).toHaveAttribute('href', '/admin/pesquisador/projetos');
    expect(within(rows[2]).getByRole('button', { name: 'Editar' })).toBeInTheDocument();
    expect(within(rows[3]).queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument();
    expect(within(rows[4]).getByText('Relatório em avaliação')).toBeInTheDocument();
    expect(within(table).queryByRole('columnheader', { name: 'Etapa atual' })).not.toBeInTheDocument();
    await userEvent.click(within(rows[2]).getByRole('button', { name: 'Editar' }));
    expect(screen.getByLabelText('Destino')).toHaveTextContent('/assistente/projects/3');
  });
  it('permite recuperar erro e iniciar projeto na lista vazia', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(Response.json({ detail: 'API indisponível' }, { status: 503 }))
      .mockResolvedValueOnce(Response.json([]));
    vi.stubGlobal('fetch', fetcher);
    setup('/assistente/novo/projetos');
    expect(await screen.findByRole('alert')).toHaveTextContent('API indisponível');
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByText('Nenhum projeto por enquanto')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Novo projeto' })).toBeInTheDocument();
    await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(2));
  });
  it('mostra carregamento enquanto aguarda a API', async () => {
    let finish: (response: Response) => void = () => {};
    vi.stubGlobal('fetch', vi.fn().mockImplementation(() => new Promise<Response>((resolve) => { finish = resolve; })));
    setup('/assistente/novo/projetos');
    expect(screen.queryByText('Nenhum projeto por enquanto')).not.toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    finish(Response.json([]));
    expect(await screen.findByText('Nenhum projeto por enquanto')).toBeInTheDocument();
  });
});
