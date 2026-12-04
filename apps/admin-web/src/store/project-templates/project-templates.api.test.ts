import { configureStore } from '@reduxjs/toolkit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildProjectTemplate, projectTemplateList } from '../../test-utils/project-template';
import type { ProjectTemplateListResponse } from '../../types/project-template.types';
const service = vi.hoisted(() => ({ listProjectTemplates: vi.fn(), publishProjectTemplate: vi.fn() }));
vi.mock('../../services/project-templates/project-templates.service', () => service);
import { fetchProjectTemplates, publishProjectTemplate } from './project-templates.api';
import reducer, { setProjectTemplatesFilters, setProjectTemplatesPage, setProjectTemplatesPageSize } from './project-templates.slice';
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
