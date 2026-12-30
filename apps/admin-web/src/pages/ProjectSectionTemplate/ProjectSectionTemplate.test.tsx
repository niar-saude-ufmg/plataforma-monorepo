import { configureStore } from '@reduxjs/toolkit';
import { NiarProvider } from '@niar/ui';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildProjectTemplate, projectTemplateList } from '../../test-utils/project-template';
const service = vi.hoisted(() => ({
  listProjectTemplates: vi.fn(),
  getProjectTemplate: vi.fn(),
  createProjectTemplate: vi.fn(),
  updateProjectTemplate: vi.fn(),
  publishProjectTemplate: vi.fn(),
}));
vi.mock('../../services/project-templates/project-templates.service', () => service);
import reducer from '../../store/project-templates/project-templates.slice';
import { ProjectSectionTemplate } from './ProjectSectionTemplate';

const base = '/admin/administrador/configuracoes/templates-projeto';
function ListDestination() { const location = useLocation(); return <output>lista {location.pathname}</output>; }
function show(entry: string) {
  const store = configureStore({ reducer: { projectTemplates: reducer } });
  render(<NiarProvider><Provider store={store}><MemoryRouter initialEntries={[entry]}><Routes>
    <Route path={base} element={<Outlet />}>
      <Route index element={<ListDestination />} />
      <Route path="novo" element={<ProjectSectionTemplate />} />
      <Route path="editar/:id" element={<ProjectSectionTemplate />} />
    </Route>
  </Routes></MemoryRouter></Provider></NiarProvider>);
  return store;
}
const sectionRegion = (number: number) => screen.getByRole('region', { name: `Seção ${number}` });
const field = (region: HTMLElement, name: string) => within(region).getByRole('textbox', { name });
const draft = buildProjectTemplate({
  id: 7, templateKey: 'projeto_pesquisa', name: 'Projeto de pesquisa', version: 2, isActive: false, publishedAt: null,
  definitionJson: { schema_version: 1, sections: [
    { key: 'contexto', label: 'Contexto', required: true, guidance: ['Descreva o contexto.', 'Explique a relevância.'], prompt: 'Ajude no contexto.' },
    { key: 'objetivos', label: 'Objetivos', required: false, guidance: [], prompt: '' },
  ] },
});
const published = buildProjectTemplate({ ...draft, id: 8, version: 3, isActive: true, publishedAt: '2026-12-10T10:00:00Z' });

afterEach(cleanup);
beforeEach(() => {
  vi.resetAllMocks();
  service.listProjectTemplates.mockResolvedValue(projectTemplateList([]));
});

async function fillFirstSection() {
  const region = sectionRegion(1);
  await userEvent.type(field(region, 'Chave da seção'), 'contexto');
  await userEvent.type(field(region, 'Título da seção'), 'Contexto');
  await userEvent.type(field(region, 'Orientação'), '  Descreva o contexto.  ');
}

