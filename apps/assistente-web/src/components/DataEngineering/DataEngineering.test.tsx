import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NiarProvider } from '@niar/ui';
import { afterEach, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { DATA_ENGINEERING_PRESENTATION, DATA_ENGINEERING_TEXTS, getProjectSteps } from '../../pages/Project/Project.steps';
import { useProject } from '../../hooks/use-project/use-project';
import { projectSession } from '../../tests/fixtures/project-api.fixture';
import { useProjectDataEngineering, type ProjectDataEngineeringOptions } from '../../hooks/use-project-data-engineering/use-project-data-engineering';
import { datasets as datasetFixtures, exampleScript, getPlanningMessageFixture, schemas, validationFixtures } from '../../tests/fixtures/data-engineering.fixture';
import { idleOperation } from '../../types/api.types';
import type { CleaningVersion, DatasetSchema, WizardSession } from '../../types/assistant.types';
import { DataEngineering } from './DataEngineering';

type TestOptions = Partial<ProjectDataEngineeringOptions> & {
  initialCatalog?: 'ready' | 'loading' | 'empty' | 'error';
  initialChatFail?: boolean;
  initialValidationScenario?: 'success' | 'failure';
  initialSubmissionFail?: boolean;
  submissionDelay?: boolean;
  validationDelay?: boolean;
  generationDelay?: Promise<void>;
};

const datasets = datasetFixtures.map((dataset, index) => ({ ...dataset, id: index + 1 }));
const schemasById: Record<number, DatasetSchema> = Object.fromEntries(datasets.map((dataset, index) => [dataset.id, {
  ...dataset,
  schema_text: '',
  tables: schemas[datasetFixtures[index].id].map((table, tableIndex) => ({
    id: tableIndex + 1,
    name: table.name,
    description: table.description,
    sample_rows: table.samples,
    columns: table.columns.map((column, columnIndex) => ({
      id: columnIndex + 1,
      name: column.name,
      data_type: column.type,
      nullable: true,
      is_primary_key: column.key.includes('PK'),
      is_foreign_key: column.key.includes('FK'),
      description: column.description,
      valid_values: '',
      is_phi: false,
    })),
  })),
}]));

function Harness({ includeForm, options, onExit, onTrack }: {
  includeForm: boolean;
  options: TestOptions;
  onExit: () => void;
  onTrack: () => void;
}) {
  const [session, setSession] = useState<WizardSession>(options.session ?? projectSession({
    wizard_type: 'data_clean', current_step: 'select_dataset', dataset_id: 1,
  }));
  const [versions, setVersions] = useState<CleaningVersion[]>(options.versions ?? []);
  const [selectedAttributes, setSelectedAttributes] = useState<string[]>([]);
  const [validationPending, setValidationPending] = useState(false);
  const [generationPending, setGenerationPending] = useState(false);
  const [submissionPending, setSubmissionPending] = useState(false);
  const initialCatalog = options.initialCatalog ?? 'ready';
  const [datasetsOperation, setDatasetsOperation] = useState(() => ({
    ...idleOperation(), status: initialCatalog === 'loading' ? 'pending' as const : initialCatalog === 'error' ? 'failed' as const : 'succeeded' as const,
  }));
  const project = useProject({
    steps: getProjectSteps(includeForm), session: projectSession({ ...session, section_data: { ...session.section_data, _engineering_selection: selectedAttributes } }), loading: false, saving: false,
    canRetry: false, onRetry: vi.fn(), onNavigateToProjects: onExit,
    onSaveDraft: vi.fn(async (_title, _step, data) => {
      if (Array.isArray(data?._engineering_selection)) setSelectedAttributes(data._engineering_selection as string[]);
      return projectSession({ section_data: { _engineering_selection: data?._engineering_selection as string[] ?? selectedAttributes } });
    }),
  });
  const onSessionChange = (next: WizardSession) => setSession(next);
  const onUpdateSession = async (data: Record<string, unknown>) => {
    const next = { ...session, ...data } as WizardSession;
    setSession(next);
    return next;
  };
  const onSaveVersion = async (label: string, notes: string) => {
    const version: CleaningVersion = {
      id: versions.length + 1, session_id: session.id, version_number: versions.length + 1,
      label, notes, script_content: session.script_content, validation_result: session.validation_result,
      messages_snapshot: session.messages.map(({ role, content }) => ({ role, content })),
      created_at: `2026-01-0${versions.length + 1}T00:00:00Z`,
    };
    setVersions((current) => [...current, version]);
    return version;
  };
  const optionsWithApi: ProjectDataEngineeringOptions = {
    session,
    datasets: initialCatalog === 'empty' ? [] : datasets,
    schema: session.dataset_id ? schemasById[session.dataset_id] ?? null : null,
    versions,
    datasetsOperation,
    schemaOperation: idleOperation(),
    cleaningOperation: idleOperation(),
    planningOperation: idleOperation(),
    scriptOperation: { ...idleOperation(), status: generationPending ? 'pending' : 'idle' },
    validationOperation: { ...idleOperation(), status: validationPending ? 'pending' : 'idle' },
    versionsOperation: idleOperation(),
    submissionOperation: { ...idleOperation(), status: submissionPending ? 'pending' : 'idle' },
    onLoadDatasets: () => setDatasetsOperation({ ...idleOperation(), status: 'succeeded' }),
    onSelectDataset: async (datasetId) => {
      const next = { ...session, dataset_id: datasetId, current_step: 'select_dataset' };
      setSession(next);
      return next;
    },
    onSessionChange,
    onUpdateSession,
    onStartPlanning: async () => {
      const next = { ...session, messages: [{ id: Date.now(), role: 'assistant', content: 'Como posso ajudar no planejamento?', created_at: new Date().toISOString() }] };
      setSession(next);
      return next;
    },
    onSendMessage: async (content) => {
      const reply = await getPlanningMessageFixture(options.initialChatFail ?? false);
      const next = { ...session, messages: [...session.messages, { id: Date.now(), role: 'user', content, created_at: new Date().toISOString() }, { ...reply, id: Date.now() + 1, created_at: new Date().toISOString() }] };
      setSession(next);
      return next;
    },
    onGenerateScript: async () => {
      if (options.generationDelay) {
        setGenerationPending(true);
        await options.generationDelay;
      }
      setGenerationPending(false);
      const next = { ...session, script_content: exampleScript, current_step: 'script_draft' };
      setSession(next);
      return next;
    },
    onGenerateInitialScript: async () => ({ ...session, script_content: exampleScript, current_step: 'script_draft' }),
    onValidateScript: async (script) => {
      if (options.validationDelay) setValidationPending(true);
      if (options.validationDelay) await new Promise((resolve) => setTimeout(resolve, 50));
      setValidationPending(false);
      const result = validationFixtures[options.initialValidationScenario ?? 'success'];
      const next = { ...session, script_content: script, validation_result: result, current_step: 'validation' };
      setSession(next);
      return next;
    },
    onLoadVersions: vi.fn(),
    onSaveVersion,
    onStartNewVersion: async () => {
      const next = { ...session, script_content: '', validation_result: {}, current_step: 'discussion', messages: [] };
      setSession(next);
      return next;
    },
    onRestoreVersion: async (versionId) => {
      const version = versions.find(({ id }) => id === versionId);
      const messages = version?.messages_snapshot.map((message, index) => ({
        ...message, id: index + 1, created_at: new Date().toISOString(),
      })) ?? [];
      const next = { ...session, messages, script_content: version?.script_content ?? '', validation_result: version?.validation_result ?? {}, current_step: 'script_draft' };
      setSession(next);
      return next;
    },
    onSubmit: async () => {
      if (options.submissionDelay) setSubmissionPending(true);
      if (options.submissionDelay) await new Promise((resolve) => setTimeout(resolve, 50));
      setSubmissionPending(false);
      if (options.initialSubmissionFail) throw new Error('Falha simulada no envio');
    },
    submissionReview: { revisionRequested: false, projectPending: false, projectRequiredPending: false, questionnairePending: false, questionnaireRequiredPending: false, onReviewDetails: vi.fn() },
    ...options,
  };
  const controller = useProjectDataEngineering({ project, ...optionsWithApi });
  return <DataEngineering
    props={controller.props}
    navigation={controller.navigation}
    texts={DATA_ENGINEERING_TEXTS}
    stepLabels={DATA_ENGINEERING_PRESENTATION.stepLabels}
    formatVersionDate={DATA_ENGINEERING_PRESENTATION.formatVersionDate}
    notice={controller.props.notice ? DATA_ENGINEERING_PRESENTATION.notices[controller.props.notice.kind](controller.props.notice.version) : ''}
    actionLabels={controller.navigation.activeStep === 5 ? {
      back: 'Voltar', next: controller.props.submission === 'sending' ? 'Enviando...' : controller.props.submission === 'error' ? 'Tentar novamente' : 'Enviar para avaliação',
    } : DATA_ENGINEERING_PRESENTATION.actions[controller.navigation.activeStep]}
    includeForm={includeForm}
    onExit={onExit}
    onTrack={onTrack}
  />;
}

const setup = (includeForm = false, options: TestOptions = {}) => {
  const onExit = vi.fn();
  const onTrack = vi.fn();
  render(<NiarProvider><Harness includeForm={includeForm} options={options} onExit={onExit} onTrack={onTrack} /></NiarProvider>);
  return { user: userEvent.setup({ delay: null }), onExit, onTrack };
};
const go = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
  await user.click(screen.queryByRole('tab', { name }) ?? screen.getByRole('button', { name }));
};
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('leva o foco ao conteúdo da nova subetapa ao navegar', async () => {
  const { user } = setup();
  await go(user, 'Explorar dados');
  expect(screen.getByRole('region', { name: 'Explorar dados' })).toHaveFocus();
  await go(user, 'Continuar');
  expect(screen.getByRole('region', { name: 'Planejamento' })).toHaveFocus();
});

