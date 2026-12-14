import { useState } from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NiarProvider } from '@niar/ui';
import type { QuestionnaireDefinition, QuestionnaireDraftAnswersInput } from '@niar/contracts';
import { afterEach, describe, expect, it } from 'vitest';
import { QuestionnaireSection, reconcileQuestionnaireAnswers } from './QuestionnaireSection';
import { questionnaireItemHeading } from './QuestionnaireItem';

const definition: QuestionnaireDefinition = {
  key: 'generic', version: 1, title: 'Artefato configurado', sections: [
    { id: 'a', index: 'A', title: 'Projeto', description: 'Descrição cadastrada', questions: [
      { id: 'name', type: 'text', index: 'A1', title: 'Identificação', label: 'Nome do projeto', required: true, information: { severity: 'info', title: 'Orientação', content: 'Texto vindo do JSON.' } },
      { id: 'details', type: 'textarea', label: 'Detalhamento', required: false },
      { id: 'status', type: 'radio', label: 'Situação', required: true, options: [{ id: 'new', value: 'Novo' }, { id: 'existing', value: 'Existente' }] },
      { id: 'choices', type: 'checkbox', label: 'Características', required: false, options: [{ id: 'a', value: 'Opção A' }, { id: 'b', value: 'Opção B' }] },
      { id: 'level', type: 'select', label: 'Nível', required: false, options: [{ id: 'one', value: 'Primeiro' }, { id: 'two', value: 'Segundo' }] },
      { id: 'group', type: 'group', title: 'Entradas e saídas', fields: [
        { id: 'input', type: 'textarea', label: 'Entradas' },
        { id: 'output', type: 'text', label: 'Saídas' },
        { id: 'inner', type: 'table', label: 'Tabela no grupo', columns: [{ id: 'value', label: 'Valor interno', type: 'text' }] },
      ] },
      { id: 'tasks', type: 'table', title: 'Tarefas', label: 'Informe as tarefas', reference: { id_column: 'code', value_column: 'name' }, columns: [
        { id: 'code', label: 'Código', type: 'text' }, { id: 'name', label: 'Tarefa', type: 'textarea' },
      ] },
    ] },
    { id: 'b', index: 'B', title: 'Detalhes das tarefas', reference: { table_id: 'tasks' }, questions: [
      { id: 'goal', type: 'text', label: 'Objetivo da tarefa', required: false },
    ] },
  ],
};
function Harness({ section = 'a', initial, readOnly = false }: { section?: string; initial?: QuestionnaireDraftAnswersInput; readOnly?: boolean }) {
  const [answers, setAnswers] = useState(initial ?? { questionnaire_id: 1, sections: {} });
  return <NiarProvider><QuestionnaireSection definition={definition} section={definition.sections.find(({ id }) => id === section)!} answers={answers} readOnly={readOnly} onChange={setAnswers} /><output aria-label="Respostas">{JSON.stringify(answers)}</output></NiarProvider>;
}
afterEach(cleanup);
describe('QuestionnaireSection', () => {
  it('interpreta os tipos e guarda IDs de alternativas sem conteúdo fixo do FIAR', async () => {
    render(<Harness />);
    expect(screen.getByRole('heading', { name: 'A · Projeto' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Texto vindo do JSON.');
    expect(screen.getByText('Situação *')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('textbox', { name: /Nome do projeto/ }));
    await userEvent.paste('Pesquisa');
    await userEvent.click(screen.getByRole('textbox', { name: 'Detalhamento' }));
    await userEvent.paste('Texto longo');
    await userEvent.click(screen.getByRole('radio', { name: 'Novo' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Opção B' }));
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Nível' }), 'two');
    await userEvent.click(screen.getByRole('textbox', { name: 'Entradas' }));
    await userEvent.paste('Dados');
    const answers = JSON.parse(screen.getByLabelText('Respostas').textContent ?? '{}');
    expect(answers.sections.a).toMatchObject({ name: 'Pesquisa', details: 'Texto longo', status: 'new', choices: ['b'], level: 'two', group: { input: 'Dados' } });
  });
  it('monta colunas e linhas editáveis, e adiciona Aplicar somente na referência externa', async () => {
    render(<Harness />);
    const source = screen.getByRole('table', { name: 'Tarefas' });
    const inner = screen.getByRole('table', { name: 'Tabela no grupo' });
    expect(within(source).getByRole('columnheader', { name: 'Aplicar' })).toBeInTheDocument();
    expect(within(inner).queryByRole('columnheader', { name: 'Aplicar' })).not.toBeInTheDocument();
    await userEvent.click(screen.getAllByRole('button', { name: 'Adicionar linha' })[1]);
    expect(within(source).getByRole('checkbox', { name: 'Aplicar' })).toBeDisabled();
    await userEvent.type(within(source).getByRole('textbox', { name: 'Código' }), 'T01');
    await userEvent.type(within(source).getByRole('textbox', { name: 'Tarefa' }), 'Predição');
    await userEvent.click(within(source).getByRole('checkbox', { name: 'Aplicar' }));
    const saved = JSON.parse(screen.getByLabelText('Respostas').textContent ?? '{}');
    expect(saved.sections.a.tasks[0]).toMatchObject({ values: { code: 'T01', name: 'Predição' }, selected: true });
    expect(saved.sections.b[0]).toMatchObject({ id: saved.sections.a.tasks[0].id, description: 'Predição', answers: {} });
    await userEvent.click(screen.getAllByRole('button', { name: 'Remover última linha' })[1]);
    expect(JSON.parse(screen.getByLabelText('Respostas').textContent ?? '{}').sections.b).toEqual([]);
  });
  it('mantém respostas ao renomear a tarefa pela identidade estável da linha', () => {
    const draft: QuestionnaireDraftAnswersInput = { questionnaire_id: 1, sections: {
      a: { tasks: [{ id: 'stable-row', values: { code: 'T02', name: 'Novo nome' }, selected: true }] },
      b: [{ id: 'stable-row', description: 'Nome antigo', answers: { goal: 'Resposta preservada' } }],
    } };
    expect(reconcileQuestionnaireAnswers(definition, draft).sections.b).toEqual([{ id: 'stable-row', description: 'Novo nome', answers: { goal: 'Resposta preservada' } }]);
  });
  it('renderiza cada tarefa selecionada e separa suas respostas', async () => {
    render(<Harness section="b" initial={{ questionnaire_id: 1, sections: { a: { tasks: [
      { id: 'r1', values: { code: 'T01', name: 'Predição' }, selected: true },
      { id: 'r2', values: { code: 'T02', name: 'Geração' }, selected: true },
      { id: 'r3', values: { code: 'T03', name: 'Não aplicar' }, selected: false },
    ] } } }} />);
    expect(screen.queryByText('Não aplicar')).not.toBeInTheDocument();
    const inputs = screen.getAllByRole('textbox', { name: 'Objetivo da tarefa' });
    await userEvent.type(inputs[0], 'Resposta 1'); await userEvent.type(inputs[1], 'Resposta 2');
    expect(JSON.parse(screen.getByLabelText('Respostas').textContent ?? '{}').sections.b).toEqual([
      { id: 'r1', description: 'Predição', answers: { goal: 'Resposta 1' } }, { id: 'r2', description: 'Geração', answers: { goal: 'Resposta 2' } },
    ]);
  });
  it('apresenta índice e título iguais uma vez só no cabeçalho', () => {
    expect(questionnaireItemHeading({ index: 'Confirmação', title: 'Confirmação' })).toBe('Confirmação');
    expect(questionnaireItemHeading({ index: 'A1.', title: 'Identificação' })).toBe('A1. Identificação');
    expect(questionnaireItemHeading({ title: 'Somente título' })).toBe('Somente título');
    expect(questionnaireItemHeading({})).toBe('');
  });
  it('oferece o mesmo renderizador em leitura, sem ações de edição', () => {
    render(<Harness readOnly initial={{ questionnaire_id: 1, sections: { a: { name: 'Projeto salvo', status: 'existing', choices: ['a'], level: 'two' } } }} />);
    expect(screen.getByText('Projeto salvo')).toBeInTheDocument();
    expect(screen.getByText('Existente')).toBeInTheDocument();
    expect(screen.getByText('Segundo')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Adicionar linha' })).not.toBeInTheDocument();
  });
});
