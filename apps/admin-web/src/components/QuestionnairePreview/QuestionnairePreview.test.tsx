import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import userEvent from '@testing-library/user-event';
import { NiarProvider } from '@niar/ui';
import type { QuestionnaireDefinition } from '@niar/contracts';
import { QuestionnairePreview } from './QuestionnairePreview';

const definition: QuestionnaireDefinition = {
  key: 'artefato', version: 1, title: 'Artefato de teste', use_in_project: false,
  information: { severity: 'info', content: 'Informação geral' },
  sections: [
    { id: 'source', index: 'A', title: 'Projeto', description: 'Descrição da seção', questions: [
      { id: 'tasks', type: 'table', index: 'A3', title: 'Tarefas', label: 'Cadastre as tarefas', reference: { id_column: 'code', value_column: 'name' }, columns: [
        { id: 'code', label: 'Código', type: 'text' }, { id: 'name', label: 'Tarefa', type: 'textarea' },
      ] },
    ] },
    { id: 'target', index: 'B', title: 'Detalhes', reference: { table_id: 'tasks' }, questions: [
      { id: 'name', type: 'text', index: 'B1', title: 'Identificação', label: 'Nome do modelo', required: true, description: 'Descrição da questão', information: { severity: 'warning', title: 'Atenção', content: 'Confira a identificação' } },
      { id: 'group', type: 'group', index: 'B2', title: 'Dados', fields: [
        { id: 'choices', type: 'checkbox', label: 'Quais dados?', options: [{ id: 'a', value: 'Imagens' }, { id: 'b', value: 'Texto' }] },
        { id: 'inner', type: 'table', label: 'Fontes de dados', columns: [{ id: 'source', label: 'Fonte', type: 'textarea' }] },
      ] },
    ] },
  ],
};

function Preview({ value = definition, useInProject }: { value?: QuestionnaireDefinition; useInProject?: boolean }) {
  return <NiarProvider><QuestionnairePreview definition={value} useInProject={useInProject} /></NiarProvider>;
}

afterEach(cleanup);

