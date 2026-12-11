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
      total: 4,
      answered: 3,
      pending: ['Detalhes das tarefas · Objetivo · Classificação'],
    });
  });

  it('considera todos os campos obrigatórios e ignora campos opcionais', () => {
    const progress = getQuestionnaireProgress(definition, {
      questionnaire_id: 7,
      sections: { project: { access: { contact: 'opcional' } } },
    });

    expect(progress.total).toBe(3);
    expect(progress.pending).toContain('Projeto · Nome do projeto');
    expect(progress.pending).toContain('Projeto · Acesso · Instituição');
    expect(progress.pending).toContain('Projeto · Tarefas');
    expect(progress.pending).not.toContain('Projeto · Acesso · Contato');
    expect(progress.pending).toHaveLength(3);
  });

  it('não cria pendências quando a definição não contém campos obrigatórios', () => {
    const optionalDefinition: QuestionnaireDefinition = {
      ...definition,
      sections: [{ id: 'optional', title: 'Opcional', questions: [
        { id: 'note', type: 'text', label: 'Observação', required: false },
      ] }],
    };
    expect(getQuestionnaireProgress(optionalDefinition, null)).toEqual({ total: 0, answered: 0, pending: [] });
  });
});
