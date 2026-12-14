import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createProjectContext } from '../../tests/fixtures/project-context.fixture';
import { projectSession } from '../../tests/fixtures/project-api.fixture';
import { FIAR_QUESTIONNAIRE } from '../../tests/fixtures/questionnaire.fixture';
import { idleOperation } from '../../types/api.types';
import { useProjectReview } from './use-project-review';

const sections = [
  { key: 'background', label: 'Contexto', required: true },
  { key: 'methods', label: 'Métodos', required: true },
  { key: 'references', label: 'Referências', required: false },
];

describe('useProjectReview', () => {
  it('usa o checklist persistido e encaminha a execução para a página', () => {
    const checklist = { items: [
      { id: 'context', item: 'Contexto', passed: true, note: '' },
      { id: 'methods', item: 'Métodos', passed: false, note: 'Descreva a análise.' },
    ] };
    const onRunQualityCheck = vi.fn();
    const onRetryQualityCheck = vi.fn();
    const project = createProjectContext({ title: 'Pesquisa piloto', session: projectSession({ quality_checklist: checklist }) });
    const { result } = renderHook(() => useProjectReview({
      project,
      questionnaire: null,
      values: { background: 'Texto preenchido', methods: '', references: '' },
      sections,
      projectTitleLabel: 'Título do projeto',
      qualityOperation: idleOperation(),
      onRunQualityCheck,
      onRetryQualityCheck,
    }));

    expect(result.current.props.status).toBe('succeeded');
    expect(result.current.props.results).toEqual([
      { id: 'context', title: 'Contexto', description: undefined, status: 'passed' },
      { id: 'methods', title: 'Métodos', description: 'Descreva a análise.', status: 'failed' },
    ]);
    expect(result.current.props.projectProgress).toEqual({
      total: 4,
      answered: 2,
      requiredTotal: 3,
      pending: [
        { label: 'Métodos', required: true },
        { label: 'Referências', required: false },
      ],
    });

    act(() => result.current.props.onRunChecklist());
    expect(onRunQualityCheck).toHaveBeenCalledOnce();
  });

  it('reflete carregamento e falha pela operação Redux', () => {
    const project = createProjectContext();
    const options = {
      project,
      questionnaire: null,
      values: { background: 'Texto' },
      sections,
      projectTitleLabel: 'Título do projeto',
      onRunQualityCheck: vi.fn(),
      onRetryQualityCheck: vi.fn(),
    };
    const pending = renderHook(() => useProjectReview({ ...options, qualityOperation: { ...idleOperation(), status: 'pending' } }));
    expect(pending.result.current.props.status).toBe('pending');
    expect(pending.result.current.props.disabled).toBe(true);
    pending.unmount();

    const failed = renderHook(() => useProjectReview({
      ...options,
      qualityOperation: { ...idleOperation(), status: 'failed', error: { message: 'Erro de revisão' } },
    }));
    expect(failed.result.current.props.status).toBe('failed');
    expect(failed.result.current.props.disabled).toBe(false);
    expect(failed.result.current.props.error).toBe('Erro de revisão');
    expect(failed.result.current.props.onRetry).toBe(options.onRetryQualityCheck);
  });

  it('mantém o progresso FIAR local e oculta o bloco quando o formulário não está no fluxo', () => {
    const project = createProjectContext();
    const { result } = renderHook(() => useProjectReview({
      project: { ...project, steps: project.steps.filter(({ key }) => key !== 'questionnaire') },
      questionnaire: { definition: FIAR_QUESTIONNAIRE.definition_json, answers: null },
      values: {}, sections,
      projectTitleLabel: 'Título do projeto',
      qualityOperation: idleOperation(),
      onRunQualityCheck: vi.fn(),
      onRetryQualityCheck: vi.fn(),
    }));
    expect(result.current.props.onReviewQuestionnaire).toBeUndefined();
    expect(result.current.props.progress).toBeNull();
  });

  it('mantém a navegação da revisão independente do estado da checklist', () => {
    const goNext = vi.fn();
    const onNavigateToProjects = vi.fn();
    const project = createProjectContext({ title: 'Pesquisa piloto', goNext, onNavigateToProjects });
    const { result } = renderHook(() => useProjectReview({
      project,
      questionnaire: null,
      values: { background: 'Contexto', methods: 'Métodos', references: 'Referências' },
      sections,
      projectTitleLabel: 'Título do projeto',
      qualityOperation: idleOperation(), onRunQualityCheck: vi.fn(),
      onRetryQualityCheck: vi.fn(),
    }));

    act(() => result.current.navigation.onNext());
    act(() => result.current.navigation.onExit());
    expect(goNext).toHaveBeenCalledOnce();
    expect(onNavigateToProjects).toHaveBeenCalledOnce();
  });

  it('pede confirmação antes de entrar na engenharia com pendências e cancelar permanece na revisão', () => {
    const goNext = vi.fn();
    const project = createProjectContext({ title: 'Pesquisa piloto', goNext, activeStep: 3, furthestStep: 3 });
    const { result } = renderHook(() => useProjectReview({
      project,
      questionnaire: { definition: FIAR_QUESTIONNAIRE.definition_json, answers: null },
      values: { background: 'Contexto preenchido', methods: '', references: '' },
      sections,
      projectTitleLabel: 'Título do projeto',
      qualityOperation: idleOperation(),
      onRunQualityCheck: vi.fn(),
      onRetryQualityCheck: vi.fn(),
    }));

    act(() => result.current.navigation.onNext());
    expect(result.current.props.continueConfirmationOpen).toBe(true);
    expect(goNext).not.toHaveBeenCalled();

    act(() => result.current.props.onCancelContinue());
    expect(result.current.props.continueConfirmationOpen).toBe(false);
    expect(goNext).not.toHaveBeenCalled();
  });

  it('pede confirmação para itens sinalizados pela revisão mesmo com todos os campos preenchidos', () => {
    const goNext = vi.fn();
    const project = createProjectContext({
      title: 'Pesquisa piloto',
      goNext,
      activeStep: 3,
      furthestStep: 3,
      session: projectSession({ quality_checklist: { items: [
        { id: 'context', item: 'Contexto', passed: false, note: 'Rever conteúdo da seção.' },
      ] } }),
    });
    const { result } = renderHook(() => useProjectReview({
      project,
      questionnaire: null,
      values: { background: 'Contexto preenchido', methods: 'Métodos preenchidos', references: 'Referências preenchidas' },
      sections,
      projectTitleLabel: 'Título do projeto',
      qualityOperation: idleOperation(),
      onRunQualityCheck: vi.fn(),
      onRetryQualityCheck: vi.fn(),
    }));

    act(() => result.current.navigation.onNext());

    expect(result.current.props.projectProgress?.pending).toEqual([]);
    expect(result.current.props.continueConfirmationOpen).toBe(true);
    expect(goNext).not.toHaveBeenCalled();
  });

  it('avança direto se engenharia já foi visitada', () => {
    const goNext = vi.fn();
    const project = createProjectContext({ title: 'Pesquisa piloto', goNext, activeStep: 3, furthestStep: 4 });
    const { result } = renderHook(() => useProjectReview({
      project,
      questionnaire: { definition: FIAR_QUESTIONNAIRE.definition_json, answers: null },
      values: { background: 'Contexto preenchido', methods: '', references: '' },
      sections,
      projectTitleLabel: 'Título do projeto',
      qualityOperation: idleOperation(),
      onRunQualityCheck: vi.fn(),
      onRetryQualityCheck: vi.fn(),
    }));

    act(() => result.current.navigation.onNext());
    expect(goNext).toHaveBeenCalledOnce();
    expect(result.current.props.continueConfirmationOpen).toBe(false);
  });
});