it('percorre as seis etapas vazias, sem requests ou persistência', async () => {
  const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher);
  const { user, onExit } = setup();
  for (const title of ['Explorar dados', 'Planejamento', 'Script', 'Validação', 'Submissão']) {
    await go(user, title);
    expect(screen.getByRole('heading', { name: ({ Script: 'Script de engenharia de dados', Validação: 'Resultados da validação', Submissão: 'Submeter para avaliação' } as Record<string, string>)[title] ?? title })).toBeInTheDocument();
  }
  expect(screen.queryByText('Formulário FIAR')).not.toBeInTheDocument();
  await go(user, 'Sair'); expect(onExit).toHaveBeenCalledOnce();
  expect(fetcher).not.toHaveBeenCalled();
});

it('preserva código no cancelamento e mostra alterado, salvo e restaurado sem perder o histórico', async () => {
  const { user } = setup(); await go(user, 'Script');
  await user.type(screen.getByRole('textbox', { name: 'data_clean.py' }), 'print(1)');
  for (const action of ['Gerar novamente', 'Replanejar']) {
    await go(user, action);
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByRole('textbox', { name: 'data_clean.py' })).toHaveValue('print(1)');
  }
  await go(user, 'Salvar esta versão');
  expect(screen.getByRole('button', { name: 'Salvar esta versão' })).toBeDisabled();
  await user.type(screen.getByRole('textbox', { name: 'data_clean.py' }), '\nprint(2)');
  expect(screen.getByText(/Rascunho com alterações/)).toBeInTheDocument();
  await go(user, 'Salvar esta versão');
  await go(user, 'Restaurar');
  await user.selectOptions(screen.getByLabelText('Versão salva'), '1');
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(screen.getByRole('textbox', { name: 'data_clean.py' })).toHaveValue('print(1)\nprint(2)');
  await go(user, 'Restaurar');
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Restaurar versão' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(screen.getByRole('textbox', { name: 'data_clean.py' })).toHaveValue('print(1)');
  expect(screen.getByText('Versão v1 restaurada')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Restaurar' })).toBeEnabled();
  await go(user, 'Restaurar');
  expect(screen.getByRole('option', { name: /v2/ })).toBeInTheDocument();
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' }));
}, 10000);

