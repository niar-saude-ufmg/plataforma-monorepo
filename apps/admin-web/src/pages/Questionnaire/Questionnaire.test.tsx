import { configureStore } from '@reduxjs/toolkit';
import { NiarProvider } from '@niar/ui';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildQuestionnaire, questionnaireList } from '../../test-utils/questionnaire';

const service = vi.hoisted(() => ({
  listQuestionnaires: vi.fn(), getQuestionnaire: vi.fn(), createQuestionnaire: vi.fn(),
  updateQuestionnaire: vi.fn(), publishQuestionnaire: vi.fn(),
}));
vi.mock('../../services/questionnaires/questionnaires.service', () => service);
import reducer from '../../store/questionnaires/questionnaires.slice';
import { Questionnaire } from './Questionnaire';

const base = '/admin/administrador/configuracoes/artefatos-fiar';
const definition = {
  key: 'entrada', title: 'Entrada publicada', version: 2, use_in_project: true,
  sections: [{ id: 'identificacao', title: 'Identificação', questions: [
    { id: 'objetivo', type: 'textarea' as const, label: 'Qual é o objetivo?', required: true },
  ] }],
};
const source = (publishedAt: string | null = null) => buildQuestionnaire({
  id: 12, version: 2, useInProject: true, isActive: Boolean(publishedAt), publishedAt, definitionJson: definition,
});

function show(path: string) {
  const store = configureStore({ reducer: { questionnaires: reducer } });
  render(<NiarProvider><Provider store={store}><MemoryRouter initialEntries={[path]}><Routes>
    <Route path={base} element={<Outlet />}>
      <Route index element={<p>Lista de artefatos</p>} />
      <Route path="novo" element={<Questionnaire />} />
      <Route path="editar/:id" element={<Questionnaire />} />
    </Route>
  </Routes></MemoryRouter></Provider></NiarProvider>);
  return store;
}

afterEach(cleanup);
beforeEach(() => {
  vi.resetAllMocks();
  service.listQuestionnaires.mockResolvedValue(questionnaireList([]));
});

describe('Questionnaire — Pessoa A', () => {
  it('carrega o rascunho pela URL e envia PATCH sem identificação ou versão', async () => {
    const draft = source();
    service.getQuestionnaire.mockResolvedValue(draft);
    service.updateQuestionnaire.mockResolvedValue(draft);
    show(`${base}/editar/12`);
    expect(await screen.findByRole('heading', { name: 'Editar artefato FIAR' })).toBeInTheDocument();
    expect(screen.getByLabelText('Nome do artefato')).toBeDisabled();
    expect(screen.getByLabelText('Chave do artefato')).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    await waitFor(() => expect(service.updateQuestionnaire).toHaveBeenCalledWith(12, {
      sections: definition.sections,
      use_in_project: true,
      information: null,
    }));
    expect(screen.getByText('Lista de artefatos')).toBeInTheDocument();
  });

  it('carrega a origem e cria nova versão por POST sem incrementar ou enviar version', async () => {
    const published = source('2026-12-01T10:00:00Z');
    service.getQuestionnaire.mockResolvedValue(published);
    service.createQuestionnaire.mockResolvedValue({ ...published, id: 13, version: 3, publishedAt: null, isActive: false });
    show(`${base}/novo?origem=12`);
    expect(await screen.findByRole('heading', { name: 'Criar nova versão do artefato FIAR' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Criar nova versão' }));
    await waitFor(() => expect(service.createQuestionnaire).toHaveBeenCalled());
    const payload = service.createQuestionnaire.mock.calls[0][0];
    expect(payload).toMatchObject({ key: 'entrada', title: 'Entrada publicada', sections: definition.sections });
    expect(payload).not.toHaveProperty('version');
    expect(screen.getByText('Lista de artefatos')).toBeInTheDocument();
  });

  it('preserva os dados locais e mostra o erro específico quando a gravação falha', async () => {
    const draft = source();
    service.getQuestionnaire.mockResolvedValue(draft);
    service.updateQuestionnaire.mockRejectedValue({ status: 409, message: 'O rascunho foi publicado por outra pessoa.' });
    show(`${base}/editar/12`);
    await screen.findByRole('heading', { name: 'Editar artefato FIAR' });
    const checkbox = screen.getByRole('checkbox', { name: 'Usar como formulário na construção do projeto' });
    await userEvent.click(checkbox);
    expect(checkbox).not.toBeChecked();
    await userEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(await screen.findByText('O rascunho foi publicado por outra pessoa.')).toBeInTheDocument();
    expect(checkbox).not.toBeChecked();
    expect(screen.getByRole('heading', { name: 'Editar artefato FIAR' })).toBeInTheDocument();
  });

  it('bloqueia edição direta de versão publicada', async () => {
    service.getQuestionnaire.mockResolvedValue(source('2026-12-01T10:00:00Z'));
    show(`${base}/editar/12`);
    expect(await screen.findByText('Versões publicadas são imutáveis. Crie uma nova versão para alterar este artefato.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Salvar alterações' })).not.toBeInTheDocument();
  });
});

