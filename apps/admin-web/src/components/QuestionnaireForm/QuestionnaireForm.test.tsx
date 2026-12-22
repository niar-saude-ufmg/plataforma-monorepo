import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NiarProvider, Button } from '@niar/ui';
import type { QuestionnaireInformation, QuestionnaireQuestion, QuestionnaireSection } from '@niar/contracts';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  QuestionnaireForm, QuestionnaireFormActions, QuestionnaireGroupEditor, QuestionnaireItemCard,
  QuestionnaireItemHeader, QuestionnaireItemActions, QuestionnaireInformationEditor,
  QuestionnaireQuestionFields, QuestionnaireGroupFieldEditor, QuestionnaireOptionsEditor,
  QuestionnaireColumnsEditor, QuestionnaireTableFields, QuestionnaireTableReferenceEditor,
  QuestionnaireDetails, QuestionnaireSectionFields, QuestionnaireSectionEditor, QuestionnaireSectionsTable,
  type QuestionnaireOptionEditorRow,
} from './index';

const show = (children: React.ReactNode) => render(<NiarProvider>{children}</NiarProvider>);
const question: QuestionnaireQuestion = { id: 'purpose', index: 'B1', title: 'Objetivo', label: 'Descreva o objetivo', type: 'textarea', required: true };
afterEach(cleanup);

