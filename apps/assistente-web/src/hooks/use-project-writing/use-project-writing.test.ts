import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createProjectContext } from '../../tests/fixtures/project-context.fixture';
import { useProjectWriting } from './use-project-writing';

describe('useProjectWriting', () => {
  it('controla a seção e seus valores sem conexão com store ou API', async () => {
    const onSaveDraft = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() => useProjectWriting({
      project: createProjectContext({ onSaveDraft }),
    }));

    expect(result.current.props.preview.activeSectionKey).toBe('background');
    await act(async () => {
      await result.current.navigation.onSelectStep(2);
      result.current.props.onChangeSection('objectives', 'Objetivo principal');
    });

    await waitFor(() => expect(result.current.props.preview.activeSectionKey).toBe('objectives'));
    expect(result.current.props.preview.values.objectives).toBe('Objetivo principal');
    expect(result.current.navigation.next?.label).toBe('Fontes de Dados');
    expect(onSaveDraft).toHaveBeenCalledWith('project', { _current_section: 'objectives' });
  });

  it('salva antes de voltar e avançar entre seções e etapas principais', async () => {
    const onSaveDraft = vi.fn().mockResolvedValue(undefined);
    const onGoToReview = vi.fn().mockResolvedValue(undefined);
    const onGoToPreviousStep = vi.fn();
    const { result } = renderHook(() => useProjectWriting({
      project: createProjectContext({ onSaveDraft, goToStep: onGoToReview, onActivateStep: onGoToPreviousStep }),
    }));

    act(() => result.current.navigation.onBack());
    await waitFor(() => expect(onGoToPreviousStep).toHaveBeenCalledOnce());
    expect(onSaveDraft).toHaveBeenCalledWith('start', { _current_section: 'background' });

    act(() => result.current.navigation.onNext());
    await waitFor(() => expect(result.current.props.preview.activeSectionKey).toBe('research_questions'));
    expect(onSaveDraft).toHaveBeenLastCalledWith('project', { _current_section: 'research_questions' });
  });
});
