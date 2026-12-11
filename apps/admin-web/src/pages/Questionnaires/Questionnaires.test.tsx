import { configureStore } from '@reduxjs/toolkit';
import { NiarProvider } from '@niar/ui';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildQuestionnaire, questionnaireList } from '../../test-utils/questionnaire';
const service = vi.hoisted(() => ({ listQuestionnaires: vi.fn(), publishQuestionnaire: vi.fn() }));
vi.mock('../../services/questionnaires/questionnaires.service', () => service);
import reducer from '../../store/questionnaires/questionnaires.slice';
import { Questionnaires } from './Questionnaires';

const records = () => [buildQuestionnaire(), buildQuestionnaire({ id: 2, key: 'data_card', title: 'Data Card', publishedAt: null, isActive: false, useInProject: false }), buildQuestionnaire({ id: 3, title: 'Entrada anterior', isActive: false })];
function Destination() { const location = useLocation(); return <output>{location.pathname}{location.search}</output>; }
const base = '/admin/administrador/configuracoes/artefatos-fiar';
function show() {
  const store = configureStore({ reducer: { questionnaires: reducer } });
  render(<NiarProvider><Provider store={store}><MemoryRouter initialEntries={[base]}><Routes>
    <Route path={base} element={<Outlet />}><Route index element={<Questionnaires />} /><Route path="novo" element={<Destination />} /><Route path="editar/:id" element={<Destination />} /><Route path="visualizar/:id" element={<Destination />} /></Route>
  </Routes></MemoryRouter></Provider></NiarProvider>);
  return store;
}
afterEach(cleanup);
beforeEach(() => { vi.resetAllMocks(); service.listQuestionnaires.mockResolvedValue(questionnaireList(records())); });

describe('Questionnaires', () => {
  it('mostra descrição, colunas, situação e ações conforme publicação', async () => {
    show();
    const table = await screen.findByRole('table', { name: 'Lista de artefatos FIAR' });
    expect(screen.getByText('Cadastre os modelos FIAR. Cada artefato possui versões e publicação independentes.')).toBeInTheDocument();
    expect(within(table).getAllByRole('columnheader').map((node) => node.textContent)).toEqual(['Questionário', 'Versão', 'Status', 'Situação', 'Atualizado', 'Ações']);
    const active = screen.getByText('Entrada publicada').closest('tr')!;
    const draft = screen.getByText('Data Card').closest('tr')!;
    const old = screen.getByText('Entrada anterior').closest('tr')!;
    expect(within(active).getByText('Em uso no projeto')).toBeInTheDocument();
    expect(within(draft).getByText('Disponível para script e IA')).toBeInTheDocument();
    expect(within(draft).getByRole('button', { name: 'Publicar' })).toBeInTheDocument();
    expect(within(active).queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument();
    expect(within(old).queryByRole('button', { name: 'Publicar' })).not.toBeInTheDocument();
    expect(within(old).getByRole('button', { name: 'Nova versão' })).toBeInTheDocument();
    expect(within(old).getByText('Inativo')).toBeInTheDocument();
  });
  it.each([['Visualizar', 'Entrada publicada', '/visualizar/1'], ['Editar', 'Data Card', '/editar/2'], ['Nova versão', 'Entrada anterior', '/novo?origem=3']])('navega pela ação %s sem salvar ou criar versões', async (action, title, destination) => {
    const store = show(); await screen.findByText(title);
    await userEvent.click(within(screen.getByText(title).closest('tr')!).getByRole('button', { name: action }));
    expect(screen.getByText(base + destination)).toBeInTheDocument();
    expect(store.getState().questionnaires.selected?.title).toBe(title);
    expect(service.publishQuestionnaire).not.toHaveBeenCalled();
  });
  it('solicita confirmação, publica e atualiza a lista completa', async () => {
    const rows = records();
    service.publishQuestionnaire.mockResolvedValue({ ...rows[1], publishedAt: '2026-12-03', isActive: true });
    show(); await screen.findByText('Data Card');
    await userEvent.click(within(screen.getByText('Data Card').closest('tr')!).getByRole('button', { name: 'Publicar' }));
    const dialog = screen.getByRole('dialog', { name: 'Publicar artefato FIAR' });
    expect(service.publishQuestionnaire).not.toHaveBeenCalled();
    service.listQuestionnaires.mockResolvedValue(questionnaireList([rows[0], { ...rows[1], publishedAt: '2026-12-03', isActive: true }, rows[2]]));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Publicar' }));
    await waitFor(() => expect(service.publishQuestionnaire).toHaveBeenCalledWith(2));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(service.listQuestionnaires).toHaveBeenCalledTimes(2);
    expect(within(screen.getByText('Data Card').closest('tr')!).queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument();
  });
  it('mantém a confirmação e apresenta a mensagem específica de conflito', async () => {
    service.publishQuestionnaire.mockRejectedValue({ status: 409, message: 'Esta versão já foi publicada.' });
    show(); await screen.findByText('Data Card');
    await userEvent.click(within(screen.getByText('Data Card').closest('tr')!).getByRole('button', { name: 'Publicar' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Publicar' }));
    expect(await screen.findByText('Esta versão já foi publicada.')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
  it('mostra vazio com ação de cadastro', async () => {
    service.listQuestionnaires.mockResolvedValue(questionnaireList([])); show();
    expect(await screen.findByText('Nenhum artefato FIAR cadastrado')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Novo artefato' }));
    expect(screen.getByText(base + '/novo')).toBeInTheDocument();
  });
  it('permite recuperar uma falha de listagem sem mostrar vazio como sucesso', async () => {
    service.listQuestionnaires.mockRejectedValueOnce({ message: 'Servidor indisponível' }); show();
    expect(await screen.findByText('Não foi possível carregar os artefatos FIAR')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByRole('table')).toBeInTheDocument();
  });
  it('converte a paginação de zero para um antes de consultar a API', async () => {
    service.listQuestionnaires.mockResolvedValue(questionnaireList(records(), 1, 12)); show();
    await screen.findByRole('table');
    await userEvent.click(screen.getByRole('button', { name: 'Próxima página' }));
    await waitFor(() => expect(service.listQuestionnaires).toHaveBeenLastCalledWith({ page: 2, pageSize: 5 }));
  });
});
