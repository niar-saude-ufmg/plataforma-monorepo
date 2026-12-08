import { configureStore } from '@reduxjs/toolkit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ApiError } from '../../types/api.types';
import type {
  ProjectListPagination,
  Project,
  AssignedProjectEvaluation,
} from '../../types/project.types';
import {
  assignProjectEvaluation,
  getProject,
  getProjects,
  getProjectEvaluation,
  evaluateProject,
} from './projects.api';
import { API_MESSAGES } from '@niar/contracts';
import projectsReducer, {
  clearProjectsMutation,
  clearProjectEvaluation,
  clearProjectsError,
  clearProjectsFilters,
  clearProjectsState,
  clearSelectedProject,
  setProjectsFilters,
  setProjectsPage,
  setProjectsPageSize,
  setSelectedProject,
  type ProjectsState,
} from './projects.slice';
import {
  selectProjectsListError,
  selectProjectsListHasItems,
  selectProjectsListLoading,
  selectProjectsListPagination,
  selectProjectsList,
  selectProjectsMutationError,
  selectProjectsMutationLoading,
  selectProjectsMutationOperation,
  selectProjectsMutationStatus,
  selectProjectsSelected,
} from './projects.selectors';

const {
  assignProjectEvaluationRequest,
  getProjectsRequest,
  getProjectRequest,
  getProjectEvaluationRequest,
  evaluateProjectRequest,
} = vi.hoisted(() => ({
  assignProjectEvaluationRequest: vi.fn(),
  getProjectsRequest: vi.fn(),
  getProjectRequest: vi.fn(),
  getProjectEvaluationRequest: vi.fn(),
  evaluateProjectRequest: vi.fn(),
}));

vi.mock('../../services/projects/projects.service', () => ({
  getProjectsRequest,
  getProjectRequest,
  assignProjectEvaluationRequest,
  getProjectEvaluationRequest,
  evaluateProjectRequest,
}));

const buildProject = (overrides: Partial<Project> = {}): Project => ({
  id: 42,
  projectVersionId: 84,
  title: 'Pareamento oncológico',
  updatedAt: '2026-09-25T12:00:00.000Z',
  researcher: { id: 10, fullName: 'João Silva', email: 'joao@niar.local' },
  status: [],
  documents: [],
  ...overrides,
});

const buildPagination = (
  overrides: Partial<ProjectListPagination> = {},
): ProjectListPagination => ({
  page: 1,
  pageSize: 20,
  totalItems: 1,
  totalPages: 1,
  ...overrides,
});

const buildApiError = (overrides: Partial<ApiError> = {}): ApiError => ({
  message: 'Erro qualquer',
  status: 500,
  ...overrides,
});

function makeTestStore() {
  return configureStore({ reducer: { projects: projectsReducer } });
}

function buildSliceState(overrides: Partial<ProjectsState> = {}): ProjectsState {
  return {
    list: {
      items: [],
      pagination: null,
      filters: {},
      page: 1,
      pageSize: 20,
      status: 'idle',
      error: null,
    },
    evaluation: {
      projectVersionId: null,
      data: null,
      status: 'idle',
      error: null,
      requestId: null,
    },
    selected: null,
    mutation: { operation: null, status: 'idle', error: null },
    download: { status: 'idle', error: null, filename: null },
    ...overrides,
  };
}

