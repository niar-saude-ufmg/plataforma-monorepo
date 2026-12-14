import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createProjectContext } from '../../tests/fixtures/project-context.fixture';
import { useProjectStart } from './use-project-start';

describe('useProjectStart', () => {
  it('exige título e conteúdo da origem selecionada antes de criar ou importar', async () => {
    const onImport = vi.fn();
    const goToStep = vi.fn();
    const { result } = renderHook(() => useProjectStart({
      project: createProjectContext({ title: '', goToStep }), onImport,
    }));
    await act(async () => result.current.navigation.onNext());
    expect(result.current.props.errors.title).toBe('Informe o título do projeto.');
    expect(goToStep).not.toHaveBeenCalled();
    expect(onImport).not.toHaveBeenCalled();
  });

  it('importa texto e avança automaticamente; preserva o conteúdo se a API falhar', async () => {
    const onImport = vi.fn().mockRejectedValueOnce(new Error('Falha na importação')).mockResolvedValueOnce(undefined);
    const goToStep = vi.fn();
    const { result } = renderHook(() => useProjectStart({
      project: createProjectContext({ title: 'Pesquisa', goToStep }), onImport,
    }));
    act(() => result.current.props.onSourceChange('text'));
    await act(async () => result.current.navigation.onNext());
    expect(result.current.props.errors.text).toBe('Informe o texto do projeto.');
    act(() => result.current.props.onTextChange('Resumo do projeto'));
    await act(async () => result.current.navigation.onNext());
    expect(goToStep).not.toHaveBeenCalled();
    expect(result.current.props.text).toBe('Resumo do projeto');
    await act(async () => result.current.navigation.onNext());
    expect(onImport).toHaveBeenCalledWith('text', 'Resumo do projeto');
    expect(goToStep).toHaveBeenCalledWith('questionnaire');
    expect(result.current.props.importing).toBe(false);
  });

  it('mantém o arquivo ao alternar origens e rejeita arquivos fora do formato', () => {
    const { result } = renderHook(() => useProjectStart({
      project: createProjectContext({ title: 'Pesquisa' }), onImport: vi.fn(),
    }));
    const file = new File(['conteúdo'], 'projeto.docx');
    act(() => { result.current.props.onFileChange(file); result.current.props.onSourceChange('text'); });
    act(() => result.current.props.onSourceChange('docx'));
    expect(result.current.props.file).toBe(file);
    act(() => result.current.props.onFileChange(new File(['x'], 'projeto.pdf')));
    expect(result.current.props.errors.file).toBe('Selecione um arquivo no formato .docx.');
    expect(result.current.props.file).toBeNull();
  });

  it('importa DOCX antes de avançar e permite corrigir a ausência do arquivo', async () => {
    const onImport = vi.fn().mockResolvedValue(undefined);
    const goToStep = vi.fn();
    const { result } = renderHook(() => useProjectStart({
      project: createProjectContext({ title: 'Pesquisa', goToStep }), onImport,
    }));
    act(() => result.current.props.onSourceChange('docx'));
    await act(async () => result.current.navigation.onNext());
    expect(result.current.props.errors.file).toBe('Selecione um arquivo .docx.');
    const file = new File(['conteúdo'], 'projeto.docx');
    act(() => result.current.props.onFileChange(file));
    await act(async () => result.current.navigation.onNext());
    expect(onImport).toHaveBeenCalledWith('docx', file);
    expect(goToStep).toHaveBeenCalledWith('questionnaire');
  });
});
