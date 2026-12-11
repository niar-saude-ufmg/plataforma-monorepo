import { formatQuestionnaireVersion, type ProjectQuestionnaireResponse } from '@niar/contracts';
import { useProject, type UseProjectArgs } from '../../hooks/use-project/use-project';
import { createElement, type ReactNode } from 'react';
import { questionnaireItemHeading } from '@niar/shared';
import { Alert } from '@niar/ui';
import type { ProjectQuestionnaireProps } from '../../components/ProjectQuestionnaire/ProjectQuestionnaire';
import { DataEngineering } from '../../components/DataEngineering';
import { ProjectQuestionnaire } from '../../components/ProjectQuestionnaire';
import { ProjectReview } from '../../components/ProjectReview';
import { ProjectStart, type ProjectStartProps } from '../../components/ProjectStart';
import { ProjectWriting } from '../../components/ProjectWriting';
import { useProjectQuestionnaire } from '../../hooks/use-project-questionnaire/use-project-questionnaire';
import { useProjectStart } from '../../hooks/use-project-start/use-project-start';
import { useProjectReview } from '../../hooks/use-project-review/use-project-review';
import { useProjectWriting } from '../../hooks/use-project-writing/use-project-writing';
import { useProjectDataEngineering } from '../../hooks/use-project-data-engineering/use-project-data-engineering';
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

export const PROJECT_START_TEXTS = {
  title: 'Início',
  titleLabel: 'Título do projeto',
  tabsLabel: 'Como começar o projeto',
  options: [
    { value: 'blank', label: 'Começar do zero' },
    { value: 'text', label: 'Importar texto' },
    { value: 'docx', label: 'Importar DOCX' },
  ],
  panelTitles: { blank: 'Projeto em branco', text: 'Importar texto', docx: 'Importar documento' },
  blankDescription: 'Crie um documento vazio e preencha as seções manualmente ou com o apoio do chat de cada seção, na etapa Projeto de pesquisa.',
  nextHint: '',
  textDescription: 'Cole o texto completo do seu projeto. A importação está em demonstração; o conteúdo ainda não será processado.',
  textLabel: 'Texto completo do projeto',
  importHint: 'Na etapa Projeto de pesquisa, você poderá revisar e editar o conteúdo de cada seção. A importação real será disponibilizada após a integração.',
  docxDescription: 'Selecione um arquivo Word (.docx). Nesta demonstração, o arquivo fica apenas selecionado e não será enviado nem processado.',
  selectedFile: 'arquivo selecionado, ainda não enviado',
  removeFile: 'Remover arquivo',
  selectFile: 'Selecionar arquivo',
  uploadDescription: 'Arraste seu documento Word (.docx) ou selecione no dispositivo.',
  importing: 'Simulando importação de conteúdo...',
  cancel: 'Cancelar',
  next: 'Continuar',
} satisfies ProjectStartProps['texts'];

export const PROJECT_REVIEW_TEXTS = {
  title: 'Revisão',
  description: 'Confira o projeto de pesquisa antes de avançar para a engenharia de dados.',
  questionnaireTitle: 'Formulário FIAR',
  questionnaireDescription: 'Confira as respostas do formulário de entrada e complete os itens pendentes.',
  pending: (sections: string[]) => `Seções sem resposta: ${sections.join('; ')}.`,
  complete: 'Todas as seções do formulário têm resposta.',
  reviewQuestionnaire: 'Revisar formulário',
  projectTitle: 'Projeto de pesquisa',
  projectDescription: 'Confira o texto das seções, incluindo as sugestões aplicadas pelo assistente.',
  noContent: 'Nenhuma seção do projeto tem texto até aqui.',
  reviewProject: 'Revisar projeto',
  run: 'Executar lista de verificação',
  idle: 'Execute a lista de verificação para revisar o projeto. Os resultados desta prévia são demonstrativos.',
  running: 'Verificando o projeto...',
  runningDescription: 'Simulando a verificação das seções do projeto.',
  resultTitle: 'Resultado da verificação',
  resultDescription: (passed: number, total: number) => `${passed} critérios atendidos · ${total - passed} pendentes`,
  statusLabels: { passed: 'Atendido', warning: 'Pendente', failed: 'Pendente' },
  error: 'Não foi possível executar a verificação.',
  errorDescription: 'Adicione o texto das seções na etapa Projeto de pesquisa e execute novamente.',
};

type ProjectStepHooks = {
  start: ReturnType<typeof useProjectStart>;
  review: ReturnType<typeof useProjectReview>;
  questionnaire: ReturnType<typeof useProjectQuestionnaire>;
  writing: ReturnType<typeof useProjectWriting>;
  dataEngineering: ReturnType<typeof useProjectDataEngineering>;
};

