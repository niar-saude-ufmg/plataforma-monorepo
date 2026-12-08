import type { CreateProjectSectionTemplateInput, UpdateProjectSectionTemplateInput } from '@niar/contracts';
import { configureStore } from '@reduxjs/toolkit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildProjectTemplate, projectTemplateList } from '../../test-utils/project-template';
import type { ProjectTemplateListResponse } from '../../types/project-template.types';
const service = vi.hoisted(() => ({ getProjectTemplate: vi.fn(), createProjectTemplate: vi.fn(), updateProjectTemplate: vi.fn(), listProjectTemplates: vi.fn(), publishProjectTemplate: vi.fn() }));
vi.mock('../../services/project-templates/project-templates.service', () => service);
import { fetchProjectTemplates, fetchProjectTemplate, createProjectTemplate, updateProjectTemplate, publishProjectTemplate } from './project-templates.api';
import reducer, { setSelectedProjectTemplate, setProjectTemplatesFilters, setProjectTemplatesPage, setProjectTemplatesPageSize } from './project-templates.slice';
const makeStore = () => configureStore({ reducer: { projectTemplates: reducer } });
beforeEach(() => vi.resetAllMocks());

describe('projectTemplates Redux', () => {
  it('ignora respostas antigas que chegarem depois de uma busca mais recente', async () => {
    let resolve!: (value: ProjectTemplateListResponse) => void;
    service.listProjectTemplates.mockReturnValueOnce(new Promise<ProjectTemplateListResponse>((done) => { resolve = done; }))
      .mockResolvedValueOnce(projectTemplateList([buildProjectTemplate({ name: 'Mais recente' })], 2));
    const store = makeStore();
    const old = store.dispatch(fetchProjectTemplates({ page: 1 }));
    expect(store.getState().projectTemplates.list.status).toBe('pending');
    await store.dispatch(fetchProjectTemplates({ page: 2 }));
    resolve(projectTemplateList([buildProjectTemplate({ name: 'Antiga' })])); await old;
    expect(store.getState().projectTemplates.list.items[0].name).toBe('Mais recente');
    expect(store.getState().projectTemplates.list.page).toBe(2);
  });
  it('publica e recarrega a página com os mesmos filtros, refletindo a versão desativada', async () => {
    const store = makeStore();
    store.dispatch(setProjectTemplatesFilters({ templateKey: 'projeto' }));
    store.dispatch(setProjectTemplatesPageSize(10)); store.dispatch(setProjectTemplatesPage(2));
    const updated = [buildProjectTemplate({ isActive: false }), buildProjectTemplate({ id: 2, isActive: true })];
    service.publishProjectTemplate.mockResolvedValue(updated[1]); service.listProjectTemplates.mockResolvedValue(projectTemplateList(updated, 2));
    await store.dispatch(publishProjectTemplate(2));
    expect(service.listProjectTemplates).toHaveBeenCalledWith({ templateKey: 'projeto', page: 2, pageSize: 10 });
    expect(store.getState().projectTemplates.list.items).toEqual(updated);
    expect(store.getState().projectTemplates.mutation.status).toBe('succeeded');
  });
  it('não informa falha de publicação quando somente o refresh falha', async () => {
    const store = makeStore();
    service.publishProjectTemplate.mockResolvedValue(buildProjectTemplate());
    service.listProjectTemplates.mockRejectedValue({ status: 503, message: 'Lista indisponível' });
    const result = await store.dispatch(publishProjectTemplate(1));
    expect(publishProjectTemplate.fulfilled.match(result)).toBe(true);
    expect(store.getState().projectTemplates.list.status).toBe('failed');
    expect(store.getState().projectTemplates.mutation.error).toBeNull();
  });
  it('bloqueia publicação duplicada enquanto a operação está pendente', async () => {
    let resolve!: (value: ReturnType<typeof buildProjectTemplate>) => void;
    service.publishProjectTemplate.mockReturnValue(new Promise((done) => { resolve = done; }));
    service.listProjectTemplates.mockResolvedValue(projectTemplateList());
    const store = makeStore();
    const first = store.dispatch(publishProjectTemplate(1));
    await store.dispatch(publishProjectTemplate(1));
    expect(service.publishProjectTemplate).toHaveBeenCalledOnce();
    resolve(buildProjectTemplate()); await first;
  });
});

const createInput: CreateProjectSectionTemplateInput = { template_key: 'projeto', name: 'Projeto', definition_json: { schema_version: 1, sections: [] } };
const updateInput: UpdateProjectSectionTemplateInput = { name: 'Novo nome', definition_json: { schema_version: 1, sections: [] } };

