import { API_MESSAGES } from '@niar/contracts';
import { normalizeApiError } from '../api/api.service';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ACCESS_TOKEN_STORAGE_KEY } from '@niar/auth';
import {
  assignProjectEvaluationRequest,
  getProjectEvaluationRequest,
  evaluateProjectRequest,
  getProjectRequest,
  getProjectsRequest,
  downloadProjectDocumentRequest,
  toProjectListPagination,
  toProject,
} from './projects.service';

const rawProjectFromApi = {
  id: 42,
  project_version_id: 84,
  title: 'Pareamento oncológico',
  updated_at: '2026-09-25T12:00:00.000Z',
  researcher: {
    id: 10,
    full_name: 'João Silva',
    email: 'joao@niar.local',
  },
  status: [
    {
      code: 'submitted_to_committee',
      label: 'Enviado à comissão',
      version_number: 1,
      created_at: '2026-09-20T10:00:00.000Z',
      notes: null,
    },
  ],
  documents: [
    {
      id: 101,
      version_number: 1,
      document_type: 'project_docx',
      original_filename: 'projeto-v1.docx',
      created_at: '2026-09-20T10:00:00.000Z',
      download_url: '/api/admin/projects/42/documents/101/download',
    },
  ],
  evaluation_status: 'waiting',
  evaluations: [
    {
      id: 88,
      project_version_id: 84,
      assigned_to_user_id: 31,
      version_number: 1,
      status: 'to_review',
      assigned_to: {
        user_id: 31,
        full_name: 'Avaliador 31',
        email: 'auditor31@niar.local',
        role: 'auditor',
      },
      assigned_by: {
        user_id: 20,
        full_name: 'Administrador',
        email: 'admin20@niar.local',
        role: 'admin',
      },
      justification: null,
      certification_decision: null,
      certification_reason: null,
      evaluated_at: null,
      updated_at: '2026-09-22T10:00:00.000Z',
    },
  ],
};

const rawListResponse = {
  items: [rawProjectFromApi],
  pagination: {
    page: 1,
    page_size: 20,
    total_items: 1,
    total_pages: 1,
  },
};

const rawAssignmentResponse = {
  id: 50,
  project_version: {
    id: 84,
    project_id: 42,
    version_number: 2,
    status: 'under_review',
    submitted_at: '2026-10-01T12:00:00.000Z',
    created_at: '2026-09-30T12:00:00.000Z',
  },
  project: { id: 42, owner_user_id: 7, title: 'Projeto de pesquisa' },
  assigned_to: {
    user_id: 12,
    full_name: 'Joana Comitê',
    email: 'joana@niar.local',
    role: 'committee',
  },
  assigned_by: {
    user_id: 1,
    full_name: 'Administrador',
    email: 'admin@niar.local',
    role: 'admin',
  },
  evaluated_by: null,
  status: 'to_review',
  justification: null,
  certification_decision: null,
  certification_reason: null,
  evaluated_at: null,
  created_at: '2026-10-02T10:00:00.000Z',
  updated_at: '2026-10-02T10:00:00.000Z',
};

