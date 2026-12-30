import { configureStore } from '@reduxjs/toolkit';
import { NiarProvider } from '@niar/ui';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildProjectTemplate, projectTemplateList } from '../../test-utils/project-template';
const service = vi.hoisted(() => ({ listProjectTemplates: vi.fn(), publishProjectTemplate: vi.fn() }));
vi.mock('../../services/project-templates/project-templates.service', () => service);
import reducer from '../../store/project-templates/project-templates.slice';
import { ProjectTemplates } from './ProjectTemplates';

const records = () => [buildProjectTemplate(), buildProjectTemplate({ id: 2, templateKey: 'projeto', name: 'Template salvo', publishedAt: null, isActive: false }), buildProjectTemplate({ id: 3, name: 'Template anterior', isActive: false })];
function Destination() { const location = useLocation(); return <output>{location.pathname}{location.search}</output>; }
const base = '/admin/administrador/configuracoes/templates-projeto';
function show() {
  const store = configureStore({ reducer: { projectTemplates: reducer } });
  render(<NiarProvider><Provider store={store}><MemoryRouter initialEntries={[base]}><Routes>
    <Route path={base} element={<Outlet />}><Route index element={<ProjectTemplates />} /><Route path="novo" element={<Destination />} /><Route path="editar/:id" element={<Destination />} /><Route path="visualizar/:id" element={<Destination />} /></Route>
  </Routes></MemoryRouter></Provider></NiarProvider>);
  return store;
}
afterEach(cleanup);
beforeEach(() => { vi.resetAllMocks(); service.listProjectTemplates.mockResolvedValue(projectTemplateList(records())); });

describe('ProjectTemplates', () => {
  it('mostra descrição, colunas, situação e ações conforme publicação', async () => {
    show();
    const table = await screen.findByRole('table', { name: 'Lista de templates de projeto' });
    expect(screen.getByText('Defina as seções dos novos projetos. Apenas um template pode estar ativo por vez.')).toBeInTheDocument();
    expect(within(table).getAllByRole('columnheader').map((node) => node.textContent)).toEqual(['Template', 'Versão', 'Status', 'Atualizado', 'Ações']);
    const active = screen.getByText('Template publicado').closest('tr')!;
    const draft = screen.getByText('Template salvo').closest('tr')!;
    const old = screen.getByText('Template anterior').closest('tr')!;
    expect(within(draft).getByRole('button', { name: 'Publicar' })).toBeInTheDocument();
    expect(within(active).queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument();
    expect(within(old).queryByRole('button', { name: 'Publicar' })).not.toBeInTheDocument();
    expect(within(old).getByRole('button', { name: 'Nova versão' })).toBeInTheDocument();
    expect(within(old).getByText('Inativo')).toBeInTheDocument();
  });
  it.each([['Visualizar', 'Template publicado', '/visualizar/1'], ['Editar', 'Template salvo', '/editar/2'], ['Nova versão', 'Template anterior', '/novo?origem=3']])('navega pela ação %s sem salvar ou criar versões', async (action, title, destination) => {
    const store = show(); await screen.findByText(title);
    await userEvent.click(within(screen.getByText(title).closest('tr')!).getByRole('button', { name: action }));
    expect(screen.getByText(base + destination)).toBeInTheDocument();
    expect(store.getState().projectTemplates.selected?.name).toBe(title);
    expect(service.publishProjectTemplate).not.toHaveBeenCalled();
  });
  it('solicita confirmação, publica e atualiza a lista completa', async () => {
    const rows = records();
    service.publishProjectTemplate.mockResolvedValue({ ...rows[1], publishedAt: '2026-12-03', isActive: true });
    show(); await screen.findByText('Template salvo');
    await userEvent.click(within(screen.getByText('Template salvo').closest('tr')!).getByRole('button', { name: 'Publicar' }));
    const dialog = screen.getByRole('dialog', { name: 'Publicar template de projeto' });
    expect(service.publishProjectTemplate).not.toHaveBeenCalled();
    service.listProjectTemplates.mockResolvedValue(projectTemplateList([rows[0], { ...rows[1], publishedAt: '2026-12-03', isActive: true }, rows[2]]));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Publicar' }));
    await waitFor(() => expect(service.publishProjectTemplate).toHaveBeenCalledWith(2));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(service.listProjectTemplates).toHaveBeenCalledTimes(2);
    expect(within(screen.getByText('Template salvo').closest('tr')!).queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument();
  });
  it('mantém a confirmação e apresenta a mensagem específica de conflito', async () => {
    service.publishProjectTemplate.mockRejectedValue({ status: 409, message: 'Esta versão já foi publicada.' });
    show(); await screen.findByText('Template salvo');
    await userEvent.click(within(screen.getByText('Template salvo').closest('tr')!).getByRole('button', { name: 'Publicar' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Publicar' }));
    expect(await screen.findByText('Esta versão já foi publicada.')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
  it('confirma o salvamento do formulário ao voltar para a lista', async () => {
    const store = show();
    store.dispatch({ type: 'projectTemplates/createProjectTemplate/fulfilled', payload: records()[1] });
    expect(await screen.findByText('Template salvo com sucesso.')).toBeInTheDocument();
  });
  it('mostra vazio com ação de cadastro', async () => {
    service.listProjectTemplates.mockResolvedValue(projectTemplateList([])); show();
    expect(await screen.findByText('Nenhum template de projeto cadastrado')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Novo template' }));
    expect(screen.getByText(base + '/novo')).toBeInTheDocument();
  });
  it('permite recuperar uma falha de listagem sem mostrar vazio como sucesso', async () => {
    service.listProjectTemplates.mockRejectedValueOnce({ message: 'Servidor indisponível' }); show();
    expect(await screen.findByText('Não foi possível carregar os templates de projeto')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByRole('table')).toBeInTheDocument();
  });
  it('converte a paginação de zero para um antes de consultar a API', async () => {
    service.listProjectTemplates.mockResolvedValue(projectTemplateList(records(), 1, 12)); show();
    await screen.findByRole('table');
    await userEvent.click(screen.getByRole('button', { name: 'Próxima página' }));
    await waitFor(() => expect(service.listProjectTemplates).toHaveBeenLastCalledWith({ page: 2, pageSize: 5 }));
  });
});
