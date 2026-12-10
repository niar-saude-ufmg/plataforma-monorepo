import { useState } from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NiarProvider } from '@niar/ui';
import { reconcileQuestionnaireAnswers } from '@niar/shared';
import type { QuestionnaireDraftAnswersInput } from '@niar/contracts';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProjectQuestionnaire } from './ProjectQuestionnaire';
import {
  getQuestionnaireNavigationIndex,
  getQuestionnaireNavigationItems,
  getQuestionnaireNavigationView,
} from '../../hooks/use-project-questionnaire/use-project-questionnaire.steps';
import { PROJECT_STEP_CONFIG, PROJECT_QUESTIONNAIRE_TEXTS } from '../../pages/Project/Project.steps';
import { FIAR_DEFINITION, FIAR_QUESTIONNAIRE } from '../../tests/fixtures/questionnaire.fixture';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const empty: QuestionnaireDraftAnswersInput = { questionnaire_id: FIAR_QUESTIONNAIRE.id, sections: {} };

const withTasks = (): QuestionnaireDraftAnswersInput => reconcileQuestionnaireAnswers(FIAR_DEFINITION, {
  questionnaire_id: FIAR_QUESTIONNAIRE.id,
  sections: {
    parte_a: {
      a3_tarefas: [
        { id: 'row_01', values: { task_id: 'T-01', task_name: 'Predição de internação', task_status: 'Apresentada para avaliação' }, selected: true },
        { id: 'row_02', values: { task_id: 'T-02', task_name: 'Dados sintéticos', task_status: 'Apresentada para avaliação' }, selected: true },
        { id: 'row_03', values: { task_id: 'T-03', task_name: 'Classificação de imagem', task_status: 'Apenas prevista' }, selected: false },
      ],
    },
  },
});

function Harness({ initial = empty, initialItemId, initialSectionId }: {
  initial?: QuestionnaireDraftAnswersInput; initialSectionId?: string; initialItemId?: string;
}) {
  const [answers, setAnswers] = useState(initial);
  const items = getQuestionnaireNavigationItems(FIAR_DEFINITION);
  const [activeIndex, setActiveIndex] = useState(() => getQuestionnaireNavigationIndex(items, initialSectionId, initialItemId));
  const [visited, setVisited] = useState<ReadonlySet<string>>(() => new Set());
  const navigationItems = getQuestionnaireNavigationView(FIAR_DEFINITION, answers, visited);
  const presentationItems = navigationItems;
  const presentationConfig = PROJECT_STEP_CONFIG.questionnaire.navigationPresentation!;
  const current = presentationItems[activeIndex];
  const next = presentationItems[activeIndex + 1];
  const presentation = {
    currentLabel: current ? presentationConfig.currentLabel?.(current) ?? '' : '',
    nextLabel: next ? presentationConfig.next.label : presentationConfig.next.lastLabel,
    nextDescription: next
      ? presentationConfig.next.description?.(next) ?? ''
      : presentationConfig.next.lastDescription ?? '',
  };
  const changeStep = (index: number) => {
    const current = items[activeIndex];
    if (current?.section.reference && !current.item && index !== activeIndex) {
      setVisited((value) => new Set(value).add(current.section.id));
    }
    setActiveIndex(index);
  };
  const noop = () => undefined;
  return <NiarProvider>
    <ProjectQuestionnaire texts={PROJECT_QUESTIONNAIRE_TEXTS} questionnaire={FIAR_QUESTIONNAIRE} answers={answers}
      navigationItems={navigationItems} activeIndex={activeIndex}
      currentLabel={presentation.currentLabel} nextLabel={presentation.nextLabel}
      nextDescription={presentation.nextDescription} saving={false}
      onChange={setAnswers} onStepChange={changeStep} onBack={noop} onNext={noop} onExit={noop} />
    <output aria-label="Respostas">{JSON.stringify(answers)}</output>
  </NiarProvider>;
}

const saved = () => JSON.parse(screen.getByLabelText('Respostas').textContent ?? '{}') as QuestionnaireDraftAnswersInput;
const step = (name: RegExp) => screen.getByRole('tab', { name });

