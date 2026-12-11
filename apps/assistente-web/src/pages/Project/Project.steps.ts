import { formatQuestionnaireVersion, type ProjectQuestionnaireResponse } from '@niar/contracts';
import { useProject, type UseProjectArgs } from '../../hooks/use-project/use-project';
import { createElement, type ReactNode } from 'react';
import { questionnaireItemHeading } from '@niar/shared';
import { Alert } from '@niar/ui';
import type { ProjectQuestionnaireProps } from '../../components/ProjectQuestionnaire/ProjectQuestionnaire';
import { DataEngineering } from '../../components/DataEngineering';
import { ProjectQuestionnaire } from '../../components/ProjectQuestionnaire';
import { ProjectReview } from '../../components/ProjectReview';
import { ProjectStart } from '../../components/ProjectStart';
import { ProjectWriting } from '../../components/ProjectWriting';
import { useProjectQuestionnaire } from '../../hooks/use-project-questionnaire/use-project-questionnaire';
import { useProjectWriting } from '../../hooks/use-project-writing/use-project-writing';
import type { ProjectContext, ProjectStep } from '../../hooks/use-project/use-project.types';

const PROJECT_DESCRIPTION = 'Estruture seu projeto de pesquisa com o apoio do assistente.';

export const PROJECT_QUESTIONNAIRE_TEXTS = {
  version: (version: number) => `Modelo ${formatQuestionnaireVersion(version)}`,
  navigationTitle: 'Itens do formulário',
  selectedTasks: 'Tarefas selecionadas',
  empty: 'Este formulário ainda não possui seções.',
  noTasks: (source: string) => `Nenhum item aplicado em ${source}. Volte à tabela e marque a coluna Aplicar.`,
  taskDescription: (count: number, source: string) => `Esta seção será preenchida para ${count === 1 ? 'a tarefa marcada' : `as ${count} tarefas marcadas`} em ${source}. Cada item terá um bloco de resposta para cada tarefa.`,
  taskHint: (source: string) => `Para alterar esta lista, volte à tabela de tarefas em ${source} e ajuste a coluna Aplicar.`,
};

export const PROJECT_WRITING_TEXTS = {
  introduction: 'Escreva nos campos ou use o chat da seção para gerar uma sugestão.',
  navigationTitle: 'Seções do Projeto',
  position: (index: number, total: number) => `Seção ${index} de ${total}`,
  empty: 'Nenhuma seção disponível.',
  sectionHint: 'Em conversa no assistente',
  sectionChatTitle: 'Assistente de seção',
  sectionChatSubtitle: (label: string) => `Conversando sobre: ${label}`,
  generate: 'Gerar sugestão de texto',
  generating: 'Gerando sugestão...',
  suggestionHint: 'Revise a sugestão antes de aplicar ao documento. As mensagens do chat não alteram o texto automaticamente.',
  generalChatTitle: 'Assistente geral',
  generalChatSubtitle: 'Conversa geral do projeto',
};

type ProjectStepHooks = {
  questionnaire: ReturnType<typeof useProjectQuestionnaire>;
  writing: ReturnType<typeof useProjectWriting>;
};

type ProjectStepContext = {
  project: ProjectContext;
  stages: ProjectStepHooks;
};

type ProjectStepNavigation = {
  onBack: () => void;
  onNext: () => void;
  nextLabel: string;
  nextDescription?: string;
  exitLabel: string;
  onExit: () => void;
};

export type ProjectStepView = {
  content: ReactNode;
  navigation?: ProjectStepNavigation;
};

type QuestionnaireNavigationItem = ReturnType<typeof useProjectQuestionnaire>['navigation']['items'][number];
type WritingNavigationItem = ReturnType<typeof useProjectWriting>['navigation']['next'];
type NavigationItem = QuestionnaireNavigationItem | NonNullable<WritingNavigationItem>;
type ProjectStepNavigationPresentation = {
  currentLabel?: (item: NavigationItem) => string;
  next: {
    label: string;
    lastLabel: string;
    description?: (item: NavigationItem) => string;
    lastDescription?: string;
  };
  exitLabel?: string;
};

type ProjectStepConfig = {
  label: string;
  title?: string;
  description: string;
  navigationMode: 'standard' | 'questionnaire' | 'project';
  unframed?: boolean;
  visible?: (includeQuestionnaire: boolean) => boolean;
  navigationPresentation?: ProjectStepNavigationPresentation;
  render: (context: ProjectStepContext) => ProjectStepView;
};

