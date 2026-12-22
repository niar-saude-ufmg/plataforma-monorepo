import type {
  CreateQuestionnaireInput,
  QuestionnaireGroupField,
  QuestionnaireInformation,
  QuestionnaireItem,
  QuestionnaireQuestion,
  QuestionnaireSection,
  QuestionnaireTable,
} from '@niar/contracts';

export type QuestionnaireValidationIssue = { path: string; message: string };

const IDENTIFIER = /^[a-z][a-z0-9]*(?:[_-][a-z0-9]+)*$/;
const CHOICE_TYPES = new Set(['radio', 'checkbox', 'select']);

const issue = (path: string, message: string): QuestionnaireValidationIssue => ({ path, message });

function validateQuestionHeading(value: { index?: string; title?: string }, path: string) {
  const issues: QuestionnaireValidationIssue[] = [];
  if ((value.index?.length ?? 0) > 100) issues.push(issue(`${path}.index`, 'Use até 100 caracteres.'));
  if ((value.title?.length ?? 0) > 1_000) issues.push(issue(`${path}.title`, 'Use até 1.000 caracteres.'));
  return issues;
}

function validateIdentifier(value: string, path: string, label: string) {
  if (!value.trim()) return [issue(path, `Informe ${label}.`)];
  if (value.trim().length > 100) return [issue(path, `${label} deve ter até 100 caracteres.`)];
  return IDENTIFIER.test(value.trim())
    ? []
    : [issue(path, 'Use letras minúsculas, números, underline ou hífen, sem acentos.')];
}

function validateInformation(value: QuestionnaireInformation | undefined, path: string) {
  if (!value) return [];
  const issues: QuestionnaireValidationIssue[] = [];
  if (!value.content.trim()) issues.push(issue(`${path}.content`, 'Informe o texto da informação.'));
  if (value.content.length > 20_000) issues.push(issue(`${path}.content`, 'Use até 20.000 caracteres.'));
  if (value.title !== undefined && !value.title.trim()) issues.push(issue(`${path}.title`, 'Remova o título vazio ou informe um título.'));
  if ((value.title?.length ?? 0) > 255) issues.push(issue(`${path}.title`, 'Use até 255 caracteres.'));
  return issues;
}

function validateOptions(question: QuestionnaireQuestion | Exclude<QuestionnaireGroupField, { type: 'table' }>, path: string) {
  if (!CHOICE_TYPES.has(question.type)) return [];
  const options = 'options' in question ? question.options : undefined;
  if (!options || options.length < 2) return [issue(`${path}.options`, 'Cadastre pelo menos duas alternativas.')];
  const issues: QuestionnaireValidationIssue[] = [];
  const ids = new Set<string>();
  options.forEach((option, index) => {
    issues.push(...validateIdentifier(option.id, `${path}.options.${index}.id`, 'o ID da alternativa'));
    if (!option.value.trim()) issues.push(issue(`${path}.options.${index}.value`, 'Informe a alternativa.'));
    if (option.value.length > 255) issues.push(issue(`${path}.options.${index}.value`, 'Use até 255 caracteres.'));
    if (ids.has(option.id.trim())) issues.push(issue(`${path}.options.${index}.id`, 'Os IDs das alternativas devem ser únicos.'));
    ids.add(option.id.trim());
  });
  return issues;
}

function validateTable(table: QuestionnaireTable | Extract<QuestionnaireGroupField, { type: 'table' }>, path: string) {
  const issues = validateIdentifier(table.id, `${path}.id`, 'o ID da tabela');
  if ('index' in table) issues.push(...validateQuestionHeading(table, path));
  if (!table.label.trim()) issues.push(issue(`${path}.label`, 'Informe o enunciado da tabela.'));
  if (table.label.length > 2_000) issues.push(issue(`${path}.label`, 'Use até 2.000 caracteres.'));
  if (!table.columns.length) issues.push(issue(`${path}.columns`, 'Cadastre pelo menos uma coluna.'));
  if (table.columns.length > 100) issues.push(issue(`${path}.columns`, 'Cadastre no máximo 100 colunas.'));
  const ids = new Set<string>();
  table.columns.forEach((column, index) => {
    issues.push(...validateIdentifier(column.id, `${path}.columns.${index}.id`, 'o ID da coluna'));
    if (!column.label.trim()) issues.push(issue(`${path}.columns.${index}.label`, 'Informe o nome da coluna.'));
    if (column.label.length > 255) issues.push(issue(`${path}.columns.${index}.label`, 'Use até 255 caracteres.'));
    if (ids.has(column.id.trim())) issues.push(issue(`${path}.columns.${index}.id`, 'Os IDs das colunas devem ser únicos.'));
    ids.add(column.id.trim());
  });
  if ('reference' in table && table.reference) {
    const { id_column, value_column } = table.reference;
    if (!ids.has(id_column.trim())) issues.push(issue(`${path}.reference.id_column`, 'Selecione uma coluna existente.'));
    if (!ids.has(value_column.trim())) issues.push(issue(`${path}.reference.value_column`, 'Selecione uma coluna existente.'));
    if (id_column && id_column === value_column) issues.push(issue(`${path}.reference`, 'Use colunas diferentes para identificação e descrição.'));
  }
  issues.push(...validateInformation(table.information, `${path}.information`));
  return issues;
}

