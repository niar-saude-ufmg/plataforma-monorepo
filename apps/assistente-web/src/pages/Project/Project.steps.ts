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
import type { ProjectWritingProps } from '../../components/ProjectWriting/ProjectWriting.types';
import { useProjectQuestionnaire } from '../../hooks/use-project-questionnaire/use-project-questionnaire';
import { useProjectStart } from '../../hooks/use-project-start/use-project-start';
import { useProjectReview } from '../../hooks/use-project-review/use-project-review';
import { useProjectWriting } from '../../hooks/use-project-writing/use-project-writing';
import { useProjectDataEngineering, type ProjectDataEngineeringOptions } from '../../hooks/use-project-data-engineering/use-project-data-engineering';
import type { ProjectSectionDraft } from '../../types/assistant.types';
import type { ProjectContext, ProjectStep } from '../../hooks/use-project/use-project.types';
import type { DataEngineeringTexts } from '../../components/DataEngineering/DataEngineering.types';
import type { OperationState } from '../../types/api.types';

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
  sectionChatWelcome: (label: string) => `Olá! Posso ajudar a organizar as ideias e redigir a seção “${label}”. Conte o que você já sabe ou tire suas dúvidas.`,
  generate: 'Gerar sugestão de texto',
  generating: 'Gerando sugestão...',
  suggestionHint: 'Revise a sugestão antes de aplicar ao documento. As mensagens do chat não alteram o texto automaticamente.',
  draftMissing: (items: string[]) => `Ainda faltam informações para esta seção: ${items.join('; ')}. Revise a sugestão antes de aplicar.`,
  draftIncomplete: 'A sugestão pode precisar de mais informações. Revise o texto antes de aplicá-lo.',
  generalChatTitle: 'Assistente geral',
  generalChatSubtitle: 'Conversa geral do projeto',
  generalChatWelcome: 'Olá! Posso ajudar com dúvidas e decisões sobre o projeto como um todo. O que você gostaria de discutir?',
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
  textDescription: 'Cole o texto completo do seu projeto para importar e organizar as seções.',
  textLabel: 'Texto completo do projeto',
  importHint: 'Na etapa Projeto de pesquisa, você poderá revisar e editar o conteúdo importado de cada seção.',
  docxDescription: 'Selecione um arquivo Word (.docx) para importar e organizar as seções.',
  selectedFile: 'arquivo selecionado',
  removeFile: 'Remover arquivo',
  selectFile: 'Selecionar arquivo',
  uploadDescription: 'Arraste seu documento Word (.docx) ou selecione no dispositivo.',
  importing: 'Importando conteúdo do projeto...',
  importingButton: 'Importando...',
  cancel: 'Cancelar',
  next: 'Continuar',
} satisfies ProjectStartProps['texts'];

export const PROJECT_REVIEW_TEXTS = {
  title: 'Revisão',
  description: 'Confira o projeto de pesquisa antes de avançar para a engenharia de dados.',
  questionnaireTitle: 'Formulário FIAR',
  questionnaireDescription: 'Confira as respostas do formulário de entrada e complete os itens pendentes.',
  pending: 'Campos em branco',
  pendingSummary: (total: number, required: number) => `${total} campo(s) pendente(s); ${required} obrigatório(s).`,
  complete: 'Todos os campos obrigatórios foram preenchidos.',
  noRequiredFields: 'O formulário não define campos obrigatórios; os campos são opcionais.',
  noFields: 'A definição do formulário não possui campos para conferir.',
  reviewQuestionnaire: 'Revisar formulário',
  projectTitle: 'Projeto de pesquisa',
  projectTitleField: 'Título do projeto',
  projectDescription: 'Confira o texto das seções, incluindo as sugestões aplicadas pelo assistente.',
  projectPending: 'Campos do projeto em branco',
  projectPendingSummary: (total: number, required: number) => `${total} campo(s) pendente(s); ${required} obrigatório(s).`,
  projectComplete: 'Todos os campos obrigatórios do projeto foram preenchidos.',
  projectNoFields: 'O modelo de projeto não possui campos para conferir.',
  projectNoRequiredFields: 'O modelo de projeto não define campos obrigatórios.',
  noContent: 'Nenhuma seção do projeto tem texto até aqui.',
  reviewProject: 'Revisar projeto',
  run: 'Executar lista de verificação',
  idle: 'Execute a lista de verificação para revisar o projeto.',
  running: 'Verificando o projeto...',
  runningDescription: 'A lista de verificação está sendo processada pela API.',
  resultTitle: 'Resultado da verificação',
  resultDescription: (passed: number, total: number) => `${passed} critérios atendidos · ${total - passed} pendentes`,
  statusLabels: { passed: 'Atendido', warning: 'Pendente', failed: 'Pendente' },
  continueConfirmationTitle: 'Continuar com campos em branco?',
  continueConfirmationDescription: 'Há campos em branco ou itens sinalizados na revisão do Formulário FIAR ou do projeto. Você pode seguir para Engenharia de Dados e revisá-los novamente antes do envio final.',
  continueConfirmationConfirm: 'Continuar mesmo assim',
  continueConfirmationCancel: 'Voltar à revisão',
};

