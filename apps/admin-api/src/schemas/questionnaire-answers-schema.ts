import { API_MESSAGES } from "@niar/contracts";
import { z } from "zod";
import { getQuestionnaireReferenceOccurrences } from "@niar/contracts";
import type { QuestionnaireDefinition, QuestionnaireDraftAnswersInput, QuestionnaireItem, QuestionnaireGroupField, QuestionnaireTable } from "@niar/contracts";

const textAnswerSchema = z.string().max(20000);
const tableAnswerSchema = (table: QuestionnaireTable) => z.array(z.object({
  id: z.string().trim().min(1).max(100),
  values: z.object(Object.fromEntries(table.columns.map((column) => [column.id, textAnswerSchema.optional()]))).strict(),
  ...(table.reference ? { selected: z.boolean().optional() } : {}),
}).strict()).max(1000).superRefine((rows, context) => {
  const ids = new Set<string>();
  const displayIds = new Set<string>();
  rows.forEach((row, index) => {
    if (ids.has(row.id)) context.addIssue({ code: z.ZodIssueCode.custom, path: [index, "id"], message: API_MESSAGES.duplicateRowIds });
    ids.add(row.id);
    if (!table.reference) return;
    const identity = row.values[table.reference.id_column]?.trim();
    const value = row.values[table.reference.value_column]?.trim();
    if (identity && displayIds.has(identity)) context.addIssue({ code: z.ZodIssueCode.custom, path: [index, "values", table.reference.id_column], message: API_MESSAGES.duplicateTableIdentifiers });
    if (identity) displayIds.add(identity);
    if (row.selected && (!identity || !value)) context.addIssue({ code: z.ZodIssueCode.custom, path: [index, "values"], message: API_MESSAGES.selectedRowDataRequired });
  });
});
const itemAnswerSchema = (item: QuestionnaireItem | QuestionnaireGroupField): z.ZodTypeAny => {
  if (item.type === "group") return z.object(Object.fromEntries(item.fields.map((field) => [field.id, itemAnswerSchema(field).optional()]))).strict();
  if (item.type === "table") return tableAnswerSchema(item);
  if (item.type === "radio" || item.type === "checkbox" || item.type === "select") {
    const optionIds = new Set(item.options.map((option) => option.id));
    const option = z.string().refine((id) => optionIds.has(id), "Alternativa não pertence à questão");
    return item.type === "checkbox" ? z.array(option).refine((ids) => new Set(ids).size === ids.length, "Alternativas não podem se repetir") : z.union([z.literal(""), option]);
  }
  return textAnswerSchema;
};

/** Valida rascunhos parciais usando a definição; seleção e identidade vêm da tabela de origem. */
export const createQuestionnaireDraftAnswersSchema = (
  definition: QuestionnaireDefinition,
): z.ZodType<QuestionnaireDraftAnswersInput> => {
  const sections = Object.fromEntries(definition.sections.map((section) => {
    const answers = z.object(Object.fromEntries(section.questions.map((item) => [item.id, itemAnswerSchema(item).optional()]))).strict();
    if (!section.reference) return [section.id, answers.optional()];
    return [section.id, z.array(z.object({
      id: z.string().trim().min(1).max(100),
      description: z.string().max(20000),
      answers,
    }).strict()).max(1000).optional()];
  }));
  const schema: z.ZodType<QuestionnaireDraftAnswersInput> = z.object({
    questionnaire_id: z.number().int().positive(),
    sections: z.object(sections).strict(),
  }).strict();
  return schema.superRefine((input, context) => {
    for (const section of definition.sections) {
      const occurrences = input.sections[section.id];
      if (!section.reference || !Array.isArray(occurrences)) continue;
      const selected = new Map(getQuestionnaireReferenceOccurrences(definition, input.sections, section.id).map((item) => [item.id, item.description]));
      const seen = new Set<string>();
      occurrences.forEach((occurrence, index) => {
        if (seen.has(occurrence.id) || !selected.has(occurrence.id)) context.addIssue({ code: z.ZodIssueCode.custom, path: ["sections", section.id, index, "id"], message: API_MESSAGES.referenceOccurrenceInvalid });
        seen.add(occurrence.id);
        if (selected.has(occurrence.id) && selected.get(occurrence.id) !== occurrence.description) context.addIssue({ code: z.ZodIssueCode.custom, path: ["sections", section.id, index, "description"], message: API_MESSAGES.referenceDescriptionMismatch });
      });
    }
  });
};