/** Cada etapa concentra seus metadados, apresentação da navegação e conteúdo. */
export const PROJECT_STEP_CONFIG: Record<ProjectStep, ProjectStepConfig> = {
  start: {
    label: 'Início',
    description: PROJECT_DESCRIPTION,
    navigationMode: 'standard',
    render: ({ project }) => ({
      content: createElement(ProjectStart, {
        title: project.title,
        disabled: project.readOnly || project.saving,
        onTitleChange: project.setTitle,
      }),
    }),
  },
  questionnaire: {
    label: 'Formulário FIAR',
    title: 'Formulário FIAR',
    description: 'Apresente o projeto e as tarefas de IA que serão avaliadas pelo NIAR-Saúde.',
    navigationMode: 'questionnaire',
    visible: (includeQuestionnaire) => includeQuestionnaire,
    navigationPresentation: {
      currentLabel: (entry) => {
        if (!('section' in entry)) return '';
        const sectionLabel = [entry.section.index, entry.section.title].filter(Boolean).join(' · ');
        const itemTitle = entry.item && 'title' in entry.item ? entry.item.title : undefined;
        const itemLabel = entry.item && 'label' in entry.item ? entry.item.label : undefined;
        const displayLabel = entry.item
          ? questionnaireItemHeading({ index: entry.item.index, title: itemTitle || itemLabel })
          : sectionLabel;
        return `${entry.item ? 'Item' : 'Seção'} atual: ${displayLabel}`;
      },
      next: {
        label: 'Próximo item',
        lastLabel: 'Continuar',
        description: (entry) => {
          if (!('section' in entry)) return entry.label;
          if (entry.item) {
            const title = 'title' in entry.item ? entry.item.title : undefined;
            const label = 'label' in entry.item ? entry.item.label : undefined;
            return questionnaireItemHeading({ index: entry.item.index, title: title || label });
          }
          return [entry.section.index, entry.section.title].filter(Boolean).join(' · ');
        },
        lastDescription: 'Continuar leva à escrita das seções do projeto. Esta prévia ainda não salva as respostas na API e não submete o projeto para avaliação.',
      },
    },
    render: ({ stages }) => {
      const stage = stages.questionnaire;
      if (!stage.props) {
        return { content: createElement(Alert, { severity: 'info' }, 'Esta etapa ainda não está disponível.') };
      }
      const presentation = PROJECT_STEP_CONFIG.questionnaire.navigationPresentation;
      const current = stage.navigation.items[stage.navigation.activeIndex];
      const next = stage.navigation.items[stage.navigation.activeIndex + 1];
      const props: ProjectQuestionnaireProps = {
        texts: PROJECT_QUESTIONNAIRE_TEXTS,
        ...stage.props,
        navigationItems: stage.navigation.items,
        activeIndex: stage.navigation.activeIndex,
        currentLabel: current ? presentation?.currentLabel?.(current) ?? '' : '',
        nextLabel: next ? presentation?.next.label ?? 'Continuar' : presentation?.next.lastLabel ?? 'Continuar',
        nextDescription: next
          ? presentation?.next.description?.(next) ?? ''
          : presentation?.next.lastDescription ?? '',
        onStepChange: stage.navigation.onSelectStep,
        onBack: stage.navigation.onBack,
        onNext: stage.navigation.onNext,
        onExit: stage.navigation.onExit,
      };
      return { content: createElement(ProjectQuestionnaire, props) };
    },
  },
  project: {
    label: 'Projeto de pesquisa',
    title: 'Projeto de pesquisa',
    description: PROJECT_DESCRIPTION,
    navigationMode: 'project',
    unframed: true,
    navigationPresentation: {
      next: {
        label: 'Próxima seção',
        lastLabel: 'Revisão',
        description: (next) => `Próxima seção: ${next.label}`,
      },
      exitLabel: 'Salvar e sair',
    },
    render: ({ stages }) => {
      const stage = stages.writing;
      const presentation = PROJECT_STEP_CONFIG.project.navigationPresentation;
      const next = stage.navigation.next;
      return {
        content: createElement(ProjectWriting, { ...stage.props, texts: PROJECT_WRITING_TEXTS }),
        navigation: {
          onBack: stage.navigation.onBack,
          onNext: stage.navigation.onNext,
          nextLabel: next ? presentation?.next.label ?? 'Próxima seção' : presentation?.next.lastLabel ?? 'Revisão',
          nextDescription: next ? presentation?.next.description?.(next) : presentation?.next.lastDescription,
          exitLabel: presentation?.exitLabel ?? 'Salvar e sair',
          onExit: stage.navigation.onExit,
        },
      };
    },
  },
  review: {
    label: 'Revisão',
    description: PROJECT_DESCRIPTION,
    navigationMode: 'standard',
    render: ({ project }) => ({
      content: createElement(ProjectReview, {
        disabled: project.saving,
        onReviewQuestionnaire: project.steps.some(({ key }) => key === 'questionnaire')
          ? () => { void project.goToStep('questionnaire'); }
          : undefined,
      }),
    }),
  },
  data_engineering: {
    label: 'Engenharia de dados',
    description: PROJECT_DESCRIPTION,
    navigationMode: 'standard',
    render: () => ({ content: createElement(DataEngineering) }),
  },
};

export function useProjectSteps({ questionnaire, questionnairePreview, ...options }: Omit<UseProjectArgs, 'steps'> & {
  questionnaire: ProjectQuestionnaireResponse | null;
  questionnairePreview: ProjectQuestionnaireResponse | null;
}) {
  const includeQuestionnaire = options.session ? questionnaire !== null
    : questionnairePreview?.is_active === true && questionnairePreview.use_in_project === true && Boolean(questionnairePreview.published_at);
  const project = useProject({ ...options, steps: getProjectSteps(includeQuestionnaire) });
  const stages: ProjectStepHooks = {
    questionnaire: useProjectQuestionnaire({ project, questionnaire: options.session ? questionnaire : includeQuestionnaire ? questionnairePreview : null }),
    writing: useProjectWriting({ project }),
  };
  const context = { project, stages };

  const stepViews = Object.fromEntries(
    Object.entries(PROJECT_STEP_CONFIG).map(([key, config]) => [key, config.render(context)]),
  ) as Record<ProjectStep, ProjectStepView>;
  return { project, stepViews, stepConfig: PROJECT_STEP_CONFIG[project.currentStep.key] };
}

export const isProjectStep = (value: unknown): value is ProjectStep =>
  typeof value === 'string' && Object.prototype.hasOwnProperty.call(PROJECT_STEP_CONFIG, value);

export function getProjectSteps(includeQuestionnaire: boolean) {
  return (Object.entries(PROJECT_STEP_CONFIG) as [ProjectStep, ProjectStepConfig][])
    .filter(([, config]) => config.visible?.(includeQuestionnaire) ?? true)
    .map(([key, config]) => ({ key, label: config.label }));
}
