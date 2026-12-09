import { configureStore } from '@reduxjs/toolkit';
import { cleanup, render, screen, within } from '@testing-library/react';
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

it('preserva a engenharia ao sair da etapa principal e voltar sem mutações', async () => {
  const api = backend(); vi.stubGlobal('fetch', api.fetcher); setup();
  await screen.findByRole('textbox', { name: /Finalidade/ });
  const projectSteps = screen.getByRole('tablist', { name: 'Etapas do projeto' });
  await userEvent.click(within(projectSteps).getByRole('tab', { name: /Engenharia de dados/ }));
  await userEvent.click(screen.getByRole('tab', { name: 'Script' }));
  await userEvent.type(screen.getByRole('textbox', { name: 'Código Python' }), 'print(42)');
  await userEvent.click(within(projectSteps).getByRole('tab', { name: /Projeto de pesquisa/ }));
  await userEvent.click(within(projectSteps).getByRole('tab', { name: /Engenharia de dados/ }));
  expect(screen.getByRole('textbox', { name: 'Código Python' })).toHaveValue('print(42)');
  expect(api.fetcher.mock.calls.every(([, options]) => !options?.method || options.method === 'GET')).toBe(true);
});
