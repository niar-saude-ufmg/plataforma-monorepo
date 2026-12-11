import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FIAR_QUESTIONNAIRE } from '../../tests/fixtures/questionnaire.fixture';
import { createProjectContext } from '../../tests/fixtures/project-context.fixture';
import { useProjectQuestionnaire } from './use-project-questionnaire';

describe('useProjectQuestionnaire', () => {
  it('controla a subetapa selecionada e persiste sua posição pelo callback recebido', async () => {
    const onSaveDraft = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() => useProjectQuestionnaire({
      questionnaire: FIAR_QUESTIONNAIRE,
      project: createProjectContext({
        onSaveDraft,
      }),
    }));

    await waitFor(() => expect(result.current.navigation.activeIndex).toBe(0));
    const destination = result.current.navigation.activeIndex + 1;
    await act(async () => { await result.current.navigation.onSelectStep(destination); });

    await waitFor(() => expect(result.current.navigation.activeIndex).toBe(destination));
    expect(onSaveDraft).toHaveBeenCalledWith(
      'questionnaire',
      expect.objectContaining({ _questionnaire: expect.any(Object) }),
    );
  });

  it('envia falhas de persistência ao handler externo', async () => {
    const onError = vi.fn();
    const { result } = renderHook(() => useProjectQuestionnaire({
      questionnaire: FIAR_QUESTIONNAIRE,
      project: createProjectContext({
        onSaveDraft: vi.fn().mockRejectedValue(new Error('Falha ao atualizar rascunho')),
        onError,
      }),
    }));

    await act(async () => { await result.current.navigation.onSelectStep(1); });
    await waitFor(() => expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Falha ao atualizar rascunho' }),
      'Não foi possível salvar o projeto.',
    ));
  });
});