export const DATA_ENGINEERING_TEXTS: DataEngineeringTexts = {
  navigationTitle: 'Etapas da engenharia',
  navigationAriaLabel: 'Subetapas de engenharia de dados',
  selection: {
    title: 'Selecionar conjunto de dados',
    description: 'Escolha o conjunto do estudo. O assistente usará o projeto de pesquisa como contexto para planejar a engenharia de dados.',
    datasetLabel: 'Conjunto de dados',
    catalogNotice: 'Selecione um conjunto de dados disponível para este projeto.',
    loading: 'Carregando conjuntos de dados', empty: 'Nenhum conjunto de dados está disponível.',
    error: 'Não foi possível carregar os conjuntos de dados.', retry: 'Tentar novamente',
  },
  exploration: {
    title: 'Explorar dados',
    description: 'Revise as tabelas, os atributos e as amostras do conjunto selecionado antes de refinar o planejamento.',
    catalogNotice: 'Estrutura e amostras carregadas do catálogo de dados.',
    loading: 'Carregando esquema do conjunto',
    empty: 'O conjunto selecionado não possui tabelas disponíveis para explorar.',
    structure: 'Estrutura', preview: (count) => `Amostra · ${count} linhas`, select: 'Selecionar tabelas e atributos para o planejamento',
    structureLabel: (name) => `Estrutura de ${name}`, samplesLabel: (name) => `Amostras de ${name}`,
    useTable: (name) => `Usar tabela ${name}`, useColumn: (table, column) => `Usar ${table}.${column}`,
    columns: { name: 'Coluna', type: 'Tipo', key: 'Chaves', description: 'Descrição' },
  },
  planning: {
    title: 'Planejamento',
    description: 'Converse com o assistente sobre a coorte, os filtros, as junções e o conjunto final necessário para a análise.',
    notice: 'Use esta conversa para definir o planejamento da análise.',
    topics: 'Tópicos: objetivo da análise, coorte, filtros, junções, variáveis derivadas, valores ausentes e granularidade final.',
    chatTitle: 'Assistente de engenharia de dados', chatSubtitle: (name) => `Planejamento · ${name}`, emptyDataset: 'Nenhum conjunto selecionado', scriptHint: 'Na etapa Script, você poderá gerar ou atualizar o código.',
  },
  script: {
    title: 'Script de engenharia de dados',
    description: 'Revise e edite o script gerado a partir do projeto, do dicionário de dados e da discussão de planejamento.',
    notice: 'Gerar novamente substitui o script atual. Salvar esta versão cria um ponto de recuperação no histórico do projeto. Replanejar inicia um novo rascunho; Restaurar recupera uma versão salva. As alterações são persistidas no servidor.',
    generating: 'Gerando o script com base no projeto, no conjunto selecionado e no planejamento...',
    status: {
      empty: 'Rascunho · Nenhuma versão salva', changed: 'Rascunho com alterações',
      saved: (version) => `Versão v${version} salva`, restored: (version) => `Versão v${version} restaurada`,
      reference: (version, label, date) => `v${version} · ${label} · Salva em ${date}`,
      changedDescription: 'O script, a validação ou a conversa foram alterados desde essa cópia.',
      restoredDescription: 'O script, a validação e a conversa foram recuperados.',
      cleanDescription: 'O rascunho corresponde à versão salva.',
      emptyDescription: 'Salve uma versão para criar um ponto de recuperação do projeto.',
      history: (count) => `Há ${count} ${count === 1 ? 'versão no histórico' : 'versões no histórico'}; Restaurar permite recuperar uma cópia.`, noChanges: 'Não há alterações para salvar ou restaurar.',
    },
    codeLabel: 'data_clean.py', placeholder: '# Escreva seu script aqui', editHint: 'Você pode editar o código. Depois de alterar, valide novamente antes de submeter.',
    actions: { generate: 'Gerar novamente', save: 'Salvar esta versão', replan: 'Replanejar', restore: 'Restaurar' },
  },
  validation: {
    title: 'Resultados da validação', description: 'Confira a sintaxe, a segurança e o lint do script antes de enviar o projeto para avaliação.',
    stale: 'O código foi alterado desde a última validação. Valide novamente para atualizar o resultado.', validating: 'Validando script...',
    valid: 'Script validado', invalid: 'A validação encontrou pontos para revisar.', empty: 'Script ainda não validado para o texto atual.', validate: 'Validar script', validateAgain: 'Executar validação novamente', criteriaTitle: 'Critérios técnicos',
    criteria: {
      syntax: { title: 'Sintaxe', passed: 'O script tem sintaxe Python válida.', failed: 'Revise a sintaxe Python.' },
      safety: { title: 'Segurança', passed: 'Nenhuma operação proibida foi identificada no script.', failed: 'Foi identificada uma operação não permitida.' },
      lint: { title: 'Lint', passed: 'Nenhum problema de lint foi identificado.', failed: 'Revise nomes e imports não utilizados.' },
    },
    noIssues: 'Nenhum problema encontrado. Se você editar ou gerar o script novamente, será necessário repetir a validação.', statusLabels: { passed: 'OK', failed: 'Falha', warning: 'Atenção' }, codeLabel: 'Código Python',
    submissionRequirements: 'Para enviar, valide o script. Ele não pode criar ou alterar a estrutura do banco de dados, por exemplo com CREATE TABLE.',
  },
  submission: {
    title: 'Submeter para avaliação', revisionTitle: 'Revisar projeto', revisionDescription: 'A comissão solicitou alterações. Confira os status dos arquivos e ajuste as pendências antes de enviar uma nova versão.', sentTitle: 'Projeto enviado para avaliação',
    description: 'Confira os documentos e o script que comporão a entrega ao comitê gestor.',
    sentDescription: 'O projeto e os documentos foram enviados ao fluxo de avaliação.', untitled: 'Projeto sem título',
    documents: { project: 'Projeto de pesquisa', questionnaire: 'Formulário FIAR', engineering: 'Engenharia de dados' },
    versionDescription: 'O envio registra uma nova versão do projeto para avaliação.',
    projectDocument: 'Documento do projeto em DOCX', questionnaireDocument: 'Respostas do formulário de entrada', engineeringDocument: (validated) => `data_clean.py · ${validated ? 'Script validado' : 'Script ainda não validado'}`,
    sendingHint: 'Aguarde a confirmação antes de sair.', errorHint: 'O rascunho foi preservado. Confira o erro e tente novamente.', sentHint: 'Os documentos enviados ficam associados à versão do projeto na Plataforma.',
    sending: 'Enviando projeto', error: 'Não foi possível concluir o envio. Seu rascunho foi preservado.', sent: 'Projeto enviado para avaliação. Acompanhe em Meus projetos na Plataforma.',
    sendingDescription: (includeForm) => `Enviando projeto${includeForm ? ', formulário FIAR' : ''} e script para avaliação.`,
    idle: 'Após enviar, acompanhe a avaliação em Meus projetos na Plataforma.',
    reviewDetails: 'Ver detalhes',
    projectPending: 'Há campos obrigatórios pendentes no projeto. Acesse a revisão para conferir.',
    projectOptionalPending: 'Há campos opcionais não preenchidos no projeto.',
    questionnairePending: 'Há campos obrigatórios pendentes no formulário FIAR. Acesse a revisão para conferir.',
    questionnaireOptionalPending: 'Há campos opcionais não preenchidos no formulário FIAR.',
    scriptPending: 'O script ainda não foi validado. Revise o script antes de enviar.',
    projectComplete: 'Tudo certo com o projeto.',
    questionnaireComplete: 'Tudo certo com o formulário FIAR.',
    scriptComplete: 'O script está validado e pronto para ser enviado junto ao projeto.',
    submit: 'Enviar para avaliação', exit: 'Sair', track: 'Acompanhar na Plataforma',
  },
  dialogs: {
    generateTitle: 'Gerar outro script?', replanTitle: 'Replanejar engenharia de dados?', restoreTitle: 'Restaurar uma versão salva?',
    versionLabel: (version) => `v${version}`,
    generateConfirm: 'Gerar novamente', replanConfirm: 'Replanejar', restoreConfirm: 'Restaurar versão', cancel: 'Cancelar',
    generateBody: 'Um novo script será gerado com base no projeto, no conjunto selecionado e na conversa de planejamento.', generateHint: 'Para guardar uma cópia do código atual, cancele e salve uma versão antes de gerar novamente.',
    replanBody: 'O script em edição, a validação e a conversa de planejamento serão reiniciados.', replanHint: 'A sessão, o conjunto e as versões já salvas serão preservados.',
    restoreBody: 'A versão escolhida substituirá o script, a validação e a conversa do rascunho atual.', restoreLabel: 'Versão salva', savedAt: (date) => `Salva em ${date}`,
  },
  navigation: { back: 'Voltar', backToScript: 'Voltar ao script', continue: 'Continuar', validate: 'Validar script', goToSubmission: 'Ir para submissão', sending: 'Enviando...', retry: 'Tentar novamente', submit: 'Enviar para avaliação', saveAndExit: 'Salvar e sair' },
};

