import { API_MESSAGES } from "@niar/contracts";
import { z } from "zod";
import { QUESTIONNAIRE_TEXT_TYPES, QUESTIONNAIRE_CHOICE_TYPES, QUESTIONNAIRE_INFORMATION_SEVERITIES } from "@niar/contracts";
import type { CreateQuestionnaireInput, QuestionnaireDefinition, QuestionnaireQuestion, QuestionnaireSection, QuestionnaireTable, UpdateQuestionnaireInput } from "@niar/contracts";

export type { QuestionnaireDefinition, QuestionnaireResponse, QuestionnairesListResponse } from "@niar/contracts";

const identifierSchema = z.string().trim().min(1).max(100)
  .regex(/^[a-z][a-z0-9]*(?:[_-][a-z0-9]+)*$/, "Use letras minúsculas, números, underline ou hífen, sem acentos");

const optionSchema = z.object({
  id: identifierSchema,
  value: z.string().trim().min(1).max(255)
}).strict();

const informationSchema = z.object({
  title: z.string().trim().min(1).max(255).optional(),
  content: z.string().trim().min(1).max(20000),
  severity: z.enum(QUESTIONNAIRE_INFORMATION_SEVERITIES)
}).strict();

const questionBase = {
  id: identifierSchema,
  index: z.string().trim().min(1).max(100).optional(),
  title: z.string().trim().min(1).max(1000).optional(),
  label: z.string().trim().min(1).max(1000),
  required: z.boolean(),
  description: z.string().trim().max(2000).optional(),
  information: informationSchema.optional()
};

const questionSchema: z.ZodType<QuestionnaireQuestion> = z.union([
  z.object({ ...questionBase, type: z.enum(QUESTIONNAIRE_TEXT_TYPES) }).strict(),
  z.object({
    ...questionBase,
    type: z.enum(QUESTIONNAIRE_CHOICE_TYPES),
    options: z.array(optionSchema).min(2)
  }).strict()
]).superRefine((question, context) => {
  if (question.type !== "radio" && question.type !== "checkbox" && question.type !== "select") return;
  const ids = question.options.map((option) => option.id);
  if (new Set(ids).size !== ids.length) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["options"], message: API_MESSAGES.duplicateOptionIds });
  }
});