describe('projects slice', () => {
  beforeEach(() => {
    getProjectsRequest.mockReset();
    getProjectRequest.mockReset();
    assignProjectEvaluationRequest.mockReset();
  });

  describe('setSelectedProject', () => {
    it('armazena o projeto selecionado', () => {
      const store = makeTestStore();
      const project = buildProject({ id: 99 });

      store.dispatch(setSelectedProject(project));

      expect(store.getState().projects.selected).toEqual(project);
    });

    it('aceita null para limpar', () => {
      const store = makeTestStore();
      store.dispatch(setSelectedProject(buildProject()));

      store.dispatch(setSelectedProject(null));

      expect(store.getState().projects.selected).toBeNull();
    });
  });

  describe('clearSelectedProject', () => {
    it('zera apenas o selectedProject, mantendo o resto', () => {
      const store = makeTestStore();
      store.dispatch(setSelectedProject(buildProject()));

      store.dispatch(clearSelectedProject());

      const state = store.getState().projects;
      expect(state.selected).toBeNull();
      // os outros campos não foram tocados
      expect(state.list.status).toBe('idle');
      expect(state.list.error).toBeNull();
      expect(state.download).toEqual({ status: 'idle', error: null, filename: null });
    });
  });

  describe('clearProjectsState', () => {
    it('zera tudo e volta para idle', async () => {
      // Popula o estado via thunk
      getProjectsRequest.mockResolvedValueOnce({
        items: [buildProject()],
        pagination: buildPagination(),
      });
      const store = makeTestStore();
      await store.dispatch(getProjects({}));

      // Confirma que populou
      expect(store.getState().projects.list.items).toHaveLength(1);

      // Limpa
      store.dispatch(clearProjectsState());

      const state = store.getState().projects;
      expect(state.list.items).toEqual([]);
      expect(state.selected).toBeNull();
      expect(state.list.pagination).toBeNull();
      expect(state.list.filters).toEqual({});
      expect(state.list.page).toBe(1);
      expect(state.list.pageSize).toBe(20);
      expect(state.list.status).toBe('idle');
      expect(state.list.error).toBeNull();
    });
  });

  describe('clearProjectsError', () => {
    it('limpa o error sem mexer no resto', async () => {
      getProjectsRequest.mockRejectedValueOnce(buildApiError({ status: 404 }));
      const store = makeTestStore();
      await store.dispatch(getProjects({}));

      expect(store.getState().projects.list.status).toBe('failed');
      expect(store.getState().projects.list.error).not.toBeNull();

      store.dispatch(clearProjectsError());

      expect(store.getState().projects.list.error).toBeNull();
    });

    it('volta para idle se o status era failed', async () => {
      getProjectsRequest.mockRejectedValueOnce(buildApiError());
      const store = makeTestStore();
      await store.dispatch(getProjects({}));

      store.dispatch(clearProjectsError());

      expect(store.getState().projects.list.status).toBe('idle');
    });

    it('não altera o status se não era failed', () => {
      const store = makeTestStore();
      // status está "idle" por padrão
      store.dispatch(clearProjectsError());
      expect(store.getState().projects.list.status).toBe('idle');
    });
  });

  describe('consulta da listagem', () => {
    it('armazena filtros e volta para a primeira página', () => {
      const store = makeTestStore();

      store.dispatch(setProjectsPage(3));
      store.dispatch(
        setProjectsFilters({
          search: 'oncologia',
          status: 'under_review',
          evaluationStatus: 'project_approved',
        }),
      );

      expect(store.getState().projects.list.filters).toEqual({
        search: 'oncologia',
        status: 'under_review',
        evaluationStatus: 'project_approved',
      });
      expect(store.getState().projects.list.page).toBe(1);
    });

    it('limpa filtros e altera o tamanho da página', () => {
      const store = makeTestStore();

      store.dispatch(setProjectsFilters({ search: 'oncologia' }));
      store.dispatch(setProjectsPageSize(50));
      store.dispatch(clearProjectsFilters());

      expect(store.getState().projects.list.filters).toEqual({});
      expect(store.getState().projects.list.page).toBe(1);
      expect(store.getState().projects.list.pageSize).toBe(50);
    });
  });

  describe('extraReducers via getProjects', () => {
    it('pending: status = pending, error = null', () => {
      let resolveRequest: (v: unknown) => void;
      const pending = new Promise((resolve) => {
        resolveRequest = resolve;
      });
      getProjectsRequest.mockReturnValueOnce(pending);

      const store = makeTestStore();
      store.dispatch(
        getProjects({
          evaluationStatus: 'project_approved',
        }),
      );

      expect(store.getState().projects.list.status).toBe('pending');
      expect(store.getState().projects.list.error).toBeNull();
      expect(store.getState().projects.list.filters).toEqual({
        evaluationStatus: 'project_approved',
      });

      resolveRequest!({ items: [], pagination: buildPagination() });
    });

    it('fulfilled: grava projects e pagination', async () => {
      const items = [buildProject({ id: 1 }), buildProject({ id: 2 })];
      const pagination = buildPagination({ totalItems: 2 });
      getProjectsRequest.mockResolvedValueOnce({ items, pagination });

      const store = makeTestStore();
      await store.dispatch(getProjects({}));

      const state = store.getState().projects;
      expect(state.list.status).toBe('succeeded');
      expect(state.list.items).toEqual(items);
      expect(state.list.pagination).toEqual(pagination);
      expect(state.list.error).toBeNull();
    });

    it('rejected: grava error e status = failed', async () => {
      const apiError = buildApiError({ status: 403, message: 'Sem acesso' });
      getProjectsRequest.mockRejectedValueOnce(apiError);

      const store = makeTestStore();
      await store.dispatch(getProjects({}));

      const state = store.getState().projects;
      expect(state.list.status).toBe('failed');
      expect(state.list.error).toEqual(apiError);
    });
  });

  describe('extraReducers via getProject', () => {
    it('fulfilled: grava selectedProject', async () => {
      const project = buildProject({ id: 99 });
      getProjectRequest.mockResolvedValueOnce(project);

      const store = makeTestStore();
      await store.dispatch(getProject(99));

      const state = store.getState().projects;
      expect(state.list.status).toBe('succeeded');
      expect(state.selected).toEqual(project);
    });

    it('rejected: grava error sem setar selectedProject', async () => {
      const apiError = buildApiError({ status: 404 });
      getProjectRequest.mockRejectedValueOnce(apiError);

      const store = makeTestStore();
      await store.dispatch(getProject(999));

      const state = store.getState().projects;
      expect(state.list.status).toBe('failed');
      expect(state.list.error).toEqual(apiError);
      expect(state.selected).toBeNull();
    });
  });

  describe('mutation de atribuição', () => {
    it('controla pending, fulfilled e limpeza sem alterar o projeto selecionado', async () => {
      let resolveAssignment!: (value: unknown) => void;
      assignProjectEvaluationRequest.mockReturnValueOnce(
        new Promise((resolve) => {
          resolveAssignment = resolve;
        }),
      );
      const store = makeTestStore();
      const project = buildProject();
      store.dispatch(setSelectedProject(project));

      const pending = store.dispatch(assignProjectEvaluation({ projectVersionId: 84 }));
      expect(store.getState().projects.mutation).toEqual({
        operation: 'assign',
        status: 'pending',
        error: null,
      });

      resolveAssignment({ id: 50 });
      await pending;
      expect(store.getState().projects.mutation.status).toBe('succeeded');
      expect(store.getState().projects.selected).toEqual(project);

      store.dispatch(clearProjectsMutation());
      expect(store.getState().projects.mutation).toEqual({
        operation: null,
        status: 'idle',
        error: null,
      });
    });

    it('guarda o erro rejeitado na mutation', async () => {
      const error = { status: 409, message: 'Já atribuída' };
      assignProjectEvaluationRequest.mockRejectedValueOnce(error);
      const store = makeTestStore();

      await store.dispatch(assignProjectEvaluation({ projectVersionId: 84 }));

      expect(store.getState().projects.mutation).toEqual({
        operation: 'assign',
        status: 'failed',
        error,
      });
    });
  });

  describe('selectors', () => {
    it('selectProjectsList retorna a lista', () => {
      const items = [buildProject()];
      const state = { projects: buildSliceState({ list: { ...buildSliceState().list, items } }) };
      expect(selectProjectsList(state)).toEqual(items);
    });

    it('selectSelectedProject retorna o projeto selecionado', () => {
      const project = buildProject();
      const state = { projects: buildSliceState({ selected: project }) };
      expect(selectProjectsSelected(state)).toEqual(project);
    });

    it('selectProjectsListPagination retorna a paginação', () => {
      const pagination = buildPagination();
      const state = {
        projects: buildSliceState({ list: { ...buildSliceState().list, pagination } }),
      };
      expect(selectProjectsListPagination(state)).toEqual(pagination);
    });

    it('selectProjectsListError retorna o erro', () => {
      const error = buildApiError();
      const state = {
        projects: buildSliceState({ list: { ...buildSliceState().list, status: 'failed', error } }),
      };
      expect(selectProjectsListError(state)).toEqual(error);
    });

    it('selectProjectsListLoading é true somente em pending', () => {
      expect(
        selectProjectsListLoading({
          projects: buildSliceState({ list: { ...buildSliceState().list, status: 'idle' } }),
        }),
      ).toBe(false);
      expect(
        selectProjectsListLoading({
          projects: buildSliceState({ list: { ...buildSliceState().list, status: 'pending' } }),
        }),
      ).toBe(true);
      expect(
        selectProjectsListLoading({
          projects: buildSliceState({ list: { ...buildSliceState().list, status: 'succeeded' } }),
        }),
      ).toBe(false);
      expect(
        selectProjectsListLoading({
          projects: buildSliceState({ list: { ...buildSliceState().list, status: 'failed' } }),
        }),
      ).toBe(false);
    });

    it('selectProjectsListHasItems reflete se a lista está vazia', () => {
      const empty = { projects: buildSliceState() };
      const filled = {
        projects: {
          ...empty.projects,
          list: { ...empty.projects.list, items: [buildProject()] },
        },
      };

      expect(selectProjectsListHasItems(empty)).toBe(false);
      expect(selectProjectsListHasItems(filled)).toBe(true);
    });

    it('expõe status, operação, loading e erro da mutation', () => {
      const error = buildApiError({ status: 409 });
      const state = {
        projects: buildSliceState({
          mutation: { operation: 'assign', status: 'failed', error },
        }),
      };

      expect(selectProjectsMutationStatus(state)).toBe('failed');
      expect(selectProjectsMutationOperation(state)).toBe('assign');
      expect(selectProjectsMutationLoading(state)).toBe(false);
      expect(selectProjectsMutationError(state)).toEqual(error);
    });
  });
});

