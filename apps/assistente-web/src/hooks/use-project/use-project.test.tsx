import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FIAR_QUESTIONNAIRE } from '../../tests/fixtures/questionnaire.fixture';
import { idleOperation } from '../../types/api.types';
import { projectSession } from '../../tests/fixtures/project-api.fixture';
import { useProjectSteps } from '../../pages/Project/Project.steps';
import { useProject } from './use-project';
import { useProjectDataEngineering, type ProjectDataEngineeringOptions } from '../use-project-data-engineering/use-project-data-engineering';

const dataEngineeringOptions = (session: ReturnType<typeof projectSession>): ProjectDataEngineeringOptions => ({
  session,
  datasets: [], schema: null, versions: [],
  datasetsOperation: idleOperation(), schemaOperation: idleOperation(), cleaningOperation: idleOperation(),
  planningOperation: idleOperation(), scriptOperation: idleOperation(), validationOperation: idleOperation(),
  versionsOperation: idleOperation(), submissionOperation: idleOperation(),
  onLoadDatasets: vi.fn(), onSelectDataset: vi.fn().mockResolvedValue(session),
  onSessionChange: vi.fn(), onUpdateSession: vi.fn().mockResolvedValue(session),
  onStartPlanning: vi.fn().mockResolvedValue(session), onSendMessage: vi.fn().mockResolvedValue(session),
  onGenerateScript: vi.fn().mockResolvedValue(session), onGenerateInitialScript: vi.fn().mockResolvedValue(session),
  onValidateScript: vi.fn().mockResolvedValue(session), onLoadVersions: vi.fn(),
  onSaveVersion: vi.fn(), onStartNewVersion: vi.fn().mockResolvedValue(session),
  onRestoreVersion: vi.fn().mockResolvedValue(session), onSubmit: vi.fn().mockResolvedValue(undefined),
  submissionReview: { revisionRequested: false, projectPending: false, projectRequiredPending: false, questionnairePending: false, questionnaireRequiredPending: false, onReviewDetails: vi.fn() },
});

describe('useProject', () => {
  it('mantém acessíveis as etapas já alcançadas ao voltar', async () => {
    const { result } = renderHook(() => useProject({
      steps: [
        { key: 'start', label: 'Início' },
        { key: 'questionnaire', label: 'Formulário FIAR' },
        { key: 'project', label: 'Projeto de pesquisa' },
        { key: 'review', label: 'Revisão' },
      ],
      session: null, loading: false, saving: false, canRetry: false,
      onRetry: vi.fn(), onNavigateToProjects: vi.fn(),
      onSaveDraft: vi.fn().mockResolvedValue(projectSession()),
    }));

    await act(async () => { await result.current.goToStep('questionnaire'); });
    await act(async () => { await result.current.goToStep('project'); });
    expect(result.current.furthestStep).toBe(2);

    await act(async () => { await result.current.goToStep('start'); });
    expect(result.current.activeStep).toBe(0);
    expect(result.current.furthestStep).toBe(2);

    await act(async () => { await result.current.goToStep('project'); });
    expect(result.current.currentStep.key).toBe('project');
    expect(result.current.furthestStep).toBe(2);
  });

  it('retoma a subetapa de engenharia persistida no rascunho do projeto', async () => {
    const cleaning = projectSession({ wizard_type: 'data_clean', current_step: 'select_dataset' });
    const { result } = renderHook(() => {
      const projectSessionWithStep = projectSession({
        section_data: { _assistant_step: 'data_engineering', _engineering_step: 'validation' },
      });
      const project = useProject({
        id: '12', steps: [{ key: 'review', label: 'Revisão' }, { key: 'data_engineering', label: 'Engenharia de dados' }],
        session: projectSessionWithStep, loading: false, saving: false, canRetry: false,
        onRetry: vi.fn(), onNavigateToProjects: vi.fn(), onSaveDraft: vi.fn().mockResolvedValue(projectSessionWithStep),
      });
      return useProjectDataEngineering({ project, ...dataEngineeringOptions(cleaning) });
    });
    expect(result.current.navigation.activeStep).toBe(4);
  });
  it('coordena o formulário FIAR e a etapa de escrita a partir dos dados recebidos', async () => {
    const session = projectSession({
      section_data: { _questionnaire: { questionnaire_id: FIAR_QUESTIONNAIRE.id, sections: {} } },
      section_template: { id: 2, template_key: 'project_doc_sections', version: 2, sections: [
        { key: 'background', label: 'Contexto', guidance: ['Contexto do estudo'], required: true },
        { key: 'research_questions', label: 'Perguntas de pesquisa', guidance: ['Perguntas testáveis'], required: true },
      ] },
    });
    const dataEngineering = dataEngineeringOptions(projectSession({ wizard_type: 'data_clean' }));
    const { result } = renderHook(() => {
      return useProjectSteps({
        session,
        questionnaire: null,
        questionnairePreview: FIAR_QUESTIONNAIRE,
        loading: false,
        saving: false,
        onSaveDraft: vi.fn().mockResolvedValue(projectSession()),
        canRetry: false,
        onRetry: vi.fn(),
        onNavigateToProjects: vi.fn(),
        onNavigateToPlatform: vi.fn(),
        assistantPending: false,
        onSendSectionMessage: vi.fn(),
        onSendGeneralMessage: vi.fn(),
        onGenerateSectionDraft: vi.fn().mockResolvedValue({ content: '', complete: true, missing: [] }),
        qualityOperation: idleOperation(),
        onRunQualityCheck: vi.fn(),
        onRetryQualityCheck: vi.fn(),
        questionnaireResearcher: { fullName: 'Pesquisadora Teste' },
        onImport: vi.fn().mockResolvedValue(undefined),
        dataEngineering,
      });
    });

    await act(async () => { await result.current.project.goToStep('questionnaire'); });
    await waitFor(() => expect(result.current.project.currentStep.key).toBe('questionnaire'));
    expect(result.current.stepViews.questionnaire.content).toBeTruthy();

    await act(async () => { await result.current.project.goToStep('project'); });
    expect(result.current.project.currentStep.key).toBe('project');
    expect(result.current.stepViews.project.content).toBeTruthy();
    expect(result.current.stepViews.project.navigation?.nextLabel).toBe('Próxima seção');
  });
});
