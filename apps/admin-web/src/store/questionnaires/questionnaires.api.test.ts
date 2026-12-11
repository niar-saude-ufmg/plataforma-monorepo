import type { CreateQuestionnaireInput, UpdateQuestionnaireInput } from '@niar/contracts';
import { configureStore } from '@reduxjs/toolkit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildQuestionnaire, questionnaireList } from '../../test-utils/questionnaire';
import type { QuestionnaireListResponse } from '../../types/questionnaire.types';
const service = vi.hoisted(() => ({ getQuestionnaire: vi.fn(), createQuestionnaire: vi.fn(), updateQuestionnaire: vi.fn(), listQuestionnaires: vi.fn(), publishQuestionnaire: vi.fn() }));
vi.mock('../../services/questionnaires/questionnaires.service', () => service);
import { fetchQuestionnaires, fetchQuestionnaire, createQuestionnaire, updateQuestionnaire, publishQuestionnaire } from './questionnaires.api';
import reducer, { setSelectedQuestionnaire, setQuestionnairesFilters, setQuestionnairesPage, setQuestionnairesPageSize } from './questionnaires.slice';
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

const createInput: CreateQuestionnaireInput = { key: 'entrada', title: 'Entrada', sections: [], use_in_project: true };
const updateInput: UpdateQuestionnaireInput = { sections: [], information: null };

describe('Questionnaires detalhe e mutations', () => {
  it('carrega detalhe por ID e ignora uma resposta antiga após navegar para outro registro', async () => {
    let resolve!: (value: ReturnType<typeof buildQuestionnaire>) => void;
    service.getQuestionnaire.mockReturnValueOnce(new Promise((done) => { resolve = done; }))
      .mockResolvedValueOnce(buildQuestionnaire({ id: 2 }));
    const store = makeStore();
    const first = store.dispatch(fetchQuestionnaire(1));
    expect(store.getState().questionnaires.selected).toBeNull();
    await store.dispatch(fetchQuestionnaire(2));
    resolve(buildQuestionnaire()); await first;
    expect(service.getQuestionnaire).toHaveBeenCalledWith(2);
    expect(store.getState().questionnaires.selected?.id).toBe(2);
    expect(store.getState().questionnaires.detail.status).toBe('succeeded');
  });
  it('expõe falha de detalhe sem exibir o registro da rota anterior', async () => {
    const store = makeStore();
    store.dispatch(setSelectedQuestionnaire(buildQuestionnaire()));
    service.getQuestionnaire.mockRejectedValue({ status: 404, message: 'Não encontrado' });
    await store.dispatch(fetchQuestionnaire(9));
    expect(store.getState().questionnaires.selected).toBeNull();
    expect(store.getState().questionnaires.detail).toMatchObject({ status: 'failed', error: { status: 404 } });
  });
  it('cria nova versão pelo serviço e atualiza a lista sem confundir refresh com erro de criação', async () => {
    const created = buildQuestionnaire({ id: 5, version: 2 });
    service.createQuestionnaire.mockResolvedValue(created);
    service.listQuestionnaires.mockRejectedValue({ status: 503, message: 'Lista indisponível' });
    const store = makeStore();
    const action = await store.dispatch(createQuestionnaire(createInput));
    expect(createQuestionnaire.fulfilled.match(action)).toBe(true);
    expect(service.createQuestionnaire).toHaveBeenCalledWith(createInput);
    expect(store.getState().questionnaires.selected).toEqual(created);
    expect(store.getState().questionnaires.mutation).toMatchObject({ operation: 'create', status: 'succeeded', error: null });
    expect(store.getState().questionnaires.list.status).toBe('failed');
  });
  it('atualiza rascunho e preserva filtros/página no refresh', async () => {
    service.updateQuestionnaire.mockResolvedValue(buildQuestionnaire({ id: 7 }));
    service.listQuestionnaires.mockResolvedValue(questionnaireList());
    const store = makeStore();
    store.dispatch(setQuestionnairesPage(2));
    await store.dispatch(updateQuestionnaire({ id: 7, input: updateInput }));
    expect(service.updateQuestionnaire).toHaveBeenCalledWith(7, updateInput);
    expect(service.listQuestionnaires).toHaveBeenCalledWith({ page: 2, pageSize: 5 });
    expect(store.getState().questionnaires.mutation.status).toBe('succeeded');
  });
  it('preserva seleção e conflito em falha de edição', async () => {
    service.updateQuestionnaire.mockRejectedValue({ status: 409, message: 'Versão publicada' });
    const store = makeStore();
    const original = buildQuestionnaire();
    store.dispatch(setSelectedQuestionnaire(original));
    await store.dispatch(updateQuestionnaire({ id: 1, input: updateInput }));
    expect(store.getState().questionnaires.selected).toEqual(original);
    expect(store.getState().questionnaires.mutation.error).toMatchObject({ status: 409 });
    expect(service.listQuestionnaires).not.toHaveBeenCalled();
  });
  it('bloqueia criação e edição concorrentes com outra mutation', async () => {
    let resolve!: (value: ReturnType<typeof buildQuestionnaire>) => void;
    service.createQuestionnaire.mockReturnValue(new Promise((done) => { resolve = done; }));
    service.listQuestionnaires.mockResolvedValue(questionnaireList());
    const store = makeStore();
    const first = store.dispatch(createQuestionnaire(createInput));
    await store.dispatch(createQuestionnaire(createInput));
    await store.dispatch(updateQuestionnaire({ id: 1, input: updateInput }));
    expect(service.createQuestionnaire).toHaveBeenCalledOnce();
    expect(service.updateQuestionnaire).not.toHaveBeenCalled();
    resolve(buildQuestionnaire()); await first;
  });
});