const tableColumnSchema = z.object({
  id: identifierSchema,
  label: z.string().trim().min(1).max(255),
  type: z.enum(QUESTIONNAIRE_TEXT_TYPES)
}).strict();
const tableShape = {
  id: identifierSchema,
  type: z.literal("table"),
  label: z.string().trim().min(1).max(2000),
  required: z.boolean().optional(),
  information: informationSchema.optional(),
  columns: z.array(tableColumnSchema).min(1).max(100),
  reference: z.object({ id_column: identifierSchema, value_column: identifierSchema }).strict().optional()
};
const validateTable = (table: QuestionnaireTable, context: z.RefinementCtx) => {
  const columns = table.columns.map((column) => column.id);
  if (new Set(columns).size !== columns.length) context.addIssue({ code: z.ZodIssueCode.custom, path: ["columns"], message: API_MESSAGES.duplicateColumnIds });
  if (table.reference) {
    for (const key of ["id_column", "value_column"] as const) {
      if (!columns.includes(table.reference[key])) context.addIssue({ code: z.ZodIssueCode.custom, path: ["reference", key], message: API_MESSAGES.tableColumnInvalid });
    }
    if (table.reference.id_column === table.reference.value_column) context.addIssue({ code: z.ZodIssueCode.custom, path: ["reference"], message: API_MESSAGES.referenceColumnsMustDiffer });
  }
};
const tableSchema = z.object({ ...tableShape, index: questionBase.index, title: questionBase.title }).strict().superRefine(validateTable);
const { index: _index, title: _title, ...childBase } = questionBase;
const childQuestionSchema = z.union([
  z.object({ ...childBase, required: z.boolean().optional(), type: z.enum(QUESTIONNAIRE_TEXT_TYPES) }).strict(),
  z.object({ ...childBase, required: z.boolean().optional(), type: z.enum(QUESTIONNAIRE_CHOICE_TYPES), options: z.array(optionSchema).min(2) }).strict()
]).superRefine((question, context) => {
  if (question.type !== "radio" && question.type !== "checkbox" && question.type !== "select") return;
  if (new Set(question.options.map((option) => option.id)).size !== question.options.length) context.addIssue({ code: z.ZodIssueCode.custom, path: ["options"], message: API_MESSAGES.duplicateOptionIds });
});
const { reference: _reference, ...childTableShape } = tableShape;
const groupSchema = z.object({
  id: identifierSchema,
  type: z.literal("group"),
  index: questionBase.index,
  title: questionBase.title,
  information: informationSchema.optional(),
  fields: z.array(z.union([childQuestionSchema, z.object(childTableShape).strict().superRefine(validateTable)])).min(1)
}).strict();
const sectionSchema: z.ZodType<QuestionnaireSection> = z.object({
  id: identifierSchema,
  index: questionBase.index,
  title: z.string().trim().min(1).max(255),
  description: z.string().trim().max(2000).optional(),
  reference: z.object({ table_id: identifierSchema }).strict().optional(),
  questions: z.array(z.union([questionSchema, groupSchema, tableSchema])).min(1)
}).strict();
const sectionsSchema = z.array(sectionSchema).min(1).superRefine((sections, context) => {
  const sectionIds = sections.map((section) => section.id);
  if (new Set(sectionIds).size !== sectionIds.length) context.addIssue({ code: z.ZodIssueCode.custom, message: API_MESSAGES.duplicateSectionIds });
  const ids = new Set<string>();
  const tables = new Map<string, { table: QuestionnaireTable; sectionIndex: number }>();
  const checkId = (id: string, path: (string | number)[]) => {
    if (ids.has(id)) context.addIssue({ code: z.ZodIssueCode.custom, path, message: API_MESSAGES.duplicateElementIds });
    ids.add(id);
  };
  for (const [sectionIndex, section] of sections.entries()) {
    for (const [index, item] of section.questions.entries()) {
      const path = [sectionIndex, "questions", index];
      checkId(item.id, [...path, "id"]);
      if (item.type === "table") tables.set(item.id, { table: item, sectionIndex });
      if (item.type === "group") item.fields.forEach((field, fieldIndex) => {
        checkId(field.id, [...path, "fields", fieldIndex, "id"]);
        if (field.type === "table") tables.set(field.id, { table: field, sectionIndex });
      });
    }
  }
  for (const [sectionIndex, section] of sections.entries()) {
    if (!section.reference) continue;
    const source = tables.get(section.reference.table_id);
    if (!source?.table.reference || source.sectionIndex >= sectionIndex || sections[source.sectionIndex].reference) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: [sectionIndex, "reference", "table_id"], message: API_MESSAGES.referenceTableInvalid });
    }
  }
});

const definitionFields = {
  use_in_project: z.boolean().optional(),
  key: identifierSchema,
  title: z.string().trim().min(1).max(255),
  information: informationSchema.optional(),
  sections: sectionsSchema
};

// PostgreSQL JSONB não aceita U+0000 em strings. Removemos esse caractere de
// valores recebidos antes da validação e persistência para evitar erro interno.
const removeNullBytes = (value: unknown): unknown => {
  if (typeof value === "string") return value.replace(/\u0000/g, "");
  if (Array.isArray(value)) return value.map(removeNullBytes);
  if (typeof value === "object" && value !== null) {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, removeNullBytes(item)]));
  }
  return value;
};

// O cliente não escolhe a versão. Ela é atribuída ao criar o registro.
export const createQuestionnaireSchema: z.ZodType<CreateQuestionnaireInput, z.ZodTypeDef, unknown> = z.preprocess(
  removeNullBytes,
  z.object(definitionFields).strict()
);
export const updateQuestionnaireSchema: z.ZodType<UpdateQuestionnaireInput, z.ZodTypeDef, unknown> = z.preprocess(
  removeNullBytes,
  z.object({ use_in_project: z.boolean().optional(), sections: sectionsSchema, information: informationSchema.nullable().optional() }).strict()
);
export const questionnaireDefinitionSchema: z.ZodType<QuestionnaireDefinition> = z.object({
  ...definitionFields,
  version: z.number().int().positive().max(2147483647)
}).strict();

export const questionnaireIdParamSchema = z.object({ id: z.coerce.number().int().positive() });

export const listQuestionnairesQuerySchema = z.object({
  use_in_project: z.enum(["true", "false"]).transform((value) => value === "true").optional(),
  key: identifierSchema.optional(),
  is_active: z.enum(["true", "false"]).transform((value) => value === "true").optional(),
  page: z.coerce.number().int().positive().default(1),
  page_size: z.coerce.number().int().positive().max(100).default(20)
});

export type ListQuestionnairesQuery = z.infer<typeof listQuestionnairesQuerySchema>;