describe('projects slice — consulta e mutação da avaliação', () => {
  const evaluation = (versionId = 84): AssignedProjectEvaluation => ({
    id: versionId + 100,
    projectVersion: {
      id: versionId,
      projectId: 42,
      versionNumber: 1,
      status: 'under_review',
      submittedAt: null,
      createdAt: '2026-12-08T12:00:00Z',
    },
    project: { id: 42, ownerUserId: 7, title: 'Projeto de teste' },
    assignedTo: { userId: 11, fullName: 'Comitê', email: 'comite@niar.local', role: 'committee' },
    assignedBy: null,
    evaluatedBy: null,
    status: 'to_review',
    justification: null,
    certificationDecision: null,
    certificationReason: null,
    evaluatedAt: null,
    createdAt: '2026-12-08T12:00:00Z',
    updatedAt: '2026-12-08T12:00:00Z',
  });
  beforeEach(() => {
    getProjectEvaluationRequest.mockReset();
    evaluateProjectRequest.mockReset();
  });

  it('carrega o parecer sem substituir o projeto selecionado', async () => {
    getProjectEvaluationRequest.mockResolvedValueOnce(evaluation());
    const store = makeTestStore();
    const project = buildProject();
    store.dispatch(setSelectedProject(project));
    await store.dispatch(getProjectEvaluation(84));
    expect(store.getState().projects.selected).toEqual(project);
    expect(store.getState().projects.evaluation).toMatchObject({
      projectVersionId: 84,
      status: 'succeeded',
      error: null,
      data: { id: 184, status: 'to_review' },
    });
  });
  it('ignora resposta atrasada de outro projeto', async () => {
    let resolve!: (value: AssignedProjectEvaluation) => void;
    getProjectEvaluationRequest
      .mockReturnValueOnce(
        new Promise<AssignedProjectEvaluation>((done) => {
          resolve = done;
        }),
      )
      .mockResolvedValueOnce(evaluation(85));
    const store = makeTestStore();
    const first = store.dispatch(getProjectEvaluation(84));
    await store.dispatch(getProjectEvaluation(85));
    resolve(evaluation(84));
    await first;
    expect(store.getState().projects.evaluation).toMatchObject({
      projectVersionId: 85,
      status: 'succeeded',
      data: { id: 185 },
    });
  });
  it('ignora a consulta encerrada antes da resposta', async () => {
    let resolve!: (value: AssignedProjectEvaluation) => void;
    getProjectEvaluationRequest.mockReturnValueOnce(
      new Promise<AssignedProjectEvaluation>((done) => {
        resolve = done;
      }),
    );
    const store = makeTestStore();
    const pending = store.dispatch(getProjectEvaluation(84));
    store.dispatch(clearProjectEvaluation());
    resolve(evaluation());
    await pending;
    expect(store.getState().projects.evaluation).toEqual({
      projectVersionId: null,
      data: null,
      error: null,
      status: 'idle',
      requestId: null,
    });
  });
  it('registra o sucesso na mutation existente', async () => {
    evaluateProjectRequest.mockResolvedValueOnce({ ...evaluation(), status: 'project_approved' });
    const store = makeTestStore();
    await store.dispatch(
      evaluateProject({ projectVersionId: 84, evaluationId: 184, status: 'project_approved' }),
    );
    expect(store.getState().projects.mutation).toEqual({
      operation: 'evaluate',
      status: 'succeeded',
      error: null,
    });
    expect(store.getState().projects.evaluation.data).toBeNull();
  });
  it('preserva projeto e consulta no conflito, sem reenviar a decisão', async () => {
    getProjectEvaluationRequest.mockResolvedValueOnce(evaluation());
    evaluateProjectRequest.mockRejectedValueOnce({
      status: 409,
      message: API_MESSAGES.evaluationChanged,
    });
    const store = makeTestStore();
    const project = buildProject();
    store.dispatch(setSelectedProject(project));
    await store.dispatch(getProjectEvaluation(84));
    await store.dispatch(
      evaluateProject({ projectVersionId: 84, evaluationId: 184, status: 'project_approved' }),
    );
    expect(store.getState().projects.selected).toEqual(project);
    expect(store.getState().projects.evaluation.data?.id).toBe(184);
    expect(store.getState().projects.mutation).toEqual({
      operation: 'evaluate',
      status: 'failed',
      error: { status: 409, message: API_MESSAGES.evaluationChanged },
    });
    expect(evaluateProjectRequest).toHaveBeenCalledTimes(1);
  });
});