function validateQuestion(question: QuestionnaireQuestion | Exclude<QuestionnaireGroupField, { type: 'table' }>, path: string) {
  const issues = validateIdentifier(question.id, `${path}.id`, 'o ID da questão');
  if ('index' in question) issues.push(...validateQuestionHeading(question, path));
  if (!question.label.trim()) issues.push(issue(`${path}.label`, 'Informe o enunciado.'));
  if (question.label.length > 1_000) issues.push(issue(`${path}.label`, 'Use até 1.000 caracteres.'));
  if ('description' in question && (question.description?.length ?? 0) > 2_000) {
    issues.push(issue(`${path}.description`, 'Use até 2.000 caracteres.'));
  }
  issues.push(...validateInformation(question.information, `${path}.information`));
  issues.push(...validateOptions(question, path));
  return issues;
}

function validateItem(item: QuestionnaireItem, path: string) {
  if (item.type === 'table') return validateTable(item, path);
  if (item.type !== 'group') return validateQuestion(item, path);
  const issues = validateIdentifier(item.id, `${path}.id`, 'o ID do grupo');
  issues.push(...validateQuestionHeading(item, path));
  issues.push(...validateInformation(item.information, `${path}.information`));
  if (!item.fields.length) issues.push(issue(`${path}.fields`, 'Adicione pelo menos um item ao grupo.'));
  item.fields.forEach((field, index) => {
    issues.push(...(field.type === 'table'
      ? validateTable(field, `${path}.fields.${index}`)
      : validateQuestion(field, `${path}.fields.${index}`)));
  });
  return issues;
}

export function validateQuestionnaireSectionBasics(
  section: QuestionnaireSection,
  referenceOptions: readonly { value: string }[],
) {
  const issues = validateIdentifier(section.id, 'section.id', 'o ID da seção');
  if ((section.index?.length ?? 0) > 100) issues.push(issue('section.index', 'Use até 100 caracteres.'));
  if (!section.title.trim()) issues.push(issue('section.title', 'Informe o título da seção.'));
  if (section.title.length > 255) issues.push(issue('section.title', 'Use até 255 caracteres.'));
  if ((section.description?.length ?? 0) > 2_000) issues.push(issue('section.description', 'Use até 2.000 caracteres.'));
  if (section.reference && !referenceOptions.some(({ value }) => value === section.reference?.table_id)) {
    issues.push(issue('section.reference', 'Selecione uma tabela de referência válida de uma seção anterior.'));
  }
  return issues;
}

export function validateQuestionnaireSectionItems(section: QuestionnaireSection) {
  if (!section.questions.length) return [issue('section.questions', 'Adicione pelo menos uma questão.')];
  return section.questions.flatMap((item, index) => validateItem(item, `section.questions.${index}`));
}

export function validateQuestionnaireSection(
  section: QuestionnaireSection,
  referenceOptions: readonly { value: string }[],
) {
  return [
    ...validateQuestionnaireSectionBasics(section, referenceOptions),
    ...validateQuestionnaireSectionItems(section),
  ];
}

export function validateQuestionnaire(value: CreateQuestionnaireInput) {
  const issues = [
    ...validateIdentifier(value.key, 'key', 'a chave do artefato'),
    ...validateInformation(value.information, 'information'),
  ];
  if (!value.title.trim()) issues.push(issue('title', 'Informe o nome do artefato.'));
  if (value.title.length > 255) issues.push(issue('title', 'Use até 255 caracteres.'));
  if (!value.sections.length) issues.push(issue('sections', 'Cadastre pelo menos uma seção.'));

  const sectionIds = new Set<string>();
  const elementIds = new Set<string>();
  const tables = new Map<string, { sectionIndex: number; usable: boolean }>();
  value.sections.forEach((section, sectionIndex) => {
    const prefix = `sections.${sectionIndex}`;
    issues.push(...validateIdentifier(section.id, `${prefix}.id`, 'o ID da seção'));
    if (sectionIds.has(section.id.trim())) issues.push(issue(`${prefix}.id`, 'Os IDs das seções devem ser únicos.'));
    sectionIds.add(section.id.trim());
    if ((section.index?.length ?? 0) > 100) issues.push(issue(`${prefix}.index`, 'Use até 100 caracteres.'));
    if (!section.title.trim()) issues.push(issue(`${prefix}.title`, 'Informe o título da seção.'));
    if (section.title.length > 255) issues.push(issue(`${prefix}.title`, 'Use até 255 caracteres.'));
    if ((section.description?.length ?? 0) > 2_000) issues.push(issue(`${prefix}.description`, 'Use até 2.000 caracteres.'));
    if (!section.questions.length) issues.push(issue(`${prefix}.questions`, 'Adicione pelo menos uma questão.'));
    section.questions.forEach((item, itemIndex) => {
      const itemPath = `${prefix}.questions.${itemIndex}`;
      issues.push(...validateItem(item, itemPath));
      const register = (id: string, path: string) => {
        if (elementIds.has(id.trim())) issues.push(issue(path, 'Os IDs de questões, grupos e tabelas devem ser únicos no artefato.'));
        elementIds.add(id.trim());
      };
      register(item.id, `${itemPath}.id`);
      if (item.type === 'table') tables.set(item.id.trim(), { sectionIndex, usable: Boolean(item.reference) && !section.reference });
      if (item.type === 'group') item.fields.forEach((field, fieldIndex) => {
        register(field.id, `${itemPath}.fields.${fieldIndex}.id`);
      });
    });
  });
  value.sections.forEach((section, sectionIndex) => {
    if (!section.reference) return;
    const source = tables.get(section.reference.table_id.trim());
    if (!source || !source.usable || source.sectionIndex >= sectionIndex) {
      issues.push(issue(`sections.${sectionIndex}.reference`, 'A referência deve apontar para uma tabela disponibilizada em uma seção anterior não referenciada.'));
    }
  });
  return issues;
}

