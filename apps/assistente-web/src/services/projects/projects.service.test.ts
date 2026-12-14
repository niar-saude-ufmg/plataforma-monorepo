import { beforeEach, describe, expect, it, vi } from 'vitest';
import { saveProjectDraftRequest, submitForReviewRequest } from './projects.service';

describe('submitForReviewRequest', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    global.fetch = vi.fn();
  });

  it('retorna a confirmação da submissão sem baixar o documento', async () => {
    const acknowledgement = { submitted: true, project_id: 9, version_number: 1 };
    (global.fetch as any).mockResolvedValueOnce(Response.json(acknowledgement));

    const result = await submitForReviewRequest(42);

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/assistente/projects/42/submit-for-review'),
      expect.objectContaining({ method: 'POST' }),
    );
    expect(result).toEqual(acknowledgement);
  });

  it('propaga erro HTTP com detail string', async () => {
    (global.fetch as any).mockResolvedValueOnce(new Response(
      JSON.stringify({ detail: 'Script inválido' }),
      { status: 400 },
    ));

    await expect(submitForReviewRequest(42)).rejects.toMatchObject({ message: 'Script inválido' });
  });

  it('preserva message e issues do erro HTTP', async () => {
    (global.fetch as any).mockResolvedValueOnce(new Response(
      JSON.stringify({ detail: { message: 'O script contém problemas', issues: ['DDL detectado', 'Função perigosa'] } }),
      { status: 400 },
    ));

    await expect(submitForReviewRequest(42)).rejects.toMatchObject({
      message: expect.stringMatching(/O script contém problemas[\s\S]*DDL detectado[\s\S]*Função perigosa/),
    });
  });

  it('propaga erro de conexão', async () => {
    (global.fetch as any).mockRejectedValueOnce(new TypeError('Failed to fetch'));

    await expect(submitForReviewRequest(42)).rejects.toMatchObject({
      message: 'Não foi possível conectar ao servidor.',
    });
  });
});

describe('saveProjectDraftRequest', () => {
  it('envia seções e respostas do questionário no mesmo endpoint de rascunho', async () => {
    const payload = { title: 'Pesquisa', section_data: { background: 'Contexto', _questionnaire: { questionnaire_id: 7, sections: {} } } };
    const fetcher = vi.fn().mockResolvedValue(Response.json({ id: 12, ...payload }));
    vi.stubGlobal('fetch', fetcher);
    try {
      const result = await saveProjectDraftRequest(12, payload);
      expect(fetcher).toHaveBeenCalledWith(expect.stringContaining('/projects/12/save-draft'), expect.objectContaining({
        method: 'POST', body: JSON.stringify(payload),
      }));
      expect(result.section_data).toEqual(payload.section_data);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