it('invalida resultado ao editar e restaura a validação do snapshot', async () => {
  const { user } = setup(false, { validationDelay: true }); await go(user, 'Script');
  await user.type(screen.getByRole('textbox', { name: 'data_clean.py' }), 'print(1)');
  await go(user, 'Validação'); await go(user, 'Validar script');
  expect(screen.getByRole('progressbar')).toBeInTheDocument();
  await screen.findByText('Script validado');
  await go(user, 'Script'); await go(user, 'Salvar esta versão');
  await user.type(screen.getByRole('textbox', { name: 'data_clean.py' }), '# editado');
  await go(user, 'Validação');
  expect(screen.getByText('Script ainda não validado para o texto atual.')).toBeInTheDocument();
  expect(screen.queryByText('Script validado')).not.toBeInTheDocument();
  await go(user, 'Script'); await go(user, 'Restaurar');
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Restaurar versão' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  await go(user, 'Validação'); expect(screen.getByText('Script validado')).toBeInTheDocument();
}, 10000);

it('replaneja preservando conjunto e versões; sair não cria snapshot', async () => {
  const { user, onExit } = setup();
  await user.click(screen.getByRole('radio', { name: 'Conjunto de Saúde de Exemplo' }));
  await go(user, 'Script'); await user.type(screen.getByRole('textbox', { name: 'data_clean.py' }), 'print(1)');
  await go(user, 'Salvar esta versão'); await go(user, 'Replanejar');
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Replanejar' }));
  await screen.findByRole('heading', { name: 'Planejamento' });
  await go(user, 'Selecionar conjunto'); expect(screen.getByRole('radio', { name: 'Conjunto de Saúde de Exemplo' })).toBeChecked();
  await go(user, 'Script'); expect(screen.getByRole('textbox', { name: 'data_clean.py' })).toHaveValue('');
  expect(screen.getByRole('button', { name: 'Restaurar' })).toBeEnabled();
  await go(user, 'Salvar e sair'); expect(onExit).toHaveBeenCalledOnce();
  await go(user, 'Restaurar');
  expect(screen.getAllByRole('option')).toHaveLength(1);
});

