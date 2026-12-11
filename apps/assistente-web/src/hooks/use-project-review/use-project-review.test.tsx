import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createProjectContext } from '../../tests/fixtures/project-context.fixture';
import { FIAR_QUESTIONNAIRE } from '../../tests/fixtures/questionnaire.fixture';
import { useProjectReview } from './use-project-review';

afterEach(() => vi.useRealTimers());
describe('useProjectReview', () => {
  it('verifica a escrita atual e descarta resultados quando ela é alterada', async () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ values }) => useProjectReview({
      project: createProjectContext(), questionnaire: null, values,
    }), { initialProps: { values: { background: 'Texto escrito na etapa de projeto' } } });
    act(() => result.current.props.onRunChecklist());
    expect(result.current.props.status).toBe('pending');
    await act(async () => { await vi.advanceTimersByTimeAsync(800); });
    expect(result.current.props.status).toBe('succeeded');
    expect(result.current.props.results.length).toBeGreaterThan(1);
    rerender({ values: { background: 'Texto alterado' } });
    expect(result.current.props.status).toBe('idle');
    expect(result.current.props.results).toEqual([]);
  });
  it('apresenta falha sem texto sem bloquear a navegação da revisão', () => {
    const goNext = vi.fn();
    const onNavigateToProjects = vi.fn();
    const { result } = renderHook(() => useProjectReview({
      project: { ...createProjectContext(), goNext, goBack: vi.fn() }, questionnaire: null, values: {},
    }));
    act(() => result.current.props.onRunChecklist());
    expect(result.current.props.status).toBe('failed');
    act(() => result.current.navigation.onNext());
    expect(goNext).toHaveBeenCalledOnce();
    // Sair é navegação, não uma nova operação de salvamento.
    const exit = renderHook(() => useProjectReview({ project: createProjectContext({ onNavigateToProjects }), questionnaire: null, values: {} }));
    act(() => exit.result.current.navigation.onExit());
    expect(onNavigateToProjects).toHaveBeenCalledOnce();
  });
  it('omite formulário da revisão quando ele não está nas etapas do projeto', () => {
    const context = createProjectContext();
    const { result } = renderHook(() => useProjectReview({
      project: { ...context, steps: context.steps.filter(({ key }) => key !== 'questionnaire') },
      questionnaire: { definition: FIAR_QUESTIONNAIRE.definition_json, answers: null }, values: {},
    }));
    expect(result.current.props.onReviewQuestionnaire).toBeUndefined();
    expect(result.current.props.progress).toBeNull();
  });
});