describe('ProjectTemplates detalhe e mutations', () => {
  it('carrega detalhe por ID e ignora uma resposta antiga após navegar para outro registro', async () => {
    let resolve!: (value: ReturnType<typeof buildProjectTemplate>) => void;
    service.getProjectTemplate.mockReturnValueOnce(new Promise((done) => { resolve = done; }))
      .mockResolvedValueOnce(buildProjectTemplate({ id: 2 }));
    const store = makeStore();
    const first = store.dispatch(fetchProjectTemplate(1));
    expect(store.getState().projectTemplates.selected).toBeNull();
    await store.dispatch(fetchProjectTemplate(2));
    resolve(buildProjectTemplate()); await first;
    expect(service.getProjectTemplate).toHaveBeenCalledWith(2);
    expect(store.getState().projectTemplates.selected?.id).toBe(2);
    expect(store.getState().projectTemplates.detail.status).toBe('succeeded');
  });
  it('expõe falha de detalhe sem exibir o registro da rota anterior', async () => {
    const store = makeStore();
    store.dispatch(setSelectedProjectTemplate(buildProjectTemplate()));
    service.getProjectTemplate.mockRejectedValue({ status: 404, message: 'Não encontrado' });
    await store.dispatch(fetchProjectTemplate(9));
    expect(store.getState().projectTemplates.selected).toBeNull();
    expect(store.getState().projectTemplates.detail).toMatchObject({ status: 'failed', error: { status: 404 } });
  });
  it('cria nova versão pelo serviço e atualiza a lista sem confundir refresh com erro de criação', async () => {
    const created = buildProjectTemplate({ id: 5, version: 2 });
    service.createProjectTemplate.mockResolvedValue(created);
    service.listProjectTemplates.mockRejectedValue({ status: 503, message: 'Lista indisponível' });
    const store = makeStore();
    const action = await store.dispatch(createProjectTemplate(createInput));
    expect(createProjectTemplate.fulfilled.match(action)).toBe(true);
    expect(service.createProjectTemplate).toHaveBeenCalledWith(createInput);
    expect(store.getState().projectTemplates.selected).toEqual(created);
    expect(store.getState().projectTemplates.mutation).toMatchObject({ operation: 'create', status: 'succeeded', error: null });
    expect(store.getState().projectTemplates.list.status).toBe('failed');
  });
  it('atualiza rascunho e preserva filtros/página no refresh', async () => {
    service.updateProjectTemplate.mockResolvedValue(buildProjectTemplate({ id: 7 }));
    service.listProjectTemplates.mockResolvedValue(projectTemplateList());
    const store = makeStore();
    store.dispatch(setProjectTemplatesPage(2));
    await store.dispatch(updateProjectTemplate({ id: 7, input: updateInput }));
    expect(service.updateProjectTemplate).toHaveBeenCalledWith(7, updateInput);
    expect(service.listProjectTemplates).toHaveBeenCalledWith({ page: 2, pageSize: 5 });
    expect(store.getState().projectTemplates.mutation.status).toBe('succeeded');
  });
  it('preserva seleção e conflito em falha de edição', async () => {
    service.updateProjectTemplate.mockRejectedValue({ status: 409, message: 'Versão publicada' });
    const store = makeStore();
    const original = buildProjectTemplate();
    store.dispatch(setSelectedProjectTemplate(original));
    await store.dispatch(updateProjectTemplate({ id: 1, input: updateInput }));
    expect(store.getState().projectTemplates.selected).toEqual(original);
    expect(store.getState().projectTemplates.mutation.error).toMatchObject({ status: 409 });
    expect(service.listProjectTemplates).not.toHaveBeenCalled();
  });
  it('bloqueia criação e edição concorrentes com outra mutation', async () => {
    let resolve!: (value: ReturnType<typeof buildProjectTemplate>) => void;
    service.createProjectTemplate.mockReturnValue(new Promise((done) => { resolve = done; }));
    service.listProjectTemplates.mockResolvedValue(projectTemplateList());
    const store = makeStore();
    const first = store.dispatch(createProjectTemplate(createInput));
    await store.dispatch(createProjectTemplate(createInput));
    await store.dispatch(updateProjectTemplate({ id: 1, input: updateInput }));
    expect(service.createProjectTemplate).toHaveBeenCalledOnce();
    expect(service.updateProjectTemplate).not.toHaveBeenCalled();
    resolve(buildProjectTemplate()); await first;
  });
});