describe('QuestionnaireForm: composição conforme Figma', () => {
  it('compõe formulário, grupo e ações por children preservando ordem e sem conteúdo por props', () => {
    show(<QuestionnaireForm title="Novo artefato">
      <QuestionnaireGroupEditor>
        <QuestionnaireItemHeader kind="group" index="B2" title="Entradas e saídas" onKindChange={vi.fn()} onChange={vi.fn()} />
        <QuestionnaireItemCard aria-label="Campo de entrada"><span>Entradas</span></QuestionnaireItemCard>
        <QuestionnaireItemCard aria-label="Campo de saída"><span>Saídas</span></QuestionnaireItemCard>
        <QuestionnaireInformationEditor onChange={vi.fn()} />
        <QuestionnaireItemActions onAdd={vi.fn()} />
      </QuestionnaireGroupEditor>
      <QuestionnaireFormActions><Button>Cancelar</Button><Button>Finalizar</Button></QuestionnaireFormActions>
    </QuestionnaireForm>);
    expect(screen.getByRole('heading', { name: 'Novo artefato' })).toBeInTheDocument();
    const group = screen.getByRole('region', { name: 'Grupo de questões' });
    expect(within(group).getByRole('textbox', { name: 'Título' })).toHaveValue('Entradas e saídas');
    expect(screen.getByText('Entradas').compareDocumentPosition(screen.getByText('Saídas')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Finalizar' })).toBeInTheDocument();
  });

  it('mantém informação opcional desabilitada e só emite objeto quando selecionada', async () => {
    const change = vi.fn();
    function Harness() {
      const [value, setValue] = useState<QuestionnaireInformation>();
      return <QuestionnaireInformationEditor value={value} onChange={(next) => { change(next); setValue(next); }} />;
    }
    show(<Harness />);
    expect(screen.getByLabelText('Tipo da informação')).toBeDisabled();
    expect(screen.getByLabelText('Texto da informação')).toBeDisabled();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Adicionar informação' }));
    expect(screen.getByLabelText('Texto da informação')).toBeEnabled();
    fireEvent.change(screen.getByLabelText('Tipo da informação'), { target: { value: 'warning' } });
    fireEvent.change(screen.getByLabelText('Texto da informação'), { target: { value: 'Confira os dados.' } });
    expect(change).toHaveBeenLastCalledWith({ severity: 'warning', content: 'Confira os dados.' });
    fireEvent.change(screen.getByLabelText('Título da informação · opcional'), { target: { value: 'Atenção' } });
    fireEvent.change(screen.getByLabelText('Título da informação · opcional'), { target: { value: '' } });
    expect(change).toHaveBeenLastCalledWith({ severity: 'warning', content: 'Confira os dados.' });
    await userEvent.click(screen.getByRole('checkbox', { name: 'Adicionar informação' }));
    expect(change).toHaveBeenLastCalledWith(undefined);
    expect(screen.getByLabelText('Texto da informação')).toBeDisabled();
  });

  it('usa labels do contrato e apresenta os erros nos campos nativos do DS', () => {
    show(<QuestionnaireInformationEditor value={{ severity: 'info', content: '' }} onChange={vi.fn()} errors={{ content: 'Informe o texto.' }} />);
    expect(screen.getByRole('option', { name: 'Informativa' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Aviso' })).toBeInTheDocument();
    expect(screen.getByLabelText('Texto da informação')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Informe o texto.')).toBeInTheDocument();
  });

  it('preserva a questão ao alterar enunciado/obrigatório e delega troca de tipo', async () => {
    const change = vi.fn(); const type = vi.fn();
    show(<QuestionnaireQuestionFields value={question} onChange={change} onTypeChange={type} />);
    fireEvent.change(screen.getByLabelText('Enunciado'), { target: { value: 'Novo enunciado' } });
    expect(change).toHaveBeenLastCalledWith({ ...question, label: 'Novo enunciado' });
    await userEvent.click(screen.getByRole('checkbox', { name: 'Resposta obrigatória' }));
    expect(change).toHaveBeenLastCalledWith({ ...question, required: false });
    fireEvent.change(screen.getByLabelText('Tipo de resposta'), { target: { value: 'checkbox' } });
    expect(type).toHaveBeenCalledWith('checkbox');
    expect(question.type).toBe('textarea');
  });

  it('não repete índice/título no item do grupo, permite descrição e não permite grupo aninhado', () => {
    const change = vi.fn();
    show(<QuestionnaireGroupFieldEditor value={{ id: 'input', label: 'Entradas', type: 'textarea' }} onChange={change} onKindChange={vi.fn()} onQuestionTypeChange={vi.fn()}>
      <QuestionnaireItemActions onAdd={vi.fn()} />
    </QuestionnaireGroupFieldEditor>);
    expect(screen.queryByLabelText('Índice')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Título')).not.toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Grupo' })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Enunciado')).toHaveValue('Entradas');
    expect(screen.getByLabelText('Tipo do item')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Descrição · opcional'), { target: { value: 'Detalhamento' } });
    expect(change).toHaveBeenCalledWith({ id: 'input', label: 'Entradas', type: 'textarea', description: 'Detalhamento' });
  });

  it('compõe a tabela no grupo sem duplicar enunciado ou adicionar referência', () => {
    show(<QuestionnaireGroupFieldEditor value={{ id: 'sources', type: 'table', label: 'Fontes', columns: [] }} onChange={vi.fn()} onKindChange={vi.fn()} onQuestionTypeChange={vi.fn()}>
      <QuestionnaireTableFields label="Fontes" columnCount="3" onLabelChange={vi.fn()} onColumnCountChange={vi.fn()} />
    </QuestionnaireGroupFieldEditor>);
    expect(screen.getAllByLabelText('Enunciado')).toHaveLength(1);
    expect(screen.getByLabelText('Quantidade de colunas')).toHaveValue('3');
    expect(screen.queryByRole('checkbox', { name: 'Disponibilizar tabela como referência' })).not.toBeInTheDocument();
  });

  it('exibe apenas + quando não há evento de remoção e respeita disabled', async () => {
    const add = vi.fn(); const remove = vi.fn();
    const view = show(<QuestionnaireItemActions onAdd={add} />);
    expect(screen.queryByRole('button', { name: 'Remover questão' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Adicionar questão abaixo' }));
    expect(add).toHaveBeenCalledOnce();
    view.rerender(<NiarProvider><QuestionnaireItemActions onAdd={add} onRemove={remove} disabled /></NiarProvider>);
    expect(screen.getByRole('button', { name: 'Remover questão' })).toBeDisabled();
    screen.getByRole('button', { name: 'Remover questão' }).click();
    expect(remove).not.toHaveBeenCalled();
  });

  it('insere após a alternativa acionada, remove por identidade local e mantém foco ao editar ID', async () => {
    const add = vi.fn(); const remove = vi.fn();
    function Harness() {
      const [rows, setRows] = useState<QuestionnaireOptionEditorRow[]>([
        { editorId: 'first', value: { id: 'own', value: 'Base própria' } },
        { editorId: 'second', value: { id: 'niar', value: 'Base NIAR' } },
      ]);
      return <QuestionnaireOptionsEditor questionId="origin" rows={rows} onQuestionIdChange={vi.fn()}
        onChange={(key, value) => setRows(rows.map((row) => row.editorId === key ? { ...row, value } : row))} onAdd={add} onRemove={remove} />;
    }
    show(<Harness />);
    const first = within(screen.getByRole('group', { name: 'Alternativa 1' }));
    const input = first.getByLabelText('ID da alternativa');
    await userEvent.click(input);
    fireEvent.change(input, { target: { value: 'updated' } });
    expect(input).toHaveFocus();
    expect(input).toHaveValue('updated');
    await userEvent.click(first.getByRole('button', { name: 'Adicionar alternativa após 1' }));
    expect(add).toHaveBeenCalledWith('first');
    await userEvent.click(first.getByRole('button', { name: 'Remover alternativa 1' }));
    expect(remove).toHaveBeenCalledWith('first');
  });

  it('não remove a única alternativa e não inventa ID para uma nova linha', async () => {
    const add = vi.fn();
    show(<QuestionnaireOptionsEditor questionId="choices" rows={[{ editorId: 'only', value: { id: '', value: '' } }]} onQuestionIdChange={vi.fn()} onChange={vi.fn()} onAdd={add} onRemove={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /Remover alternativa/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Adicionar alternativa após 1' }));
    expect(add).toHaveBeenCalledWith('only');
  });

  it('cada coluna tem RadioGroup independente, somente texto curto/longo, e não remove a última', async () => {
    const change = vi.fn();
    show(<QuestionnaireColumnsEditor tableId="sources" rows={[{ editorId: 'col', value: { id: 'name', label: 'Fonte', type: 'text' } }]} onTableIdChange={vi.fn()} onChange={change} onAdd={vi.fn()} onRemove={vi.fn()} />);
    expect(screen.getAllByRole('radio')).toHaveLength(2);
    await userEvent.click(screen.getByRole('radio', { name: 'Texto longo' }));
    expect(change).toHaveBeenCalledWith('col', { id: 'name', label: 'Fonte', type: 'textarea' });
    expect(screen.queryByRole('button', { name: /Remover coluna/ })).not.toBeInTheDocument();
  });

  it('referência seleciona colunas distintas e não cadastra Aplicar como coluna', async () => {
    function Harness() {
      const [value, setValue] = useState<{ id_column: string; value_column: string }>();
      return <QuestionnaireTableReferenceEditor value={value} onChange={setValue} columns={[
        { id: 'code', label: 'Código', type: 'text' }, { id: 'name', label: 'Nome', type: 'textarea' },
      ]} />;
    }
    show(<Harness />);
    expect(screen.queryByLabelText('Coluna de identificação')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Disponibilizar tabela como referência' }));
    fireEvent.change(screen.getByLabelText('Coluna de identificação'), { target: { value: 'code' } });
    const description = screen.getByLabelText('Coluna de descrição');
    expect(within(description).getByRole('option', { name: 'Código' })).toBeDisabled();
    expect(screen.queryByRole('option', { name: 'Aplicar' })).not.toBeInTheDocument();
    expect(screen.getByText(/coluna Aplicar é acrescentada automaticamente/)).toBeInTheDocument();
  });

  it('apresenta versão somente leitura e bloqueia apenas identificação na edição', () => {
    show(<QuestionnaireDetails value={{ key: 'entry', title: 'Formulário' }} onChange={vi.fn()} version={2} identificationDisabled />);
    expect(screen.getByText('2.0')).toBeInTheDocument();
    expect(screen.queryByLabelText('Versão')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Nome do artefato')).toBeDisabled();
    expect(screen.getByLabelText('Chave do artefato')).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: 'Usar como formulário na construção do projeto' })).toBeEnabled();
  });

  it('seção delega opções de origem ao controlador e remove reference ao desmarcar', async () => {
    const change = vi.fn();
    show(<QuestionnaireSectionFields value={{ id: 'b', title: 'Tarefa de IA', reference: { table_id: 'tasks' } }} onChange={change} referenceOptions={[{ value: 'tasks', label: 'A3 · Tarefas de IA' }]} />);
    expect(screen.getByLabelText('Tabela de referência')).toHaveValue('tasks');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Adicionar referência' }));
    expect(change).toHaveBeenCalledWith({ id: 'b', title: 'Tarefa de IA' });
  });

  it('editor tem quatro etapas e recebe conteúdo e botões como filhos', () => {
    show(<QuestionnaireSectionEditor title="Nova seção" activeStep={2}>
      <p>Conteúdo da configuração</p>
      <QuestionnaireFormActions><Button>Voltar</Button><Button>Próximo</Button></QuestionnaireFormActions>
    </QuestionnaireSectionEditor>);
    expect(screen.getByText('Dados da seção')).toBeInTheDocument();
    expect(screen.getByText('Questões')).toBeInTheDocument();
    expect(screen.getByText('Configuração')).toBeInTheDocument();
    expect(screen.getByText('Revisão')).toBeInTheDocument();
    expect(screen.getByText('Conteúdo da configuração')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Voltar' })).toBeInTheDocument();
  });

  it('reutiliza a Table expansível do DS e envia IDs de seção para editar/expandir', async () => {
    const edit = vi.fn(); const expand = vi.fn();
    const section: QuestionnaireSection = { id: 'project', title: 'Projeto', questions: [
      question,
      { id: 'flow', index: 'B2', title: 'Entradas e saídas', type: 'group', fields: [] },
      { id: 'models', index: 'B4', title: 'Modelos', type: 'table', label: 'Descreva os modelos', columns: [] },
      { id: 'legacy', label: 'Questão sem índice/título', type: 'text', required: false },
    ] };
    show(<QuestionnaireSectionsTable sections={[section]} expandedIds={['project']} onEdit={edit} onExpandChange={expand} />);
    expect(screen.getByRole('table', { name: 'Seções do artefato' })).toBeInTheDocument();
    const items = within(screen.getByRole('table', { name: 'Questões de Projeto' }));
    expect(items.getAllByRole('columnheader').map((node) => node.textContent)).toEqual(['ID', 'Índice', 'Título', 'Tipo']);
    expect(items.getAllByRole('row').slice(1).map((row) => within(row).getAllByRole('cell').map((cell) => cell.textContent))).toEqual([
      ['purpose', 'B1', 'Objetivo', 'Simples'],
      ['flow', 'B2', 'Entradas e saídas', 'Grupo'],
      ['models', 'B4', 'Modelos', 'Tabela'],
      ['legacy', '—', '—', 'Simples'],
    ]);
    expect(items.queryByText('Descreva o objetivo')).not.toBeInTheDocument();
    expect(items.queryByText('Texto longo')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Expandir questões da seção' }));
    expect(expand).toHaveBeenCalledWith('project');
    await userEvent.click(screen.getByRole('button', { name: 'Editar' }));
    expect(edit).toHaveBeenCalledWith('project');
  });
});
