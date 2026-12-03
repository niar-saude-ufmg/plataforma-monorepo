import { configureStore } from '@reduxjs/toolkit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildQuestionnaire, questionnaireList } from '../../test-utils/questionnaire';
import type { QuestionnaireListResponse } from '../../types/questionnaire.types';
const service = vi.hoisted(() => ({ listQuestionnaires: vi.fn(), publishQuestionnaire: vi.fn() }));
vi.mock('../../services/questionnaires/questionnaires.service', () => service);
import { fetchQuestionnaires, publishQuestionnaire } from './questionnaires.api';
import reducer, { setQuestionnairesFilters, setQuestionnairesPage, setQuestionnairesPageSize } from './questionnaires.slice';
const makeStore = () => configureStore({ reducer: { questionnaires: reducer } });
beforeEach(() => vi.resetAllMocks());

describe('questionnaires Redux', () => {
  it('ignora respostas antigas que chegarem depois de uma busca mais recente', async () => {
    let resolve!: (value: QuestionnaireListResponse) => void;
    service.listQuestionnaires.mockReturnValueOnce(new Promise<QuestionnaireListResponse>((done) => { resolve = done; }))
      .mockResolvedValueOnce(questionnaireList([buildQuestionnaire({ title: 'Mais recente' })], 2));
    const store = makeStore();
    const old = store.dispatch(fetchQuestionnaires({ page: 1 }));
    expect(store.getState().questionnaires.list.status).toBe('pending');
    await store.dispatch(fetchQuestionnaires({ page: 2 }));
    resolve(questionnaireList([buildQuestionnaire({ title: 'Antiga' })])); await old;
    expect(store.getState().questionnaires.list.items[0].title).toBe('Mais recente');
    expect(store.getState().questionnaires.list.page).toBe(2);
  });
  it('publica e recarrega a página com os mesmos filtros, refletindo a versão desativada', async () => {
    const store = makeStore();
    store.dispatch(setQuestionnairesFilters({ key: 'entrada', useInProject: true }));
    store.dispatch(setQuestionnairesPageSize(10)); store.dispatch(setQuestionnairesPage(2));
    const updated = [buildQuestionnaire({ isActive: false }), buildQuestionnaire({ id: 2, isActive: true })];
    service.publishQuestionnaire.mockResolvedValue(updated[1]); service.listQuestionnaires.mockResolvedValue(questionnaireList(updated, 2));
    await store.dispatch(publishQuestionnaire(2));
    expect(service.listQuestionnaires).toHaveBeenCalledWith({ key: 'entrada', useInProject: true, page: 2, pageSize: 10 });
    expect(store.getState().questionnaires.list.items).toEqual(updated);
    expect(store.getState().questionnaires.mutation.status).toBe('succeeded');
  });
  it('não informa falha de publicação quando somente o refresh falha', async () => {
    const store = makeStore();
    service.publishQuestionnaire.mockResolvedValue(buildQuestionnaire());
    service.listQuestionnaires.mockRejectedValue({ status: 503, message: 'Lista indisponível' });
    const result = await store.dispatch(publishQuestionnaire(1));
    expect(publishQuestionnaire.fulfilled.match(result)).toBe(true);
    expect(store.getState().questionnaires.list.status).toBe('failed');
    expect(store.getState().questionnaires.mutation.error).toBeNull();
  });
  it('bloqueia publicação duplicada enquanto a operação está pendente', async () => {
    let resolve!: (value: ReturnType<typeof buildQuestionnaire>) => void;
    service.publishQuestionnaire.mockReturnValue(new Promise((done) => { resolve = done; }));
    service.listQuestionnaires.mockResolvedValue(questionnaireList());
    const store = makeStore();
    const first = store.dispatch(publishQuestionnaire(1));
    await store.dispatch(publishQuestionnaire(1));
    expect(service.publishQuestionnaire).toHaveBeenCalledOnce();
    resolve(buildQuestionnaire()); await first;
  });
});
