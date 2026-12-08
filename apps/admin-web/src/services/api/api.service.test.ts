import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { API_MESSAGES } from '@niar/contracts';
import { ACCESS_TOKEN_STORAGE_KEY } from '@niar/auth';
import { normalizeApiError, requestDownload, requestJson, toApiError } from './api.service';

const fetcher = vi.fn();
beforeEach(() => {
  vi.stubGlobal('fetch', fetcher);
  fetcher.mockReset();
  vi.stubEnv('VITE_ADMIN_API_URL', 'http://localhost:3333/api/admin');
  window.localStorage.setItem(ACCESS_TOKEN_STORAGE_KEY, 'test-token');
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  window.localStorage.clear();
});

describe('transporte comum da API', () => {
  it.each([400, 401, 403, 404, 409, 500])(
    'preserva o erro do backend no status %d',
    async (status) => {
      fetcher.mockResolvedValueOnce(
        Response.json({ error: API_MESSAGES.evaluationChanged }, { status }),
      );
      await expect(requestJson('/projects')).rejects.toEqual({
        status,
        message: API_MESSAGES.evaluationChanged,
      });
    },
  );
  it('envia Bearer e JSON no mesmo padrão para os domínios', async () => {
    fetcher.mockResolvedValueOnce(Response.json({ id: 1 }));
    await expect(
      requestJson('/users', { method: 'PATCH', body: JSON.stringify({ status: 'active' }) }),
    ).resolves.toEqual({ id: 1 });
    expect(fetcher).toHaveBeenCalledWith(
      'http://localhost:3333/api/admin/users',
      expect.objectContaining({
        method: 'PATCH',
        headers: { Authorization: 'Bearer test-token', 'Content-Type': 'application/json' },
        body: '{"status":"active"}',
      }),
    );
  });
  it('não fixa Content-Type multipart e permite cadastro público sem Bearer', async () => {
    fetcher.mockResolvedValueOnce(Response.json({ id: 2 }));
    const body = new FormData();
    body.set('full_name', 'Pesquisador');
    await requestJson('/users', { method: 'POST', body }, false);
    expect(fetcher.mock.calls[0][1]).toMatchObject({ headers: {}, body });
  });
  it('usa somente o fallback do contrato quando não existe resposta de rede', async () => {
    fetcher.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(requestJson('/users')).rejects.toEqual({ message: API_MESSAGES.networkError });
  });
  it('não exibe HTML ou inventa regra de negócio quando a resposta não é JSON', async () => {
    fetcher.mockResolvedValueOnce(new Response('<html>proxy indisponível</html>', { status: 502 }));
    await expect(requestJson('/users')).rejects.toEqual({
      status: 502,
      message: API_MESSAGES.operationFailed,
    });
  });
  it('informa resposta inválida no sucesso sem JSON', async () => {
    fetcher.mockResolvedValueOnce(new Response('invalid', { status: 200 }));
    await expect(requestJson('/users')).rejects.toEqual({
      status: 200,
      message: API_MESSAGES.invalidResponse,
    });
  });
  it('baixa arquivo autenticado preservando bytes e nome fornecido pela API', async () => {
    fetcher.mockResolvedValueOnce(
      new Response('pdf-content', {
        headers: { 'Content-Disposition': 'attachment; filename="relatorio.pdf"' },
      }),
    );
    const file = await requestDownload('/projects/1/documents/2/download', 'documento.pdf');
    expect(file.filename).toBe('relatorio.pdf');
    expect(await file.blob.text()).toBe('pdf-content');
  });
  it('não traduz respostas nem produz fieldErrors para formulários', () => {
    expect(
      normalizeApiError(400, { errors: [{ path: ['email'], message: 'mensagem recebida' }] }),
    ).toEqual({ status: 400, message: 'mensagem recebida' });
    expect(normalizeApiError(409, { error: 'conflito recebido' })).not.toHaveProperty(
      'fieldErrors',
    );
  });
  it('normaliza o erro para os thunks sem guardar Error no Redux', () => {
    expect(toApiError({ status: 403, message: 'sem permissão' })).toEqual({
      status: 403,
      message: 'sem permissão',
    });
    expect(toApiError(new Error('detalhe interno'))).toEqual({
      message: API_MESSAGES.operationFailed,
    });
  });
});