describe('ProjectSectionTemplate — cadastro', () => {
  it('começa com uma seção, uma orientação e somente o botão de adicionar seção', () => {
    show(`${base}/novo`);
    expect(screen.getByRole('heading', { name: 'Novo template' })).toBeInTheDocument();
    expect(screen.getAllByRole('region', { name: /Seção \d/ })).toHaveLength(1);
    expect(screen.getAllByRole('group', { name: /Orientação/ })).toHaveLength(1);
    expect(screen.queryByRole('button', { name: /Remover seção/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Adicionar seção abaixo da seção 1' })).toBeInTheDocument();
    expect(screen.getByText('Gerada automaticamente')).toBeInTheDocument();
  });

  it('valida o contrato antes de enviar e não chama a API com erros', async () => {
    show(`${base}/novo`);
    await userEvent.type(screen.getByRole('textbox', { name: 'Chave do template' }), 'Projeto Novo');
    await userEvent.click(screen.getByRole('button', { name: 'Adicionar seção abaixo da seção 1' }));
    await userEvent.type(field(sectionRegion(1), 'Chave da seção'), 'contexto');
    await userEvent.type(field(sectionRegion(2), 'Chave da seção'), 'contexto');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(screen.getByText('Informe o nome do template.')).toBeInTheDocument();
    expect(screen.getByText('Use letras minúsculas, números, underline ou hífen, sem acentos.')).toBeInTheDocument();
    expect(within(sectionRegion(2)).getByText('Esta chave já está em outra seção.')).toBeInTheDocument();
    expect(within(sectionRegion(1)).getByText('Informe o título da seção.')).toBeInTheDocument();
    expect(service.createProjectTemplate).not.toHaveBeenCalled();
  });

  it('envia o POST na ordem visual, sem identidade local, guias vazias ou versão', async () => {
    service.createProjectTemplate.mockResolvedValue(buildProjectTemplate({ id: 9, isActive: false, publishedAt: null }));
    show(`${base}/novo`);
    await userEvent.type(screen.getByRole('textbox', { name: 'Nome do template' }), 'Projeto de pesquisa');
    await userEvent.type(screen.getByRole('textbox', { name: 'Chave do template' }), 'projeto_pesquisa');
    await fillFirstSection();
    await userEvent.click(screen.getByRole('button', { name: 'Adicionar orientação após 1' }));
    await userEvent.click(screen.getByRole('button', { name: 'Adicionar seção abaixo da seção 1' }));
    const second = sectionRegion(2);
    await userEvent.type(field(second, 'Chave da seção'), 'objetivos');
    await userEvent.type(field(second, 'Título da seção'), 'Objetivos');
    await userEvent.click(within(second).getByRole('checkbox', { name: 'Seção obrigatória' }));
    await userEvent.click(screen.getByRole('button', { name: 'Mover seção 2 para cima' }));
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(service.createProjectTemplate).toHaveBeenCalledOnce());
    expect(service.createProjectTemplate).toHaveBeenCalledWith({
      template_key: 'projeto_pesquisa',
      name: 'Projeto de pesquisa',
      definition_json: { schema_version: 1, sections: [
        { key: 'objetivos', label: 'Objetivos', guidance: [], prompt: '', required: true },
        { key: 'contexto', label: 'Contexto', guidance: ['Descreva o contexto.'], prompt: '', required: false },
      ] },
    });
    expect(await screen.findByText(`lista ${base}`)).toBeInTheDocument();
  });

  it('mantém todos os cards preenchidos quando o POST falha', async () => {
    service.createProjectTemplate.mockRejectedValue({ status: 409, message: 'Já existe um conflito com esta chave.' });
    show(`${base}/novo`);
    await userEvent.type(screen.getByRole('textbox', { name: 'Nome do template' }), 'Projeto de pesquisa');
    await userEvent.type(screen.getByRole('textbox', { name: 'Chave do template' }), 'projeto_pesquisa');
    await fillFirstSection();
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByText('Já existe um conflito com esta chave.')).toBeInTheDocument();
    expect(field(sectionRegion(1), 'Chave da seção')).toHaveValue('contexto');
    expect(field(sectionRegion(1), 'Orientação')).toHaveValue('  Descreva o contexto.  ');
    expect(screen.getByRole('textbox', { name: 'Nome do template' })).toHaveValue('Projeto de pesquisa');
  });

  it('insere a nova seção logo abaixo e move cards preservando os dados', async () => {
    show(`${base}/novo`);
    await userEvent.type(field(sectionRegion(1), 'Chave da seção'), 'primeira');
    await userEvent.click(screen.getByRole('button', { name: 'Adicionar seção abaixo da seção 1' }));
    await userEvent.type(field(sectionRegion(2), 'Chave da seção'), 'ultima');
    await userEvent.click(screen.getByRole('button', { name: 'Adicionar seção abaixo da seção 1' }));
    expect(field(sectionRegion(2), 'Chave da seção')).toHaveValue('');
    expect(field(sectionRegion(3), 'Chave da seção')).toHaveValue('ultima');
    await userEvent.type(field(sectionRegion(2), 'Chave da seção'), 'meio');
    await userEvent.type(field(sectionRegion(2), 'Orientação'), 'Guia do meio');
    await userEvent.click(screen.getByRole('button', { name: 'Mover seção 2 para baixo' }));
    expect(field(sectionRegion(3), 'Chave da seção')).toHaveValue('meio');
    expect(field(sectionRegion(3), 'Orientação')).toHaveValue('Guia do meio');
    expect(screen.getByRole('button', { name: 'Mover seção 1 para cima' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Mover seção 3 para baixo' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Remover seção 1' }));
    expect(screen.getAllByRole('region', { name: /Seção \d/ }).map((region) => (field(region, 'Chave da seção') as HTMLInputElement).value))
      .toEqual(['ultima', 'meio']);
  });

  it('bloqueia envio duplicado enquanto salva', async () => {
    let finish: (value: unknown) => void = () => undefined;
    service.createProjectTemplate.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    show(`${base}/novo`);
    await userEvent.type(screen.getByRole('textbox', { name: 'Nome do template' }), 'Projeto');
    await userEvent.type(screen.getByRole('textbox', { name: 'Chave do template' }), 'projeto');
    await userEvent.type(field(sectionRegion(1), 'Chave da seção'), 'contexto');
    await userEvent.type(field(sectionRegion(1), 'Título da seção'), 'Contexto');
    await userEvent.dblClick(screen.getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByRole('button', { name: 'Salvando…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
    expect(service.createProjectTemplate).toHaveBeenCalledOnce();
    finish(buildProjectTemplate({ id: 11, isActive: false, publishedAt: null }));
    expect(await screen.findByText(`lista ${base}`)).toBeInTheDocument();
  });

  it('cancela sem chamar a API', async () => {
    show(`${base}/novo`);
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(await screen.findByText(`lista ${base}`)).toBeInTheDocument();
    expect(service.createProjectTemplate).not.toHaveBeenCalled();
  });
});

describe('ProjectSectionTemplate — editar e nova versão', () => {
  it('busca o rascunho pelo ID, deixa nome/chave/versão somente leitura e envia o PUT', async () => {
    service.getProjectTemplate.mockResolvedValue(draft);
    service.updateProjectTemplate.mockResolvedValue(draft);
    show(`${base}/editar/7`);
    expect(await screen.findByRole('heading', { name: 'Editar template' })).toBeInTheDocument();
    expect(screen.getByText('Edite as seções da versão salva. Nome, chave e versão são somente leitura.')).toBeInTheDocument();
    expect(service.getProjectTemplate).toHaveBeenCalledWith(7);
    expect(screen.getByRole('textbox', { name: 'Chave do template' })).toBeDisabled();
    expect(screen.getByRole('textbox', { name: 'Nome do template' })).toBeDisabled();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(within(sectionRegion(2)).queryAllByRole('group', { name: /Orientação/ })).toHaveLength(0);
    await userEvent.type(field(sectionRegion(2), 'Título da seção'), ' gerais');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    await waitFor(() => expect(service.updateProjectTemplate).toHaveBeenCalledWith(7, {
      name: 'Projeto de pesquisa',
      definition_json: { schema_version: 1, sections: [
        draft.definitionJson.sections[0],
        { ...draft.definitionJson.sections[1], label: 'Objetivos gerais' },
      ] },
    }));
    expect(service.createProjectTemplate).not.toHaveBeenCalled();
  });

  it('não permite editar uma versão publicada e oferece nova versão', async () => {
    service.getProjectTemplate.mockResolvedValue(published);
    show(`${base}/editar/8`);
    expect(await screen.findByText('Esta versão já foi publicada')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Salvar' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Nova versão' }));
    expect(await screen.findByRole('heading', { name: 'Nova versão' })).toBeInTheDocument();
  });

  it('copia a origem e cria uma nova versão por POST sem alterar a publicada', async () => {
    service.getProjectTemplate.mockResolvedValue(published);
    service.createProjectTemplate.mockResolvedValue({ ...published, id: 10, version: 4, isActive: false, publishedAt: null });
    show(`${base}/novo?origem=8`);
    expect(await screen.findByRole('heading', { name: 'Nova versão' })).toBeInTheDocument();
    expect(screen.getByText('As seções foram copiadas. Edite os campos antes de salvar a nova versão.')).toBeInTheDocument();
    expect(service.getProjectTemplate).toHaveBeenCalledWith(8);
    expect(screen.getByRole('textbox', { name: 'Chave do template' })).toBeDisabled();
    expect(screen.getByText('Gerada automaticamente')).toBeInTheDocument();
    expect(field(sectionRegion(1), 'Prompt específico · opcional')).toHaveValue('Ajude no contexto.');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(service.createProjectTemplate).toHaveBeenCalledWith({
      template_key: 'projeto_pesquisa',
      name: 'Projeto de pesquisa',
      definition_json: published.definitionJson,
    }));
    expect(service.updateProjectTemplate).not.toHaveBeenCalled();
  });

  it('preenche com o detalhe buscado, não com um registro antigo da store', async () => {
    service.getProjectTemplate.mockResolvedValue({ ...draft, name: 'Nome atualizado no servidor' });
    const store = configureStore({ reducer: { projectTemplates: reducer } });
    store.dispatch({ type: 'projectTemplates/fetchProjectTemplate/fulfilled', payload: draft, meta: { arg: 7, requestId: 'antigo' } });
    render(<NiarProvider><Provider store={store}><MemoryRouter initialEntries={[`${base}/editar/7`]}><Routes>
      <Route path={`${base}/editar/:id`} element={<ProjectSectionTemplate />} />
    </Routes></MemoryRouter></Provider></NiarProvider>);
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Nome do template' })).toHaveValue('Nome atualizado no servidor'));
    expect(service.getProjectTemplate).toHaveBeenCalledWith(7);
  });

  it('trata ID inválido no endereço sem chamar a API', async () => {
    show(`${base}/editar/abc`);
    expect(await screen.findByText('Template não encontrado')).toBeInTheDocument();
    expect(service.getProjectTemplate).not.toHaveBeenCalled();
  });

  it('mostra erro de carregamento com nova tentativa', async () => {
    service.getProjectTemplate.mockRejectedValueOnce({ status: 404, message: 'Template não encontrado.' }).mockResolvedValueOnce(draft);
    show(`${base}/editar/7`);
    expect(await screen.findByText('Template não encontrado.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByRole('heading', { name: 'Editar template' })).toBeInTheDocument();
  });
});