describe('Formulário FIAR gerado pela definição', () => {
  it('monta o roteiro a partir do JSON, da Parte A à Confirmação', () => {
    render(<Harness />);
    const navigation = screen.getByRole('tablist', { name: 'Itens do formulário' });
    const steps = within(navigation).getAllByRole('tab').map((tab) => tab.textContent ?? '');

    // 18 itens da definição mais a abertura da Parte B, que lista as tarefas aplicadas.
    expect(steps).toHaveLength(19);
    expect(steps[0]).toContain('Controle do documento');
    for (const index of ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7']) {
      expect(steps.some((label) => label.includes('Parte A · Projeto') && label.includes(`${index}.`))).toBe(true);
    }
    for (const index of ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8']) {
      expect(steps.some((label) => label.includes('Parte B · Tarefa de IA') && label.includes(`${index}.`))).toBe(true);
    }
    const last = steps[steps.length - 1];
    expect(last).toContain('Confirmação');
    // Índice igual ao título não é repetido na navegação.
    expect(last).not.toContain('Confirmação. Confirmação');
  });

  it('apresenta nome e versão da plataforma, não a versão do documento fonte', () => {
    render(<Harness />);
    expect(screen.getByRole('heading', { name: FIAR_QUESTIONNAIRE.title })).toBeInTheDocument();
    expect(screen.getByText('Modelo 1.0')).toBeInTheDocument();
  });

  it('navega entre os itens mantendo o que já foi digitado e sem chamar a API', async () => {
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    render(<Harness />);

    await userEvent.click(step(/A2\. Objetivo do projeto/));
    await userEvent.click(screen.getByRole('textbox', { name: /Qual problema o projeto busca resolver/ }));
    await userEvent.paste('Reduzir o tempo de laudo.');

    await userEvent.click(step(/A1\. Identificação/));
    expect(screen.getByRole('textbox', { name: 'Instituição e equipe' })).toBeInTheDocument();
    await userEvent.click(step(/A2\. Objetivo do projeto/));

    expect(screen.getByRole('textbox', { name: /Qual problema o projeto busca resolver/ })).toHaveValue('Reduzir o tempo de laudo.');
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('permite chegar ao último item com o formulário vazio', async () => {
    render(<Harness />);
    await userEvent.click(step(/Confirmação/));

    expect(screen.getByRole('textbox', { name: 'Nome de quem preencheu ou atualizou' })).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeEnabled();
    expect(saved().sections).toEqual({});
  });

  it('abre a Parte B pela lista das tarefas aplicadas', async () => {
    render(<Harness initial={withTasks()} />);
    const overview = screen.getAllByRole('tab', { name: /Parte B · Tarefa de IA/ })[0];
    expect(overview.querySelector('[data-testid="CheckCircleIcon"]')).not.toBeInTheDocument();
    await userEvent.click(overview);

    expect(screen.getByText('Seção atual: Parte B · Tarefa de IA')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Tarefas selecionadas' })).toBeInTheDocument();
    expect(screen.getByText(/Esta seção será preenchida para as 2 tarefas marcadas em A3\. Tarefas de IA/)).toBeInTheDocument();
    const list = within(screen.getByRole('list', { name: 'Tarefas selecionadas' })).getAllByRole('listitem');
    expect(list.map((item) => item.textContent)).toEqual(['T-01 · Predição de internação', 'T-02 · Dados sintéticos']);
    expect(overview.querySelector('[data-testid="CheckCircleIcon"]')).not.toBeInTheDocument();

    await userEvent.click(step(/A1\. Identificação/));
    expect(overview.querySelector('[data-testid="CheckCircleIcon"]')).toBeInTheDocument();
  });

  it('avisa quando nenhuma tarefa foi aplicada', async () => {
    render(<Harness />);
    const overview = screen.getAllByRole('tab', { name: /Parte B · Tarefa de IA/ })[0];
    await userEvent.click(overview);

    expect(screen.getByText('Nenhum item aplicado em A3. Tarefas de IA. Volte à tabela e marque a coluna Aplicar.')).toBeInTheDocument();
    await userEvent.click(step(/A1\. Identificação/));
    expect(overview.querySelector('[data-testid="CheckCircleIcon"]')).not.toBeInTheDocument();
  });

  it('marca na navegação os itens que já têm resposta', async () => {
    render(<Harness />);
    const answered = () => within(screen.getByRole('tablist', { name: 'Itens do formulário' }))
      .getAllByRole('tab').filter((tab) => tab.querySelector('[data-testid="CheckCircleIcon"]'));

    expect(answered()).toHaveLength(0);
    await userEvent.click(step(/A2\. Objetivo do projeto/));
    await userEvent.click(screen.getByRole('textbox', { name: /Qual problema o projeto busca resolver/ }));
    await userEvent.paste('Reduzir o tempo de laudo.');
    expect(answered()).toHaveLength(1);
  });

  it('linha de tabela vazia não conta como item respondido', async () => {
    render(<Harness />);
    const marked = (name: RegExp) => Boolean(step(name).querySelector('[data-testid="CheckCircleIcon"]'));

    await userEvent.click(step(/A3\. Tarefas de IA/));
    await userEvent.click(screen.getByRole('button', { name: 'Adicionar linha' }));
    expect(marked(/A3\. Tarefas de IA/)).toBe(false);

    await userEvent.type(screen.getByRole('textbox', { name: 'ID no formulário' }), 'T-01');
    expect(marked(/A3\. Tarefas de IA/)).toBe(true);
  });

  it('gera um bloco da Parte B por tarefa aplicada e separa as respostas', async () => {
    render(<Harness initial={withTasks()} />);
    await userEvent.click(step(/B1\. O que a tarefa faz/));

    const blocks = screen.getAllByRole('textbox', { name: /Descreva, em linguagem simples/ });
    expect(blocks).toHaveLength(2);
    expect(screen.getByText('T-01 · Predição de internação')).toBeInTheDocument();
    expect(screen.getByText('T-02 · Dados sintéticos')).toBeInTheDocument();
    expect(document.querySelectorAll('.questionnaire-occurrence__title')).toHaveLength(2);

    await userEvent.click(blocks[0]);
    await userEvent.paste('Prevê internação.');
    await userEvent.click(blocks[1]);
    await userEvent.paste('Gera registros sintéticos.');

    expect(saved().sections.parte_b).toEqual([
      { id: 'row_01', description: 'Predição de internação', answers: { b1_objetivo: 'Prevê internação.' } },
      { id: 'row_02', description: 'Dados sintéticos', answers: { b1_objetivo: 'Gera registros sintéticos.' } },
    ]);
  });

  it('desmarcar Aplicar remove só o bloco daquela tarefa', async () => {
    const initial = withTasks();
    initial.sections.parte_b = [
      { id: 'row_01', description: 'Predição de internação', answers: { b1_objetivo: 'Prevê internação.' } },
      { id: 'row_02', description: 'Dados sintéticos', answers: { b1_objetivo: 'Gera registros sintéticos.' } },
    ];
    render(<Harness initial={initial} />);

    await userEvent.click(step(/A3\. Tarefas de IA/));
    const table = screen.getByRole('table', { name: 'Tarefas de IA' });
    await userEvent.click(within(table).getAllByRole('checkbox', { name: 'Aplicar' })[0]);

    expect(saved().sections.parte_b).toEqual([
      { id: 'row_02', description: 'Dados sintéticos', answers: { b1_objetivo: 'Gera registros sintéticos.' } },
    ]);

    await userEvent.click(step(/B1\. O que a tarefa faz/));
    expect(screen.getAllByRole('textbox', { name: /Descreva, em linguagem simples/ })).toHaveLength(1);
    expect(screen.getByRole('textbox', { name: /Descreva, em linguagem simples/ })).toHaveValue('Gera registros sintéticos.');
  });

  it('renomear a tarefa não troca nem perde as respostas do bloco', async () => {
    const initial = withTasks();
    initial.sections.parte_b = [
      { id: 'row_01', description: 'Predição de internação', answers: { b1_objetivo: 'Prevê internação.' } },
      { id: 'row_02', description: 'Dados sintéticos', answers: { b1_objetivo: 'Gera registros sintéticos.' } },
    ];
    render(<Harness initial={initial} />);

    await userEvent.click(step(/A3\. Tarefas de IA/));
    const names = screen.getAllByRole('textbox', { name: 'Tarefa de IA (nome curto)' });
    await userEvent.clear(names[0]);
    await userEvent.type(names[0], 'Predição de alta');

    await userEvent.click(step(/B1\. O que a tarefa faz/));
    expect(screen.getByText('T-01 · Predição de alta')).toBeInTheDocument();
    expect(screen.getAllByRole('textbox', { name: /Descreva, em linguagem simples/ })[0]).toHaveValue('Prevê internação.');
  });

  it('apresenta as alternativas da definição e guarda os IDs escolhidos', async () => {
    render(<Harness initial={withTasks()} />);
    await userEvent.click(step(/B3\. Dados/));

    await userEvent.click(screen.getAllByRole('checkbox', { name: 'Incluem informações de saúde' })[0]);
    expect(saved().sections.parte_b).toMatchObject([
      { id: 'row_01', answers: { b3_dados: { b3_pessoais: ['option_3'] } } },
      { id: 'row_02', answers: {} },
    ]);
  });
});