describe('QuestionnairePreview', () => {
  it('mostra a estrutura em listas e alerts sem controles ou respostas inventadas', () => {
    render(<Preview />);
    expect(screen.getAllByRole('alert')).toHaveLength(2);
    expect(screen.getByText('Descrição da questão')).toBeInTheDocument();
    expect(screen.getByText('• Imagens')).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Alternativas: Quais dados?' })).toHaveTextContent('Texto');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByText('Não preenchido')).not.toBeInTheDocument();
    expect(screen.queryByText('Enunciado')).not.toBeInTheDocument();
    expect(screen.queryByText('Tipo de resposta')).not.toBeInTheDocument();
    expect(screen.queryByText('Obrigatório')).not.toBeInTheDocument();
    expect(screen.queryByText('Coluna de descrição')).not.toBeInTheDocument();
  });

  it('preserva a hierarquia, as tabelas do grupo e as colunas da referência', () => {
    render(<Preview />);
    expect(screen.getByRole('heading', { name: 'B. Detalhes', level: 2 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'B2. Dados', level: 3 })).toBeInTheDocument();
    const table = screen.getByRole('table', { name: 'Tarefas' });
    expect(within(table).getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual(['Código', 'Tarefa']);
    expect(within(table).getAllByRole('cell').every((cell) => cell.textContent === '')).toBe(true);
    expect(screen.getByRole('table', { name: 'Fontes de dados' })).toHaveTextContent('Fonte');
    expect(screen.queryByText('Coluna identificadora')).not.toBeInTheDocument();
    expect(screen.queryByText('Coluna automática')).not.toBeInTheDocument();
  });

  it('separa cada seção em um card de leitura sem misturar seus itens', () => {
    render(<Preview />);
    const project = screen.getByRole('region', { name: 'Projeto' });
    const details = screen.getByRole('region', { name: 'Detalhes' });
    expect(within(project).getByRole('heading', { name: 'A. Projeto' })).toBeInTheDocument();
    expect(within(project).queryByRole('heading', { name: 'B2. Dados' })).not.toBeInTheDocument();
    expect(within(details).getByRole('heading', { name: 'B2. Dados' })).toBeInTheDocument();
  });

  it('navega por seção e reutiliza o renderer do shared sem fluxo de respostas próprio', async () => {
    const original = structuredClone(definition);
    render(<Preview useInProject />);
    const navigation = within(screen.getByRole('navigation', { name: 'Seções do formulário' }));
    expect(navigation.getAllByRole('tab')).toHaveLength(2);
    expect(screen.getByRole('table', { name: 'Tarefas' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: /Nome do modelo/ })).not.toBeInTheDocument();
    await userEvent.click(navigation.getByRole('tab', { name: 'B · Detalhes' }));
    expect(screen.getByRole('heading', { name: 'B · Detalhes' })).toBeInTheDocument();
    expect(screen.getByText('Nenhum item selecionado na tabela de referência desta seção.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Próximo|Anterior|Salvar|Submeter/i })).not.toBeInTheDocument();
    expect(definition).toEqual(original);
  });

  it('pode abrir diretamente a seção revisada sem remover o contexto de referência', () => {
    render(<NiarProvider><QuestionnairePreview definition={definition} useInProject initialSectionId="target" /></NiarProvider>);
    expect(screen.getByRole('heading', { name: 'B · Detalhes' })).toBeInTheDocument();
    expect(within(screen.getByRole('navigation', { name: 'Seções do formulário' })).getAllByRole('tab')).toHaveLength(2);
    expect(screen.getByText('Nenhum item selecionado na tabela de referência desta seção.')).toBeInTheDocument();
  });

  it('permite preencher a prévia localmente e conserva respostas ao trocar de seção', async () => {
    const original = structuredClone(definition);
    render(<Preview useInProject />);
    const navigation = within(screen.getByRole('navigation', { name: 'Seções do formulário' }));
    await userEvent.click(screen.getByRole('button', { name: 'Adicionar linha' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Código' }), 'T1');
    await userEvent.type(screen.getByRole('textbox', { name: 'Tarefa' }), 'Diagnóstico');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Aplicar' }));
    await userEvent.click(navigation.getByRole('tab', { name: 'B · Detalhes' }));
    expect(screen.getAllByText('T1 · Diagnóstico').length).toBeGreaterThan(0);
    await userEvent.type(screen.getByRole('textbox', { name: /Nome do modelo/ }), 'Modelo A');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Imagens' }));
    await userEvent.click(navigation.getByRole('tab', { name: /A · Projeto/ }));
    expect(screen.getByRole('textbox', { name: 'Código' })).toHaveValue('T1');
    await userEvent.click(navigation.getByRole('tab', { name: 'B · Detalhes' }));
    expect(screen.getByRole('textbox', { name: /Nome do modelo/ })).toHaveValue('Modelo A');
    expect(screen.getByRole('checkbox', { name: 'Imagens' })).toBeChecked();
    expect(definition).toEqual(original);
    expect(screen.queryByRole('button', { name: /Salvar|Submeter/i })).not.toBeInTheDocument();
  });

  it('usa o indicador retornado pelo recurso sem depender de publicação ou ativação', () => {
    render(<Preview value={{ ...definition, use_in_project: true }} useInProject={false} />);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Nome do modelo' })).toBeInTheDocument();
  });

  it.each([false, true])('mostra informação geral e do item uma única vez no modo formulário=%s', (useInProject) => {
    const value: QuestionnaireDefinition = {
      ...definition,
      sections: [{ id: 'single', title: 'Seção', questions: [{
        id: 'group', type: 'group', title: 'Grupo',
        information: { severity: 'warning', title: 'Orientação do grupo', content: 'Confira todos os campos.' },
        fields: [{ id: 'field', label: 'Campo', type: 'text' }],
      }] }],
    };
    render(<Preview value={value} useInProject={useInProject} />);
    expect(screen.getAllByText('Informação geral')).toHaveLength(1);
    expect(screen.getAllByText('Orientação do grupo')).toHaveLength(1);
    expect(screen.getAllByText('Confira todos os campos.')).toHaveLength(1);
    expect(screen.getAllByRole('alert')).toHaveLength(useInProject ? 3 : 2);
  });

  it('atualiza a definição recebida sem guardar respostas de outra versão', () => {
    const view = render(<Preview useInProject />);
    const next: QuestionnaireDefinition = {
      ...definition, version: 2,
      sections: [{ id: 'new', title: 'Nova seção', questions: [{ id: 'new_question', label: 'Nova pergunta', type: 'text', required: false }] }],
    };
    view.rerender(<Preview value={next} useInProject />);
    expect(screen.getByRole('heading', { name: 'Nova seção' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Nova pergunta' })).toBeEnabled();
    expect(screen.queryByRole('heading', { name: 'A · Projeto' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Próximo|Anterior|Salvar|Submeter/i })).not.toBeInTheDocument();
  });
});
