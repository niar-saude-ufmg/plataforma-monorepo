import { describe, expect, it } from "@jest/globals";
import { createQuestionnaireSchema } from "../src/schemas/questionnaire-schema.js";
import { createQuestionnaireDraftAnswersSchema } from "../src/schemas/questionnaire-answers-schema.js";
import { swaggerSpec } from "../src/swagger.js";

type Schema = {
  example?: unknown;
  type?: string;
  nullable?: boolean;
  default?: boolean;
  required?: string[];
  properties?: Record<string, Schema>;
  $ref?: string;
};
const schemas = (swaggerSpec as { components: { schemas: Record<string, Schema> } }).components.schemas;

describe("Swagger dos questionários", () => {
  it("documenta referência opcional por seção", () => {
    expect(schemas.QuestionnaireSection.properties?.reference).toMatchObject({ type: "object", required: ["table_id"] });
    expect(schemas.QuestionnaireSection.properties).not.toHaveProperty("repeatable");
    expect(schemas.QuestionnaireSection.required).not.toContain("reference");
  });
  it("documenta título opcional e informação geral em criação e leitura", () => {
    expect(schemas.QuestionnaireInformation.required).toEqual(["content", "severity"]);
    expect(schemas.QuestionnaireInformation.properties?.title.type).toBe("string");
    for (const name of ["CreateQuestionnaireInput", "QuestionnaireDefinition"]) {
      expect(schemas[name].properties?.information.$ref).toBe("#/components/schemas/QuestionnaireInformation");
      expect(schemas[name].required).not.toContain("information");
    }
  });
  it("permite remover informação geral no PATCH sem exigir alteração na identificação", () => {
    expect(schemas.UpdateQuestionnaireInput.properties?.information).toMatchObject({ type: "object", nullable: true, required: ["content", "severity"] });
    expect(schemas.UpdateQuestionnaireInput.required).toEqual(["sections"]);
  });
});

 it("os exemplos do Swagger passam pelos validadores reais", () => {
   const definition = createQuestionnaireSchema.parse(schemas.CreateQuestionnaireInput.example);
   expect(createQuestionnaireDraftAnswersSchema({ ...definition, version: 1 }).safeParse(schemas.QuestionnaireDraftAnswersInput.example).success).toBe(true);
 });