it('mostra formulário condicional e envio com erro, repetição e sucesso locais', async () => {
  const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher);
  const { user } = setup(true, { initialSubmissionFail: true, submissionDelay: true }); await go(user, 'Submissão');
  expect(screen.getByText('Formulário FIAR')).toBeInTheDocument();
  await go(user, 'Enviar para avaliação'); expect(screen.getByText(/Enviando projeto/)).toBeInTheDocument();
  await screen.findByText(/Não foi possível concluir o envio/);
  cleanup();
  const success = setup(true); await go(success.user, 'Submissão');
  await go(success.user, 'Enviar para avaliação'); await screen.findByRole('heading', { name: 'Projeto enviado para avaliação' });
  await go(success.user, 'Acompanhar na Plataforma'); expect(success.onTrack).toHaveBeenCalledOnce(); expect(fetcher).not.toHaveBeenCalled();
});

it('exibe catálogo carregando, vazio e erro e preserva seleção de atributos ao navegar', async () => {
  let state = setup(false, { initialCatalog: 'loading' });
  expect(screen.getByRole('progressbar')).toBeInTheDocument();
  cleanup();
  state = setup(false, { initialCatalog: 'empty' });
  expect(screen.getByText('Nenhum conjunto de dados está disponível.')).toBeInTheDocument();
  cleanup();
  state = setup(false, { initialCatalog: 'error' });
  await go(state.user, 'Tentar novamente');
  await state.user.click(screen.getByRole('radio', { name: 'Conjunto de Saúde de Exemplo' }));
  await go(state.user, 'Explorar dados');
  await state.user.click(screen.getAllByText('Selecionar tabelas e atributos para o planejamento')[0]);
  await state.user.click(screen.getByRole('checkbox', { name: 'Usar patients.birth_year' }));
  await go(state.user, 'Script'); await go(state.user, 'Explorar dados');
  await state.user.click(screen.getAllByText('Selecionar tabelas e atributos para o planejamento')[0]);
  expect(screen.getByRole('checkbox', { name: 'Usar patients.birth_year' })).toBeChecked();
  expect(screen.getByText('Estrutura e amostras carregadas do catálogo de dados.')).toBeInTheDocument();
  expect(screen.queryByRole('textbox', { name: 'data_clean.py' })).not.toBeInTheDocument();
});