type ProjectStepContext = {
  project: ProjectContext;
  stages: ProjectStepHooks;
  includeQuestionnaire: boolean;
  onNavigateToPlatform: () => void;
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
  description?: string;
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
  navigationMode: 'standard' | 'internal' | 'project';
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
    navigationMode: 'internal',
    render: ({ project, stages }) => {
      const includeQuestionnaire = project.steps.some(({ key }) => key === 'questionnaire');
      const source = stages.start.props.source;
      return {
        content: createElement(ProjectStart, {
          ...stages.start.props,
          texts: {
            ...PROJECT_START_TEXTS,
            nextHint: includeQuestionnaire
              ? 'Na próxima etapa, você preencherá o formulário FIAR antes de avançar para a escrita do projeto.'
              : 'Na próxima etapa, você avançará para a escrita do projeto.',
            next: source === 'blank' ? 'Continuar' : 'Importar e continuar',
          },
          errorMessage: stages.start.error === 'invalidFile' ? 'Selecione um arquivo no formato .docx.' : undefined,
          onCancel: stages.start.navigation.onBack,
          onContinue: stages.start.navigation.onNext,
        }),
      };
    },
  },
  questionnaire: {
    label: 'Formulário FIAR',
    title: 'Formulário FIAR',
    description: 'Apresente o projeto e as tarefas de IA que serão avaliadas pelo NIAR-Saúde.',
    navigationMode: 'internal',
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
        lastDescription: 'Continuar salva o rascunho e leva à escrita das seções do projeto. O projeto ainda não será submetido para avaliação.',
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
    title: PROJECT_REVIEW_TEXTS.title,
    description: PROJECT_REVIEW_TEXTS.description,
    navigationMode: 'standard',
    unframed: true,
    render: ({ project, stages }) => ({
      description: stages.review.props.onReviewQuestionnaire
        ? 'Confira o formulário FIAR e o projeto de pesquisa antes de avançar para a engenharia de dados.'
        : PROJECT_REVIEW_TEXTS.description,
      content: createElement(ProjectReview, {
        ...stages.review.props,
        texts: {
          ...PROJECT_REVIEW_TEXTS,
          run: {
            idle: PROJECT_REVIEW_TEXTS.run,
            pending: 'Executando lista...',
            succeeded: 'Executar novamente',
            failed: 'Tentar novamente',
          }[stages.review.props.status],
        },
      }),
      navigation: {
        ...stages.review.navigation,
        nextLabel: 'Continuar',
        nextDescription: project.steps[project.activeStep + 1]
          ? `Próxima etapa: ${project.steps[project.activeStep + 1].label}` : undefined,
        exitLabel: 'Sair',
      },
    }),
  },
  data_engineering: {
    label: 'Engenharia de dados',
    description: PROJECT_DESCRIPTION,
    navigationMode: 'internal',
    unframed: true,
    render: ({ project, stages, includeQuestionnaire, onNavigateToPlatform }) => ({
      content: createElement(DataEngineering, {
        controller: stages.dataEngineering,
        includeForm: includeQuestionnaire,
        projectTitle: project.title,
        onBack: project.goBack,
        onExit: project.onNavigateToProjects,
        onTrack: onNavigateToPlatform,
      }),
    }),
  },
};

export function useProjectSteps({ questionnaire, questionnairePreview, ...options }: Omit<UseProjectArgs, 'steps'> & {
  questionnaire: ProjectQuestionnaireResponse | null;
  questionnairePreview: ProjectQuestionnaireResponse | null;
  onNavigateToPlatform: () => void;
}) {
  const boundQuestionnaire = questionnaire ?? (!options.id && options.session?.section_data._questionnaire?.questionnaire_id === questionnairePreview?.id ? questionnairePreview : null);
  const includeQuestionnaire = options.session ? boundQuestionnaire !== null
    : questionnairePreview?.is_active === true && questionnairePreview.use_in_project === true && Boolean(questionnairePreview.published_at);
  const project = useProject({ ...options, steps: getProjectSteps(includeQuestionnaire) });
  const start = useProjectStart({ project });
  const questionnaireStage = useProjectQuestionnaire({ project, questionnaire: options.session ? boundQuestionnaire : includeQuestionnaire ? questionnairePreview : null });
  const writing = useProjectWriting({ project });
  const review = useProjectReview({
    project,
    questionnaire: questionnaireStage.props ? {
      definition: questionnaireStage.props.questionnaire.definition_json,
      answers: questionnaireStage.props.answers,
    } : null,
    values: writing.props.preview.values,
  });
  const dataEngineering = useProjectDataEngineering();
  const stages: ProjectStepHooks = { start, questionnaire: questionnaireStage, writing, review, dataEngineering };
  const context = { project, stages, includeQuestionnaire, onNavigateToPlatform: options.onNavigateToPlatform };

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
