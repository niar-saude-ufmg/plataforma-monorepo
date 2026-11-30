import { describe, expect, it } from "@jest/globals";
import { createQuestionnaireSchema } from "../src/schemas/questionnaire-schema.js";
import { createQuestionnaireDraftAnswersSchema } from "../src/schemas/questionnaire-answers-schema.js";
import { repeatableQuestionnaireInput } from "./fixtures/questionnaires.js";
import { getQuestionnaireReferenceOccurrences } from "@niar/contracts";
import type { QuestionnaireDraftAnswersInput } from "@niar/contracts";
const table = { id: "tabela", index: "B4", title: "Modelo", type: "table", label: "Informe os modelos.", columns: [
  { id: "codigo", label: "Código", type: "text" }, { id: "nome", label: "Nome", type: "textarea" }
] };
const withItem = (item: unknown) => ({ key: "teste", title: "Teste", sections: [{ id: "dados", title: "Dados", questions: [item] }] });
describe("tabelas e grupos do questionário", () => {
  it("aceita tabela individual com índice, título e enunciado distintos", () => expect(createQuestionnaireSchema.parse(withItem(table)).sections[0].questions[0]).toEqual(table));
  it("aceita grupo misturando tabela, escolha e texto longo", () => {
    const { index, title, ...child } = table;
    const group = { id: "grupo", type: "group", index: "B3", title: "Dados", fields: [child,
      { id: "escolha", type: "checkbox", label: "Tipos de dados", options: [{ id: "a", value: "A" }, { id: "b", value: "B" }] },
      { id: "obs", type: "textarea", label: "Observações" }
    ] };
    const parsed = createQuestionnaireSchema.parse(withItem(group));
    const schema = createQuestionnaireDraftAnswersSchema({ ...parsed, version: 1 });
    expect(schema.safeParse({ questionnaire_id: 1, sections: { dados: { grupo: { tabela: [{ id: "linha", values: { codigo: "M1", nome: "Modelo" } }], escolha: ["a"], obs: "Detalhes" } } } }).success).toBe(true);
    expect(schema.safeParse({ questionnaire_id: 1, sections: { dados: { grupo: { escolha: ["inexistente"] } } } }).success).toBe(false);
  });
  it.each([
    { ...table, columns: [] },
    { ...table, columns: [table.columns[0], table.columns[0]] },
    { ...table, columns: [{ id: "x", label: "X", type: "radio" }] },
    { ...table, reference: { id_column: "inexistente", value_column: "nome" } },
    { ...table, reference: { id_column: "codigo", value_column: "codigo" } },
    { ...table, reference: { id_column: "codigo", value_column: "nome", selection_label: "Aplicar" } },
  ])("rejeita colunas e referências inválidas: %j", (item) => expect(createQuestionnaireSchema.safeParse(withItem(item)).success).toBe(false));
  it("não permite índice, título ou referência em tabelas dentro de grupo", () => {
    const { index, title, ...child } = table;
    for (const item of [table, { ...child, reference: { id_column: "codigo", value_column: "nome" } }]) {
      expect(createQuestionnaireSchema.safeParse(withItem({ id: "grupo", type: "group", fields: [item] })).success).toBe(false);
    }
  });
  it.each(["inexistente", "objetivo_tarefa"])("rejeita referência que não aponta para uma tabela disponível: %s", (table_id) => {
    const sections = repeatableQuestionnaireInput.sections.map((section, index) => index === 1 ? { ...section, reference: { table_id } } : section);
    expect(createQuestionnaireSchema.safeParse({ ...repeatableQuestionnaireInput, sections }).success).toBe(false);
  });
  it("rejeita origem posterior, autorreferência e origem não disponibilizada", () => {
    expect(createQuestionnaireSchema.safeParse({ ...repeatableQuestionnaireInput, sections: [...repeatableQuestionnaireInput.sections].reverse() }).success).toBe(false);
    const source = { ...table, reference: { id_column: "codigo", value_column: "nome" } };
    expect(createQuestionnaireSchema.safeParse({ key: "teste", title: "Teste", sections: [{ id: "dados", title: "Dados", reference: { table_id: "tabela" }, questions: [source] }] }).success).toBe(false);
    expect(createQuestionnaireSchema.safeParse({ key: "teste", title: "Teste", sections: [{ id: "origem", title: "Origem", questions: [table] }, { id: "destino", title: "Destino", reference: { table_id: "tabela" }, questions: [{ id: "q", type: "text", label: "Q", required: false }] }] }).success).toBe(false);
  });
  it("preserva a resposta quando muda o nome ou a ordem e remove somente linhas desmarcadas do resultado derivado", () => {
    const definition = { ...repeatableQuestionnaireInput, version: 1 };
    const sections: QuestionnaireDraftAnswersInput["sections"] = { projeto: { tarefas_ia: [{ id: "r2", values: { codigo: "T2", nome: "Nome novo" }, selected: true }, { id: "r1", values: { codigo: "T1", nome: "Antigo" }, selected: false }] }, tarefa_ia: [{ id: "r1", description: "Antigo", answers: {} }, { id: "r2", description: "Nome anterior", answers: { objetivo_tarefa: "Preservar" } }] };
    expect(getQuestionnaireReferenceOccurrences(definition, sections, "tarefa_ia")).toEqual([{ id: "r2", description: "Nome novo", answers: { objetivo_tarefa: "Preservar" } }]);
  });
});