it('gera somente após confirmar, bloqueia o diálogo durante a operação e representa falha técnica', async () => {
  let finishGeneration!: () => void;
  const generationDelay = new Promise<void>((resolve) => { finishGeneration = resolve; });
  const { user } = setup(false, { generationDelay }); await go(user, 'Script');
  await go(user, 'Gerar novamente');
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Gerar novamente' }));
  await waitFor(() => expect(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' })).toBeDisabled());
  finishGeneration();
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect((screen.getByRole('textbox', { name: 'data_clean.py' }) as HTMLTextAreaElement).value).toContain('import pandas');
  expect(screen.getByRole('button', { name: 'Salvar esta versão' })).toBeEnabled();
  cleanup();
  const failedValidation = setup(false, { initialValidationScenario: 'failure' });
  await go(failedValidation.user, 'Validação');
  await go(failedValidation.user, 'Validar script');
  await screen.findByText('A validação encontrou pontos para revisar.');
  expect(screen.getByText('Segurança')).toBeInTheDocument();
  await go(failedValidation.user, 'Ir para submissão'); expect(screen.getByRole('heading', { name: 'Submeter para avaliação' })).toBeInTheDocument();
});

it('permite validar novamente na etapa de validação e reenvia projetos com revisão solicitada', async () => {
  const draftSession = projectSession({
    wizard_type: 'data_clean', current_step: 'validation', dataset_id: 1,
    script_content: exampleScript, validation_result: validationFixtures.success,
  });
  let latestDraft = draftSession;
  const revalidateDraft = vi.fn(async (script: string) => {
    latestDraft = { ...latestDraft, script_content: script, validation_result: validationFixtures.success, current_step: 'validation' };
    return latestDraft;
  });
  const { user: draftUser } = setup(false, {
    session: draftSession,
    onValidateScript: revalidateDraft,
    onUpdateSession: async (data) => {
      latestDraft = { ...latestDraft, ...data };
      return latestDraft;
    },
  });
  expect(screen.getByRole('button', { name: 'Validar script' })).toBeInTheDocument();
  await draftUser.click(screen.getByRole('button', { name: 'Validar script' }));
  await waitFor(() => expect(revalidateDraft).toHaveBeenCalledWith(exampleScript));
  expect(screen.getByRole('button', { name: 'Validar script' })).toBeEnabled();
  cleanup();

  const revisionSession = projectSession({
    current_step: 'export', dataset_id: 1,
    script_content: exampleScript,
    submission: {
      project_id: 12,
      project_version_id: 4,
      version_number: 2,
      source_wizard_session_id: 12,
      status: 'needs_changes',
      snapshot: {},
      revision_request: { evaluation_id: 7, justification: 'Revisar análise', requested_at: null },
    },
  });
  let latestSession = revisionSession;
  const validateScript = vi.fn(async (script: string) => {
    latestSession = { ...latestSession, script_content: script, validation_result: validationFixtures.success, current_step: 'validation' };
    return latestSession;
  });
  const { user } = setup(true, {
    session: revisionSession,
    onValidateScript: validateScript,
    onUpdateSession: async (data) => {
      latestSession = { ...latestSession, ...data };
      return latestSession;
    },
    submissionReview: {
      revisionRequested: true,
      projectPending: true,
      projectRequiredPending: true,
      questionnairePending: true,
      questionnaireRequiredPending: true,
      onReviewDetails: vi.fn(),
    },
  });

  expect(screen.getByText('Há campos obrigatórios pendentes no projeto. Acesse a revisão para conferir.')).toBeInTheDocument();
  expect(screen.getByText('Há campos obrigatórios pendentes no formulário FIAR. Acesse a revisão para conferir.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Enviar para avaliação' })).toBeInTheDocument();

  await go(user, 'Validação');
  expect(screen.getByRole('button', { name: 'Validar script' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Validar script' }));
  await waitFor(() => expect(validateScript).toHaveBeenCalledWith(exampleScript));
  expect(screen.getByRole('button', { name: 'Validar script' })).toBeEnabled();
  await go(user, 'Submissão');
  expect(screen.getByRole('button', { name: 'Enviar para avaliação' })).toBeInTheDocument();
});

it('preserva conversa local no snapshot e a recupera após replanejar', async () => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  const { user } = setup(); await go(user, 'Planejamento');
  await user.type(screen.getByRole('textbox', { name: 'Mensagem' }), 'Remover duplicatas');
  await go(user, 'Enviar mensagem');
  await screen.findByText(/Exemplo de planejamento:/);
  await go(user, 'Script'); await user.type(screen.getByRole('textbox', { name: 'data_clean.py' }), 'print(1)');
  await go(user, 'Salvar esta versão'); await go(user, 'Replanejar');
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Replanejar' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(screen.queryByText('Remover duplicatas')).not.toBeInTheDocument();
  await go(user, 'Script'); await go(user, 'Restaurar');
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Restaurar versão' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  await go(user, 'Planejamento'); expect(await screen.findByText('Remover duplicatas')).toBeInTheDocument();
}, 10000);

it('representa erro de planejamento sem chamar IA e permite repetir o envio', async () => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher);
  const { user } = setup(false, { initialChatFail: true }); await go(user, 'Planejamento');
  await user.type(screen.getByRole('textbox', { name: 'Mensagem' }), 'Revisar tipos');
  await go(user, 'Enviar mensagem');
  expect(screen.getByRole('button', { name: 'Enviar mensagem' })).toBeDisabled();
  await screen.findByText('Falha simulada no planejamento. Tente enviar novamente.');
  cleanup();
  const success = setup(); await go(success.user, 'Planejamento');
  await success.user.type(screen.getByRole('textbox', { name: 'Mensagem' }), 'Revisar tipos');
  await go(success.user, 'Enviar mensagem');
  expect(await screen.findByText(/Exemplo de planejamento:/)).toBeInTheDocument();
  expect(fetcher).not.toHaveBeenCalled();
});

it('habilita salvar uma nova versão quando só a validação muda', async () => {
  const { user } = setup(); await go(user, 'Script');
  await user.type(screen.getByRole('textbox', { name: 'data_clean.py' }), 'print(1)');
  await go(user, 'Salvar esta versão');
  expect(screen.getByRole('button', { name: 'Restaurar' })).toBeDisabled();
  await go(user, 'Validação'); await go(user, 'Validar script');
  await screen.findByText('Script validado');
  await go(user, 'Script');
  expect(screen.getByRole('button', { name: 'Salvar esta versão' })).toBeEnabled();
  await go(user, 'Salvar esta versão');
  expect(screen.getByText('Versão v2 salva')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Restaurar' })).toBeEnabled();
  await go(user, 'Restaurar');
  expect(screen.getByLabelText('Versão salva')).toHaveValue('1');
  expect(screen.getByRole('option', { name: /v2/ })).toBeDisabled();
});