const optional = (value: string | undefined) => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
};

function normalizeInformation(value: QuestionnaireInformation | undefined): QuestionnaireInformation | undefined {
  if (!value) return undefined;
  return { severity: value.severity, content: value.content.trim(), ...(optional(value.title) ? { title: optional(value.title) } : {}) };
}

function normalizeQuestion<T extends QuestionnaireQuestion | Exclude<QuestionnaireGroupField, { type: 'table' }>>(question: T): T {
  const normalized = {
    ...question,
    id: question.id.trim(),
    label: question.label.trim(),
    ...('index' in question && optional(question.index) ? { index: optional(question.index) } : {}),
    ...('title' in question && optional(question.title) ? { title: optional(question.title) } : {}),
    ...('description' in question && optional(question.description) ? { description: optional(question.description) } : {}),
    ...(normalizeInformation(question.information) ? { information: normalizeInformation(question.information) } : {}),
    ...(CHOICE_TYPES.has(question.type) && 'options' in question
      ? { options: question.options?.map((option) => ({ id: option.id.trim(), value: option.value.trim() })) }
      : {}),
  };
  if ('index' in normalized && !optional(normalized.index)) delete normalized.index;
  if ('title' in normalized && !optional(normalized.title)) delete normalized.title;
  if ('description' in normalized && !optional(normalized.description)) delete normalized.description;
  if (!normalizeInformation(normalized.information)) delete normalized.information;
  return normalized as T;
}

function normalizeTable<T extends QuestionnaireTable | Extract<QuestionnaireGroupField, { type: 'table' }>>(table: T): T {
  const normalized = {
    ...table,
    id: table.id.trim(),
    label: table.label.trim(),
    columns: table.columns.map((column) => ({ ...column, id: column.id.trim(), label: column.label.trim() })),
    ...(normalizeInformation(table.information) ? { information: normalizeInformation(table.information) } : {}),
  };
  if ('index' in normalized && !optional(normalized.index)) delete normalized.index;
  if ('title' in normalized && !optional(normalized.title)) delete normalized.title;
  if (!normalizeInformation(normalized.information)) delete normalized.information;
  if ('reference' in normalized && normalized.reference) {
    normalized.reference = {
      id_column: normalized.reference.id_column.trim(),
      value_column: normalized.reference.value_column.trim(),
    };
  }
  return normalized as T;
}

function normalizeItem(item: QuestionnaireItem): QuestionnaireItem {
  if (item.type === 'table') return normalizeTable(item);
  if (item.type !== 'group') return normalizeQuestion(item);
  const normalized: typeof item = {
    ...item,
    id: item.id.trim(),
    fields: item.fields.map((field) => field.type === 'table' ? normalizeTable(field) : normalizeQuestion(field)),
    ...(normalizeInformation(item.information) ? { information: normalizeInformation(item.information) } : {}),
  };
  if (!optional(normalized.index)) delete normalized.index;
  if (!optional(normalized.title)) delete normalized.title;
  if (!normalizeInformation(normalized.information)) delete normalized.information;
  return normalized;
}

export function normalizeQuestionnaire(value: CreateQuestionnaireInput): CreateQuestionnaireInput {
  return {
    key: value.key.trim(),
    title: value.title.trim(),
    use_in_project: Boolean(value.use_in_project),
    ...(normalizeInformation(value.information) ? { information: normalizeInformation(value.information) } : {}),
    sections: value.sections.map((section) => ({
      id: section.id.trim(),
      title: section.title.trim(),
      ...(optional(section.index) ? { index: optional(section.index) } : {}),
      ...(optional(section.description) ? { description: optional(section.description) } : {}),
      ...(section.reference ? { reference: { table_id: section.reference.table_id.trim() } } : {}),
      questions: section.questions.map(normalizeItem),
    })),
  };
}

export const firstQuestionnaireError = (issues: readonly QuestionnaireValidationIssue[], prefix: string) =>
  issues.find(({ path }) => path === prefix || path.startsWith(`${prefix}.`))?.message;

