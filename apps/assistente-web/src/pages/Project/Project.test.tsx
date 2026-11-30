import { configureStore } from '@reduxjs/toolkit';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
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
function backend(failFirstSave = false) {
  let record: WizardSession = { id: 12, wizard_type: 'project_doc', current_step: 'start', title: 'Pesquisa piloto', dataset_id: null, linked_project_id: null,
    section_data: { _assistant_step: 'questionnaire', _project_form_enabled: true, background: 'Projeto preservado', _questionnaire: { questionnaire_id: 7, sections: { identification: { purpose: 'Texto inicial' } } } },
    script_content: '', validation_result: {}, quality_checklist: {}, llm_model_used: '', created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z', messages: [] };
  const saved: Record<string, unknown>[] = [];
  const fetcher = vi.fn().mockImplementation((url: string, options?: RequestInit) => {
    if (url.endsWith('/12/questionnaire')) return Promise.resolve(Response.json(questionnaire));
    if (url.endsWith('/12/save-draft')) {
      const data = JSON.parse(String(options?.body)); saved.push(data);
      if (failFirstSave && saved.length === 1) return Promise.resolve(Response.json({ detail: 'Falha ao salvar' }, { status: 503 }));
      record = { ...record, title: data.title ?? record.title, section_data: { ...record.section_data, ...data.section_data } };
    }
    return Promise.resolve(Response.json(record));
  });
  return { fetcher, saved };
}
function setup() {
  return render(<Provider store={configureStore({ reducer: rootReducer })}><MemoryRouter initialEntries={['/assistente/novo/projetos/12']}><Routes><Route path="/assistente/novo/*" element={<AssistantRoutes />} /></Routes></MemoryRouter></Provider>);
}
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
describe('Formulário vinculado ao rascunho', () => {
  it('retoma a versão original desativada, salva parcialmente e reabre as respostas', async () => {
    const api = backend(); vi.stubGlobal('fetch', api.fetcher);
    const view = setup();
    const input = await screen.findByRole('textbox', { name: /Finalidade/ });
    expect(input).toHaveValue('Texto inicial');
    expect(screen.getByRole('heading', { name: 'Modelo vinculado' })).toBeInTheDocument();
    expect(api.fetcher.mock.calls.every(([url]) => !String(url).endsWith('/questionnaire/active'))).toBe(true);
    await userEvent.clear(input); await userEvent.click(input); await userEvent.paste('Preenchimento parcial');
    await userEvent.click(screen.getByRole('button', { name: 'Próximo item' }));
    expect(await screen.findByRole('radio', { name: 'Confirmado' })).toBeInTheDocument();
    expect(api.saved[0]).toMatchObject({ section_data: { _questionnaire: { questionnaire_id: 7, sections: { identification: { purpose: 'Preenchimento parcial' } } } } });
    expect(api.saved[0]).not.toHaveProperty('current_step');
    await userEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(await screen.findByRole('textbox', { name: /Finalidade/ })).toHaveValue('Preenchimento parcial');
    view.unmount(); setup();
    expect(await screen.findByRole('textbox', { name: /Finalidade/ })).toHaveValue('Preenchimento parcial');
    await userEvent.click(screen.getByRole('button', { name: 'Próximo item' }));
    expect(await screen.findByRole('radio', { name: 'Confirmado' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Salvar e sair' })).not.toBeInTheDocument();
  });
  it('mantém a edição quando o salvamento falha e permite repetir a mesma tentativa', async () => {
    const api = backend(true); vi.stubGlobal('fetch', api.fetcher); setup();
    const input = await screen.findByRole('textbox', { name: /Finalidade/ });
    await userEvent.clear(input); await userEvent.click(input); await userEvent.paste('Não perder este texto');
    await userEvent.click(screen.getByRole('button', { name: 'Próximo item' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Falha ao salvar');
    expect(screen.getByRole('textbox', { name: /Finalidade/ })).toHaveValue('Não perder este texto');
    await userEvent.click(screen.getByRole('button', { name: 'Próximo item' }));
    await waitFor(() => expect(api.saved).toHaveLength(2));
    expect(await screen.findByRole('radio', { name: 'Confirmado' })).toBeInTheDocument();
    expect(api.saved[1]).toEqual(api.saved[0]);
  });
});