function mockFetchOnce(response: { ok: boolean; status: number; json?: () => Promise<unknown> }) {
  const fetchMock = vi.fn().mockResolvedValueOnce({
    ok: response.ok,
    status: response.status,
    json: response.json ?? (async () => undefined),
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('projects service', () => {
  beforeEach(() => {
    window.localStorage.setItem(ACCESS_TOKEN_STORAGE_KEY, 'fake-token');
    vi.stubEnv('VITE_ADMIN_API_URL', 'http://localhost:3333/api/admin');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  describe('toProject', () => {
    it('converte todos os campos para camelCase', () => {
      const project = toProject(rawProjectFromApi);

      expect(project).toEqual({
        id: 42,
        projectVersionId: 84,
        title: 'Pareamento oncológico',
        updatedAt: '2026-09-25T12:00:00.000Z',
        researcher: {
          id: 10,
          fullName: 'João Silva',
          email: 'joao@niar.local',
        },
        status: [
          {
            code: 'submitted_to_committee',
            label: 'Enviado à comissão',
            versionNumber: 1,
            createdAt: '2026-09-20T10:00:00.000Z',
            notes: null,
          },
        ],
        documents: [
          {
            id: 101,
            versionNumber: 1,
            documentType: 'project_docx',
            originalFilename: 'projeto-v1.docx',
            createdAt: '2026-09-20T10:00:00.000Z',
          },
        ],
        evaluationStatus: 'waiting',
        evaluations: [
          {
            id: 88,
            projectVersionId: 84,
            assignedToUserId: 31,
            versionNumber: 1,
            status: 'to_review',
            justification: null,
            certificationDecision: null,
            certificationReason: null,
            evaluatedAt: null,
            updatedAt: '2026-09-22T10:00:00.000Z',
          },
        ],
      });
    });

    it('não inclui evaluationStatus/evaluations quando a API não os envia (researcher)', () => {
      const { evaluation_status, evaluations, ...rawResearcher } = rawProjectFromApi;

      const project = toProject(rawResearcher);

      expect(project).not.toHaveProperty('evaluationStatus');
      expect(project).not.toHaveProperty('evaluations');
    });
  });

  describe('toProjectListPagination', () => {
    it('converte page_size, total_items e total_pages para camelCase', () => {
      expect(
        toProjectListPagination({
          page: 2,
          page_size: 10,
          total_items: 42,
          total_pages: 5,
        }),
      ).toEqual({
        page: 2,
        pageSize: 10,
        totalItems: 42,
        totalPages: 5,
      });
    });
  });

  describe('getProjectsRequest', () => {
    it('retorna items e pagination quando a API responde 200', async () => {
      mockFetchOnce({
        ok: true,
        status: 200,
        json: async () => rawListResponse,
      });

      const result = await getProjectsRequest({ page: 1, pageSize: 20 });

      expect(result.items).toHaveLength(1);
      expect(result.items[0].id).toBe(42);
      expect(result.pagination).toEqual({
        page: 1,
        pageSize: 20,
        totalItems: 1,
        totalPages: 1,
      });
    });

    it('envia o token no header Authorization', async () => {
      const fetchMock = mockFetchOnce({
        ok: true,
        status: 200,
        json: async () => rawListResponse,
      });

      await getProjectsRequest({});

      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/projects'),
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: 'Bearer fake-token',
          }),
        }),
      );
    });

    it('monta a query string com todos os filtros suportados pela listagem', async () => {
      const fetchMock = mockFetchOnce({
        ok: true,
        status: 200,
        json: async () => rawListResponse,
      });

      await getProjectsRequest({
        page: 2,
        pageSize: 10,
        status: 'under_review',
        evaluationStatus: 'project_approved',
        submittedFrom: '2026-09-01',
        submittedTo: '2026-09-30',
        updatedFrom: '2026-09-01T00:00:00.000Z',
        updatedTo: '2026-09-30T23:59:59.999Z',
        versionNumber: 2,
        documentType: 'project_docx',
        hasDocument: true,
        search: 'oncologia',
        orderBy: 'title',
        orderDirection: 'asc',
      });

      const url = String(fetchMock.mock.calls[0][0]);
      expect(url).toContain('page=2');
      expect(url).toContain('page_size=10');
      expect(url).toContain('status=under_review');
      expect(url).toContain('evaluation_status=project_approved');
      expect(url).not.toContain('evaluation_context');
      expect(url).toContain('submitted_from=2026-09-01');
      expect(url).toContain('submitted_to=2026-09-30');
      expect(url).toContain('updated_from=2026-09-01T00%3A00%3A00.000Z');
      expect(url).toContain('updated_to=2026-09-30T23%3A59%3A59.999Z');
      expect(url).toContain('version_number=2');
      expect(url).toContain('document_type=project_docx');
      expect(url).toContain('has_document=true');
      expect(url).toContain('search=oncologia');
      expect(url).toContain('order_by=title');
      expect(url).toContain('order_direction=asc');
    });

    it('não inclui parâmetros ausentes na query string', async () => {
      const fetchMock = mockFetchOnce({
        ok: true,
        status: 200,
        json: async () => rawListResponse,
      });

      await getProjectsRequest({});

      const url = String(fetchMock.mock.calls[0][0]);
      expect(url).not.toContain('page=');
      expect(url).not.toContain('page_size=');
      expect(url).not.toContain('evaluation_status=');
      expect(url).not.toContain('?');
    });

    it('não envia researcher_id na URL (escopo é do backend)', async () => {
      const fetchMock = mockFetchOnce({
        ok: true,
        status: 200,
        json: async () => rawListResponse,
      });

      await getProjectsRequest({ page: 1 });

      const url = String(fetchMock.mock.calls[0][0]);
      expect(url).not.toContain('researcher_id');
    });

    it('lança ApiError 401 quando o backend responde 401', async () => {
      mockFetchOnce({ ok: false, status: 401, json: async () => ({}) });

      await expect(getProjectsRequest({})).rejects.toMatchObject({
        status: 401,
      });
    });

    it('lança ApiError 403 quando o backend responde 403', async () => {
      mockFetchOnce({ ok: false, status: 403, json: async () => ({}) });

      await expect(getProjectsRequest({})).rejects.toMatchObject({
        status: 403,
      });
    });

    it('lança ApiError 500 quando o backend responde 500', async () => {
      mockFetchOnce({ ok: false, status: 500, json: async () => ({}) });

      await expect(getProjectsRequest({})).rejects.toMatchObject({
        status: 500,
      });
    });

    it('propaga erro de rede sem resposta HTTP', async () => {
      vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new TypeError('Failed to fetch')));

      await expect(getProjectsRequest({})).rejects.toBeDefined();
    });
  });

  describe('getProjectRequest', () => {
    it('retorna um projeto mapeado quando o backend responde 200', async () => {
      mockFetchOnce({
        ok: true,
        status: 200,
        json: async () => rawProjectFromApi,
      });

      const project = await getProjectRequest(42);

      expect(project.id).toBe(42);
      expect(project.researcher.fullName).toBe('João Silva');
      expect(project.status).toHaveLength(1);
    });

    it('chama a URL com o id do projeto', async () => {
      const fetchMock = mockFetchOnce({
        ok: true,
        status: 200,
        json: async () => rawProjectFromApi,
      });

      await getProjectRequest(42);

      expect(String(fetchMock.mock.calls[0][0])).toContain('/projects/42');
    });

    it('envia o token no header Authorization', async () => {
      const fetchMock = mockFetchOnce({
        ok: true,
        status: 200,
        json: async () => rawProjectFromApi,
      });

      await getProjectRequest(42);

      expect(fetchMock).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: 'Bearer fake-token',
          }),
        }),
      );
    });

    it('lança ApiError 404 quando o projeto não existe', async () => {
      mockFetchOnce({ ok: false, status: 404, json: async () => ({}) });

      await expect(getProjectRequest(99999)).rejects.toMatchObject({
        status: 404,
      });
    });
  });

  describe('downloadProjectDocumentRequest', () => {
    it('baixa o documento usando os ids do projeto e do documento', async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response('docx-fake', {
          status: 200,
          headers: { 'Content-Disposition': 'attachment; filename=projeto.docx' },
        }),
      );
      vi.stubGlobal('fetch', fetchMock);

      const result = await downloadProjectDocumentRequest(42, 101);

      expect(fetchMock).toHaveBeenCalledWith(
        'http://localhost:3333/api/admin/projects/42/documents/101/download',
        expect.objectContaining({
          headers: expect.objectContaining({ Authorization: 'Bearer fake-token' }),
        }),
      );
      expect(result.filename).toBe('projeto.docx');
      expect(await result.blob.text()).toBe('docx-fake');
    });

    it('preserva a mensagem de documento retornada pela API', () => {
      expect(normalizeApiError(404, { error: API_MESSAGES.projectDocumentNotFound })).toEqual({
        status: 404,
        message: API_MESSAGES.projectDocumentNotFound,
      });
    });
  });

  describe('assignProjectEvaluationRequest', () => {
    it('envia o ID da versão e o membro selecionado e normaliza a resposta', async () => {
      const fetchMock = mockFetchOnce({
        ok: true,
        status: 201,
        json: async () => rawAssignmentResponse,
      });

      const result = await assignProjectEvaluationRequest({
        projectVersionId: 84,
        assignedToUserId: 12,
      });

      expect(fetchMock).toHaveBeenCalledWith(
        'http://localhost:3333/api/admin/project-versions/84/evaluation',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ assigned_to_user_id: 12 }),
        }),
      );
      expect(result).toMatchObject({
        id: 50,
        projectVersion: { id: 84, projectId: 42, versionNumber: 2 },
        assignedTo: { userId: 12, fullName: 'Joana Comitê' },
        status: 'to_review',
      });
    });

    it('envia objeto vazio na autoatribuição', async () => {
      const fetchMock = mockFetchOnce({
        ok: true,
        status: 201,
        json: async () => rawAssignmentResponse,
      });

      await assignProjectEvaluationRequest({ projectVersionId: 84 });

      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/project-versions/84/evaluation'),
        expect.objectContaining({ body: '{}' }),
      );
    });

    it('normaliza conflito e falha de rede', async () => {
      mockFetchOnce({
        ok: false,
        status: 409,
        json: async () => ({ error: 'Esta versão já possui uma avaliação atribuída' }),
      });

      await expect(assignProjectEvaluationRequest({ projectVersionId: 84 })).rejects.toEqual({
        status: 409,
        message: API_MESSAGES.evaluationAlreadyAssigned,
      });

      vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new TypeError('Failed to fetch')));
      await expect(assignProjectEvaluationRequest({ projectVersionId: 84 })).rejects.toEqual(
        normalizeApiError('FETCH_ERROR'),
      );
    });

    it.each([
      [400, 'Selecione um membro ativo do Comitê.'],
      [401, 'Sessão expirada. Faça login novamente.'],
      [403, 'Você não tem permissão para atribuir esta avaliação.'],
      [404, 'Versão do projeto não encontrada.'],
    ])('normaliza o erro HTTP %d', async (status, message) => {
      mockFetchOnce({
        ok: false,
        status,
        json: async () => ({ error: message }),
      });

      await expect(assignProjectEvaluationRequest({ projectVersionId: 84 })).rejects.toEqual({
        status,
        message,
      });
    });
  });

  describe('normalizeApiError', () => {
    it.each([
      [401, 'Sessão expirada. Faça login novamente.'],
      [403, 'Você não tem acesso a estes projetos.'],
      [404, 'Projeto não encontrado.'],
      [500, 'Erro no servidor. Tente novamente.'],
    ])('preserva a mensagem retornada pela API no status %d', (status, expected) => {
      const error = normalizeApiError(status, { error: expected });
      expect(error.status).toBe(status);
      expect(error.message).toBe(expected);
    });

    it('usa mensagem genérica para status desconhecido', () => {
      const error = normalizeApiError(418, undefined);
      expect(error.status).toBe(418);
      expect(error.message).toContain('Não foi possível');
    });

    it('aceita status como string (fallback do thunk) sem quebrar', () => {
      const error = normalizeApiError('UNKNOWN_ERROR', undefined);
      expect(error.status).toBeUndefined();
      expect(error.message).toContain('Não foi possível');
    });
  });
  describe('consulta e decisão de avaliação', () => {
    it('consulta pelo ID da versão e reutiliza o normalizador da atribuição', async () => {
      const fetcher = mockFetchOnce({
        ok: true,
        status: 200,
        json: async () => rawAssignmentResponse,
      });
      const result = await getProjectEvaluationRequest(84);
      expect(fetcher).toHaveBeenCalledWith(
        'http://localhost:3333/api/admin/project-versions/84/evaluation',
        expect.objectContaining({ headers: { Authorization: 'Bearer fake-token' } }),
      );
      expect(result).toMatchObject({ id: 50, projectVersion: { id: 84 }, status: 'to_review' });
      expect(result).not.toHaveProperty('roundNumber');
      expect(result).not.toHaveProperty('deliveryNumber');
    });
    it('envia apenas a decisão e seus identificadores, sem responsável, rodada ou entrega', async () => {
      const fetcher = mockFetchOnce({
        ok: true,
        status: 200,
        json: async () => ({ ...rawAssignmentResponse, status: 'project_changes_requested' }),
      });
      await evaluateProjectRequest({
        projectVersionId: 84,
        evaluationId: 50,
        status: 'project_changes_requested',
        justification: 'Detalhar metodologia.',
      });
      expect(fetcher).toHaveBeenCalledWith(
        'http://localhost:3333/api/admin/project-versions/84/evaluation',
        expect.objectContaining({
          method: 'PUT',
          body: JSON.stringify({
            evaluation_id: 50,
            status: 'project_changes_requested',
            justification: 'Detalhar metodologia.',
          }),
        }),
      );
    });
    it('envia certificação e motivo ao aprovar relatório sem certificado', async () => {
      const fetcher = mockFetchOnce({
        ok: true,
        status: 200,
        json: async () => ({ ...rawAssignmentResponse, status: 'report_approved' }),
      });
      await evaluateProjectRequest({
        projectVersionId: 84,
        evaluationId: 50,
        status: 'report_approved',
        certificationDecision: 'not_granted',
        certificationReason: 'Critérios não atendidos.',
      });
      expect(JSON.parse(String(fetcher.mock.calls[0][1].body))).toEqual({
        evaluation_id: 50,
        status: 'report_approved',
        certification_decision: 'not_granted',
        certification_reason: 'Critérios não atendidos.',
      });
    });
    it('preserva a mensagem de conflito sem usar a mensagem de atribuição', async () => {
      mockFetchOnce({
        ok: false,
        status: 409,
        json: async () => ({ error: API_MESSAGES.evaluationChanged }),
      });
      await expect(
        evaluateProjectRequest({
          projectVersionId: 84,
          evaluationId: 50,
          status: 'project_approved',
        }),
      ).rejects.toEqual({ status: 409, message: API_MESSAGES.evaluationChanged });
    });
  });
});
