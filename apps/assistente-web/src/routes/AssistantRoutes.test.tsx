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
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar projeto' }));
    expect(screen.getByRole('heading', { name: 'Novo projeto' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Início' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Esta etapa está em desenvolvimento.');
    await userEvent.click(screen.getByRole('button', { name: 'Próximo' }));
    expect(screen.getByRole('heading', { name: 'Formulário FIAR' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(screen.getByRole('heading', { name: 'Início' })).toBeInTheDocument();
    await userEvent.click(within(screen.getByRole('tablist', { name: 'Etapas do projeto' })).getByRole('tab', { name: /Engenharia de dados/ }));
    expect(screen.getByRole('heading', { name: 'Engenharia de dados' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Próximo' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(screen.getByRole('heading', { name: 'Revisão' })).toBeInTheDocument();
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
    expect(within(rows[1]).getByRole('link', { name: 'Acompanhar na Plataforma' })).toHaveAttribute('href', '/admin/pesquisador/projetos');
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
