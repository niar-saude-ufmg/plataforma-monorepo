import { describe, expect, it } from "@jest/globals";
import { getQuestionnaireReferenceOccurrences } from "@niar/contracts";
import type { QuestionnaireDefinition, QuestionnaireDraftAnswersInput } from "@niar/contracts";
import { repeatableQuestionnaireInput } from "./fixtures/questionnaires.js";
import { createQuestionnaireDraftAnswersSchema } from "../src/schemas/questionnaire-answers-schema.js";
const definition: QuestionnaireDefinition = { ...repeatableQuestionnaireInput, version: 1 };
const schema = createQuestionnaireDraftAnswersSchema(definition);
const input: QuestionnaireDraftAnswersInput = { questionnaire_id: 10, sections: {
  projeto: { tarefas_ia: [
    { id: "row-1", values: { codigo: "T-01", nome: "Geração", situacao: "Avaliação" }, selected: true },
    { id: "row-2", values: { codigo: "T-02", nome: "Predição" }, selected: false },
    { id: "row-3", values: { codigo: "T-03", nome: "Classificação" }, selected: true },
  ] },
  tarefa_ia: [ { id: "row-1", description: "Geração", answers: { objetivo_tarefa: "Gerar dados" } }, { id: "row-3", description: "Classificação", answers: {} } ]
} };
describe("respostas vinculadas à tabela de referência", () => {
  it("aceita tabelas e somente ocorrências das linhas selecionadas", () => expect(schema.parse(input)).toEqual(input));
  it("aceita rascunho vazio ou parcial sem exigir respostas obrigatórias", () => {
    expect(schema.parse({ questionnaire_id: 10, sections: {} }).sections).toEqual({});
    expect(schema.parse({ ...input, sections: { projeto: input.sections.projeto } }).sections).not.toHaveProperty("tarefa_ia");
  });
  it("recalcula os blocos preservando respostas sem usar a posição da linha", () => {
    const result = getQuestionnaireReferenceOccurrences(definition, input.sections, "tarefa_ia");
    expect(result).toEqual(input.sections.tarefa_ia);
  });
  it.each([
    { id: "row-2", description: "Predição", answers: {} },
    { id: "missing", description: "Qualquer", answers: {} },
    { id: "row-1", description: "Descrição inventada", answers: {} },
    { id: "row-1", description: "Geração", answers: { desconhecida: "Valor" } }
  ])("rejeita linha não selecionada, inexistente ou metadados divergentes: %j", (occurrence) => {
    expect(schema.safeParse({ ...input, sections: { ...input.sections, tarefa_ia: [occurrence] } }).success).toBe(false);
  });
  it("rejeita ocorrências duplicadas e ocorrências sem a tabela de origem", () => {
    const occurrence = { id: "row-1", description: "Geração", answers: {} };
    expect(schema.safeParse({ ...input, sections: { ...input.sections, tarefa_ia: [occurrence, occurrence] } }).success).toBe(false);
    expect(schema.safeParse({ ...input, sections: { tarefa_ia: [occurrence] } }).success).toBe(false);
  });
  it.each([
    [{ id: "r", values: { codigo: "a", nome: "A" } }, { id: "r", values: { codigo: "b", nome: "B" } }],
    [{ id: "a", values: { codigo: "a", nome: "A" } }, { id: "b", values: { codigo: "a", nome: "B" } }],
    [{ id: "r", values: { nome: "Sem ID" }, selected: true }],
    [{ id: "r", values: { codigo: "a", outra_coluna: "Não existe" } }],
    [{ id: "r", values: { codigo: ["a"] } }]
  ].map((rows) => ({ rows })))("rejeita linhas inválidas: %j", ({ rows }) => {
    expect(schema.safeParse({ questionnaire_id: 10, sections: { projeto: { tarefas_ia: rows } } }).success).toBe(false);
  });
});
