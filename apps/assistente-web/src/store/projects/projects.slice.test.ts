import { describe, expect, it } from 'vitest';
import type { WizardSession } from '../../types/assistant.types';
import { getProject, getProjectCleaning, getProjectQuestionnaire, getProjects, importProjectText, runProjectQualityCheck, saveProjectDraft } from './projects.api';
import { FIAR_QUESTIONNAIRE } from '../../tests/fixtures/questionnaire.fixture';
import reducer, { setLinkedCleaning, setSelectedProject } from './projects.slice';

function session(id = 1): WizardSession {
  return {
    id,
    wizard_type: 'project_doc',
    current_step: 'start',
    title: `Projeto ${id}`,
    dataset_id: null,
    linked_project_id: null,
    section_data: {},
    script_content: '',
    validation_result: {},
    quality_checklist: {},
    llm_model_used: '',
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    messages: [],
  };
}

describe('projects slice', () => {
  it('armazena a listagem e seu estado assíncrono', () => {
    const pending = reducer(undefined, getProjects.pending('request', undefined));
    expect(pending.list).toMatchObject({ status: 'pending', error: null });

    const project = session();
    const fulfilled = reducer(pending, getProjects.fulfilled([project], 'request', undefined));
    expect(fulfilled.items).toEqual([project]);
    expect(fulfilled.list.status).toBe('succeeded');
  });

  it('mantém o erro normalizado quando a listagem falha', () => {
    const state = reducer(
      undefined,
      getProjects.rejected(new Error('erro'), 'request', undefined, { message: 'API indisponível', status: 503 }),
    );

    expect(state.list.status).toBe('failed');
    expect(state.list.error).toEqual({ message: 'API indisponível', status: 503 });
  });

  it('mantém operações concorrentes em estados independentes', () => {
    let state = reducer(undefined, importProjectText.pending('import', { id: 1, fullText: 'texto' }));
    state = reducer(state, runProjectQualityCheck.pending('quality', 1));

    expect(state.operations.import.status).toBe('pending');
    expect(state.operations.quality.status).toBe('pending');

    state = reducer(state, importProjectText.fulfilled(session(), 'import', { id: 1, fullText: 'texto' }));
    expect(state.operations.import.status).toBe('succeeded');
    expect(state.operations.quality.status).toBe('pending');
  });

  it('armazena o projeto e a engenharia de dados selecionados', () => {
    const project = session(10);
    const cleaning = { ...session(20), wizard_type: 'data_clean', linked_project_id: 10 };
    let state = reducer(undefined, getProject.fulfilled(project, 'project', project.id));
    state = reducer(state, getProjectCleaning.fulfilled(cleaning, 'cleaning', project.id));

    expect(state.selected).toEqual(project);
    expect(state.linkedCleaning).toEqual(cleaning);
  });

  it('permite atualizações otimistas e limpeza das seleções', () => {
    const project = session();
    let state = reducer(undefined, setSelectedProject(project));
    state = reducer(state, setLinkedCleaning({ ...project, wizard_type: 'data_clean' }));
    state = reducer(state, setSelectedProject(null));
    state = reducer(state, setLinkedCleaning(null));

    expect(state.selected).toBeNull();
    expect(state.linkedCleaning).toBeNull();
  });
  it('armazena o formulário vinculado e o estado da consulta no Redux', () => {
    const project = session();
    let state = reducer(undefined, setSelectedProject(project));
    state = reducer(state, getProjectQuestionnaire.pending('questionnaire', project.id));
    expect(state.operations.questionnaire.status).toBe('pending');
    state = reducer(state, getProjectQuestionnaire.fulfilled(FIAR_QUESTIONNAIRE, 'questionnaire', project.id));
    expect(state.questionnaire).toEqual(FIAR_QUESTIONNAIRE);
    expect(state.operations.questionnaire.status).toBe('succeeded');
    state = reducer(state, setSelectedProject(session(2)));
    expect(state.questionnaire).toBeNull();
    state = reducer(state, getProjectQuestionnaire.fulfilled(FIAR_QUESTIONNAIRE, 'old-request', project.id));
    expect(state.questionnaire).toBeNull();
  });

  it('mantém o rascunho confirmado e o erro da API se um novo salvamento falhar', () => {
    const saved = { ...session(), section_data: { background: 'Texto confirmado' } };
    const argument = { id: saved.id, data: { section_data: { background: 'Alteração' } } };
    let state = reducer(undefined, setSelectedProject(saved));
    state = reducer(state, saveProjectDraft.pending('save', argument));
    expect(state.operations.save.status).toBe('pending');
    state = reducer(state, saveProjectDraft.rejected(new Error('Falha'), 'save', argument, { message: 'API indisponível', status: 503 }));
    expect(state.selected).toEqual(saved);
    expect(state.operations.save).toMatchObject({ status: 'failed', error: { message: 'API indisponível', status: 503 } });
  });

  it('atualiza a sessão selecionada com o rascunho devolvido pela API', () => {
    const saved = { ...session(), section_data: { background: 'Texto salvo', _questionnaire: { questionnaire_id: 7, sections: {} } } };
    const state = reducer(undefined, saveProjectDraft.fulfilled(saved, 'save', { id: saved.id, data: {} }));
    expect(state.selected).toEqual(saved);
    expect(state.operations.save.status).toBe('succeeded');
  });

  it('guarda a lista de verificação da API no projeto selecionado', () => {
    const project = session(22);
    const checklist = { items: [{ id: 'context', item: 'Contexto', passed: true, note: '' }] };
    let state = reducer(undefined, setSelectedProject(project));
    state = reducer(state, runProjectQualityCheck.fulfilled(checklist, 'quality', project.id));

    expect(state.selected?.quality_checklist).toEqual(checklist);
    expect(state.operations.quality.status).toBe('succeeded');
  });

});
