import type { QuestionnaireDefinition, QuestionnaireDraftAnswersInput } from '@niar/contracts';
import { describe, expect, it } from 'vitest';
import { getQuestionnaireProgress } from './use-project-review.steps';

const definition: QuestionnaireDefinition = {
  key: 'review_validation', version: 1, title: 'Formulário', sections: [
    { id: 'project', title: 'Projeto', questions: [
      { id: 'name', type: 'text', label: 'Nome do projeto', required: true },
      { id: 'access', type: 'group', title: 'Acesso', fields: [
        { id: 'institution', type: 'text', label: 'Instituição', required: true },
        { id: 'contact', type: 'text', label: 'Contato', required: false },
      ] },
      { id: 'tasks', type: 'table', label: 'Tarefas', required: true,
        columns: [{ id: 'code', label: 'Código', type: 'text' }, { id: 'name', label: 'Nome', type: 'text' }],
        reference: { id_column: 'code', value_column: 'name' } },
    ] },
    { id: 'task_details', title: 'Detalhes das tarefas', reference: { table_id: 'tasks' }, questions: [
      { id: 'goal', type: 'textarea', label: 'Objetivo', required: true },
    ] },
  ],
};

describe('getQuestionnaireProgress', () => {
  it('lista somente os campos obrigatórios pendentes, incluindo grupo e ocorrência de tarefa', () => {
    const answers: QuestionnaireDraftAnswersInput = {
      questionnaire_id: 7,
      sections: {
        project: {
          name: 'Projeto piloto',
          access: { institution: 'NIAR' },
          tasks: [{ id: 'task-1', values: { code: 'T1', name: 'Classificação' }, selected: true }],
        },
        task_details: [{ id: 'task-1', description: 'Classificação', answers: {} }],
      },
    };

    expect(getQuestionnaireProgress(definition, answers)).toEqual({
      total: 5,
      answered: 3,
      requiredTotal: 4,
      pending: [
        { label: 'Projeto · Acesso · Contato', required: false },
        { label: 'Detalhes das tarefas · Objetivo · Classificação', required: true },
      ],
    });
  });

  it('lista campos vazios e omite campos opcionais já preenchidos', () => {
    const progress = getQuestionnaireProgress(definition, {
      questionnaire_id: 7,
      sections: { project: { access: { contact: 'opcional' } } },
    });

    expect(progress.total).toBe(4);
    expect(progress.requiredTotal).toBe(3);
    expect(progress.pending).toContainEqual({ label: 'Projeto · Nome do projeto', required: true });
    expect(progress.pending).toContainEqual({ label: 'Projeto · Acesso · Instituição', required: true });
    expect(progress.pending).toContainEqual({ label: 'Projeto · Tarefas', required: true });
    expect(progress.pending).not.toContainEqual({ label: 'Projeto · Acesso · Contato', required: false });
    expect(progress.pending).toHaveLength(3);
  });

  it('mantém campos opcionais vazios como pendências sem obrigatoriedade', () => {
    const optionalDefinition: QuestionnaireDefinition = {
      ...definition,
      sections: [{ id: 'optional', title: 'Opcional', questions: [
        { id: 'note', type: 'text', label: 'Observação', required: false },
      ] }],
    };
    expect(getQuestionnaireProgress(optionalDefinition, null)).toEqual({
      total: 1, answered: 0, requiredTotal: 0,
      pending: [{ label: 'Opcional · Observação', required: false }],
    });
  });
});

describe('getProjectProgress', () => {
  it('retorna todos os campos/seções vazios e sinaliza obrigatoriedade sem nomes fixos', async () => {
    const { getProjectProgress } = await import('./use-project-review.steps');
    expect(getProjectProgress([
      { key: 'context', label: 'Contexto', required: true },
      { key: 'references', label: 'Referências', required: false },
    ], { context: 'Texto' }, { label: 'Título do projeto', value: 'Estudo piloto', required: true })).toEqual({
      total: 3,
      answered: 2,
      requiredTotal: 2,
      pending: [{ label: 'Referências', required: false }],
    });
  });

  it('lista o título do projeto como campo obrigatório quando estiver vazio', async () => {
    const { getProjectProgress } = await import('./use-project-review.steps');
    expect(getProjectProgress([], {}, {
      label: 'Título do projeto', value: '', required: true,
    })).toEqual({
      total: 1,
      answered: 0,
      requiredTotal: 1,
      pending: [{ label: 'Título do projeto', required: true }],
    });
  });
});