export const DATA_ENGINEERING_PRESENTATION = {
  formatVersionDate: (value: string) => new Date(value).toLocaleString('pt-BR', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }),
  stepLabels: ['Selecionar conjunto', 'Explorar dados', 'Planejamento', 'Script', 'Validação', 'Submissão'],
  notices: {
    saved: (version?: number) => `Versão ${version} salva no projeto.`,
    restored: (version?: number) => `Versão ${version} restaurada.`,
    generated: () => 'Script gerado e salvo no projeto.',
    replanned: () => 'Planejamento reiniciado. Conjunto e versões salvas foram preservados.',
  },
  actions: [
    { back: 'Voltar', next: 'Continuar' },
    { back: 'Voltar', next: 'Continuar' },
    { back: 'Voltar', next: 'Continuar' },
    { back: 'Voltar', next: 'Validar script' },
    { back: 'Voltar ao script', next: 'Ir para submissão' },
    { back: 'Voltar', next: 'Enviar para avaliação' },
  ],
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
          errors: stages.start.props.errors,
          texts: {
            ...PROJECT_START_TEXTS,
            nextHint: includeQuestionnaire
              ? 'Na próxima etapa, você preencherá o formulário FIAR antes de avançar para a escrita do projeto.'
              : 'Na próxima etapa, você avançará para a escrita do projeto.',
            next: source === 'blank' ? 'Continuar' : 'Importar e continuar',
          },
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
            failed: PROJECT_REVIEW_TEXTS.run,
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
        props: stages.dataEngineering.props,
        navigation: stages.dataEngineering.navigation,
        texts: DATA_ENGINEERING_TEXTS,
        stepLabels: DATA_ENGINEERING_PRESENTATION.stepLabels,
        formatVersionDate: DATA_ENGINEERING_PRESENTATION.formatVersionDate,
        notice: stages.dataEngineering.props.notice
          ? DATA_ENGINEERING_PRESENTATION.notices[stages.dataEngineering.props.notice.kind](stages.dataEngineering.props.notice.version) : '',
        actionLabels: {
          ...DATA_ENGINEERING_PRESENTATION.actions[stages.dataEngineering.navigation.activeStep],
          ...(stages.dataEngineering.navigation.activeStep === 5 ? {
            next: stages.dataEngineering.props.submission === 'sending' ? DATA_ENGINEERING_TEXTS.navigation.sending
              : stages.dataEngineering.props.submission === 'error' ? DATA_ENGINEERING_TEXTS.navigation.retry : DATA_ENGINEERING_TEXTS.navigation.submit,
          } : {}),
        },
        includeForm: includeQuestionnaire,
        projectTitle: project.title,
        onExit: project.onNavigateToProjects,
        onTrack: onNavigateToPlatform,
      }),
    }),
  },
};

