import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createProjectContext } from '../../tests/fixtures/project-context.fixture';
import { useProjectStart } from './use-project-start';

afterEach(() => vi.useRealTimers());
describe('useProjectStart', () => {
  it.each(['blank', 'text', 'docx'] as const)('avança pela base sem exigir conteúdo em %s', (source) => {
    const goToStep = vi.fn();
    const { result } = renderHook(() => useProjectStart({ project: createProjectContext({ goToStep }) }));
    act(() => result.current.props.onSourceChange(source));
    act(() => result.current.navigation.onNext());
    expect(goToStep).toHaveBeenCalledWith('questionnaire');
  });
  it('preserva texto e arquivo ao alternar as origens e valida o formato no hook', () => {
    const { result } = renderHook(() => useProjectStart({ project: createProjectContext() }));
    const file = new File(['conteúdo'], 'projeto.docx');
    act(() => {
      result.current.props.onTextChange('Resumo do projeto');
      result.current.props.onFileChange(file);
      result.current.props.onSourceChange('text');
    });
    act(() => result.current.props.onSourceChange('docx'));
    expect(result.current.props.text).toBe('Resumo do projeto');
    expect(result.current.props.file).toBe(file);
    act(() => result.current.props.onFileChange(new File(['x'], 'projeto.pdf')));
    expect(result.current.error).toBe('invalidFile');
    expect(result.current.props.file).toBeNull();
  });
  it('cancela a simulação ao sair da etapa e evita navegação tardia', async () => {
    vi.useFakeTimers();
    const goToStep = vi.fn();
    const { result, rerender } = renderHook(({ activeStep }) => useProjectStart({
      project: createProjectContext({ activeStep, goToStep }),
    }), { initialProps: { activeStep: 0 } });
    act(() => { result.current.props.onSourceChange('text'); result.current.props.onTextChange('Resumo'); });
    act(() => result.current.navigation.onNext());
    expect(result.current.props.importing).toBe(true);
    rerender({ activeStep: 2 });
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
    expect(goToStep).not.toHaveBeenCalled();
    expect(result.current.props.importing).toBe(false);
  });
});
