import { configureStore } from '@reduxjs/toolkit';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ProjectQuestionnaireResponse } from '@niar/contracts';
import type { WizardSession } from '../../types/assistant.types';
import { rootReducer } from '../../store';
import { AssistantRoutes } from '../../routes/AssistantRoutes';

vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ user: { id: 1, role: 'researcher' }, loading: false, logout: vi.fn() }) }));
const questionnaire: ProjectQuestionnaireResponse = {
  id: 7, key: 'custom_form', version: 1, title: 'Modelo vinculado', is_active: false,
  use_in_project: true, published_at: '2026-01-01T00:00:00Z', definition_json: {
    key: 'custom_form', version: 1, title: 'Modelo vinculado', sections: [
      { id: 'identification', title: 'Identificação', questions: [{ id: 'purpose', type: 'textarea', label: 'Finalidade', required: true }] },
      { id: 'confirmation', title: 'Confirmação', questions: [{ id: 'confirmation_field', type: 'radio', label: 'Confirmar', required: false, options: [{ id: 'yes', value: 'Confirmado' }] }] },
    ],
  },
};
function backend() {
  const record: WizardSession = { id: 12, wizard_type: 'project_doc', current_step: 'start', title: 'Pesquisa piloto', dataset_id: null, linked_project_id: null,
    section_data: { _assistant_step: 'questionnaire', _project_form_enabled: true, background: 'Projeto preservado', _questionnaire: { questionnaire_id: 7, sections: { identification: { purpose: 'Texto inicial' } } } },
    script_content: '', validation_result: {}, quality_checklist: {}, llm_model_used: '', created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z', messages: [] };
  const fetcher = vi.fn().mockImplementation((url: string, _options?: RequestInit) => Promise.resolve(Response.json(url.endsWith('/12/questionnaire') ? questionnaire : record)));
  return { fetcher };
}

function setup() {
  return render(<Provider store={configureStore({ reducer: rootReducer })}><MemoryRouter initialEntries={['/assistente/novo/projetos/12']}><Routes><Route path="/assistente/novo/*" element={<AssistantRoutes />} /></Routes></MemoryRouter></Provider>);
}
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
describe('Prévia local do formulário', () => {
  it('mantém as alterações ao navegar entre itens sem persistir no backend', async () => {
    const api = backend(); vi.stubGlobal('fetch', api.fetcher); setup();
    const input = await screen.findByRole('textbox', { name: /Finalidade/ });
    expect(input).toHaveValue('Texto inicial');
    await userEvent.clear(input); await userEvent.click(input); await userEvent.paste('Preenchimento parcial');
    await userEvent.click(screen.getByRole('button', { name: 'Próximo item' }));
    expect(await screen.findByRole('radio', { name: 'Confirmado' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(await screen.findByRole('textbox', { name: /Finalidade/ })).toHaveValue('Preenchimento parcial');
    expect(api.fetcher.mock.calls.every(([, options]) => !options?.method || options.method === 'GET')).toBe(true);
  });
  it('permite continuar mesmo com campo obrigatório vazio nesta fase de construção das telas', async () => {
    const api = backend(); vi.stubGlobal('fetch', api.fetcher); setup();
    const input = await screen.findByRole('textbox', { name: /Finalidade/ });
    await userEvent.clear(input);
    await userEvent.click(screen.getByRole('button', { name: 'Próximo item' }));
    expect(await screen.findByRole('radio', { name: 'Confirmado' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Salvar e continuar' }));
    expect(await screen.findByRole('heading', { name: 'Projeto de pesquisa' })).toBeInTheDocument();
    expect(api.fetcher).toHaveBeenCalledTimes(2);
  });
});

describe('Etapas de início e revisão na prévia', () => {
  function startFlow() {
    const fetcher = vi.fn().mockImplementation(() => Promise.resolve(Response.json(null)));
    vi.stubGlobal('fetch', fetcher);
    render(<Provider store={configureStore({ reducer: rootReducer })}><MemoryRouter initialEntries={['/assistente/novo/projetos/novo']}><Routes><Route path="/assistente/novo/*" element={<AssistantRoutes />} /></Routes></MemoryRouter></Provider>);
    return fetcher;
  }

  it('preserva título e texto importado ao navegar entre etapas, sem persistir nada', async () => {
    const fetcher = startFlow();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Continuar' })).toBeEnabled());

    await userEvent.type(screen.getByRole('textbox', { name: /Título do projeto/ }), 'Pesquisa piloto');
    await userEvent.click(screen.getByRole('tab', { name: 'Importar texto' }));
    await userEvent.click(screen.getByRole('textbox', { name: /Texto completo do projeto/ }));
    await userEvent.paste('Resumo do projeto colado pelo pesquisador.');

    await userEvent.click(screen.getByRole('button', { name: 'Importar e continuar' }));
    expect(await screen.findByRole('heading', { name: 'Projeto de pesquisa' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Voltar' }));

    expect(await screen.findByRole('heading', { name: 'Início' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /Título do projeto/ })).toHaveValue('Pesquisa piloto');
    expect(screen.getByRole('textbox', { name: /Texto completo do projeto/ })).toHaveValue('Resumo do projeto colado pelo pesquisador.');
    expect(fetcher.mock.calls.every(([, options]) => !options?.method || options.method === 'GET')).toBe(true);
  });

  it('usa Sair na revisão, sem prometer salvamento, e verifica o texto importado', async () => {
    startFlow();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Continuar' })).toBeEnabled());
    await userEvent.click(screen.getByRole('tab', { name: 'Importar texto' }));
    await userEvent.click(screen.getByRole('textbox', { name: /Texto completo do projeto/ }));
    await userEvent.paste('Resumo do projeto colado pelo pesquisador.');

    await userEvent.click(within(screen.getByRole('tablist', { name: 'Etapas do projeto' })).getByRole('tab', { name: /Revisão/ }));
    expect(await screen.findByRole('heading', { name: 'Revisão' })).toBeInTheDocument();
    const footer = document.querySelector('.step-navigation') as HTMLElement;
    expect(within(footer).getByRole('button', { name: 'Sair' })).toBeInTheDocument();
    expect(within(footer).queryByRole('button', { name: 'Salvar e sair' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Executar lista de verificação' }));
    expect(await screen.findByRole('region', { name: 'Resultado da verificação' })).toBeInTheDocument();
  });

  it('bloqueia a verificação quando o projeto ainda não tem conteúdo', async () => {
    startFlow();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Continuar' })).toBeEnabled());
    await userEvent.click(within(screen.getByRole('tablist', { name: 'Etapas do projeto' })).getByRole('tab', { name: /Revisão/ }));

    await userEvent.click(await screen.findByRole('button', { name: 'Executar lista de verificação' }));
    expect(screen.getByText('Não foi possível executar a verificação.')).toBeInTheDocument();
  });
});