export function useProjectSteps({ questionnaire, questionnairePreview, ...options }: Omit<UseProjectArgs, 'steps'> & {
  questionnaire: ProjectQuestionnaireResponse | null;
  questionnairePreview: ProjectQuestionnaireResponse | null;
  questionnaireResearcher: { fullName: string; institution?: string | null; organizationalUnit?: string | null };
  assistantPending: boolean;
  onSendSectionMessage: ProjectWritingProps['onSendSectionMessage'];
  onSendGeneralMessage: ProjectWritingProps['onSendGeneralMessage'];
  onGenerateSectionDraft: (sectionKey: string) => Promise<ProjectSectionDraft>;
  qualityOperation: OperationState;
  onRunQualityCheck: () => void;
  onRetryQualityCheck: () => void;
  onNavigateToPlatform: () => void;
  onImport: (source: 'text' | 'docx', content: string | File) => Promise<void>;
  dataEngineering: Omit<ProjectDataEngineeringOptions, 'submissionReview'>;
}) {
  const boundQuestionnaire = questionnaire ?? (!options.id && options.session?.section_data._questionnaire?.questionnaire_id === questionnairePreview?.id ? questionnairePreview : null);
  const includeQuestionnaire = options.session ? boundQuestionnaire !== null
    : questionnairePreview?.is_active === true && questionnairePreview.use_in_project === true && Boolean(questionnairePreview.published_at);
  const project = useProject({ ...options, steps: getProjectSteps(includeQuestionnaire) });
  const start = useProjectStart({ project, onImport: options.onImport });
  const questionnaireStage = useProjectQuestionnaire({
    project,
    questionnaire: options.session ? boundQuestionnaire : includeQuestionnaire ? questionnairePreview : null,
    researcher: options.questionnaireResearcher,
  });
  const writing = useProjectWriting({
    project,
    assistantPending: options.assistantPending,
    onSendSectionMessage: options.onSendSectionMessage,
    onSendGeneralMessage: options.onSendGeneralMessage,
    onGenerateSectionDraft: options.onGenerateSectionDraft,
  });
  const review = useProjectReview({
    project,
    questionnaire: questionnaireStage.props ? {
      definition: questionnaireStage.props.questionnaire.definition_json,
      answers: questionnaireStage.props.answers,
    } : null,
    values: writing.props.preview.values,
    sections: writing.props.preview.sections,
    projectTitleLabel: PROJECT_REVIEW_TEXTS.projectTitleField,
    qualityOperation: options.qualityOperation,
    onRunQualityCheck: options.onRunQualityCheck,
    onRetryQualityCheck: options.onRetry,
  });
  const dataEngineering = useProjectDataEngineering({
    project,
    ...options.dataEngineering,
    submissionReview: {
      revisionRequested: options.dataEngineering.session?.submission?.revision_request != null,
      projectPending: Boolean(review.props.projectProgress?.pending.length),
      projectRequiredPending: Boolean(review.props.projectProgress?.pending.some(({ required }) => required)),
      questionnairePending: includeQuestionnaire && (!review.props.progress || review.props.progress.pending.length > 0),
      questionnaireRequiredPending: Boolean(review.props.progress?.pending.some(({ required }) => required)),
      onReviewDetails: () => { void project.goToStep('review'); },
    },
  });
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
