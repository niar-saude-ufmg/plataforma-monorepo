import { API_MESSAGES } from "@niar/contracts";
import { Prisma, prisma } from "@niar/database";
import type { CreateQuestionnaireInput, QuestionnaireDefinition, UpdateQuestionnaireInput } from "@niar/contracts";
import { AppError } from "../errors/app-error.js";
import { questionnaireDefinitionSchema } from "../schemas/questionnaire-schema.js";

export type QuestionnaireListFilter = {
  useInProject?: boolean;
  key?: string;
  isActive?: boolean;
  page: number;
  pageSize: number;
};

export type QuestionnaireRecord = {
  id: number;
  questionnaireKey: string;
  version: number;
  title: string;
  definitionJson: unknown;
  isActive: boolean;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

// Serializa leituras/escritas concorrentes. Um conflito reexecuta toda a
// operação, recalculando a versão ou relendo o estado de publicação.
const transaction = async <T>(operation: (client: Prisma.TransactionClient) => Promise<T>): Promise<T> => {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await prisma.$transaction(operation, { isolationLevel: "Serializable" });
    } catch (error) {
      const conflict = error instanceof Prisma.PrismaClientKnownRequestError
        && (error.code === "P2034" || error.code === "P2002"
          || (error.code === "P2010" && error.meta?.code === "23505"));
      if (!conflict) throw error;
      if (attempt >= 2) throw new AppError(API_MESSAGES.questionnaireSaveConflict, 409);
    }
  }
};

const findOrFail = async (client: Prisma.TransactionClient, id: number) => {
  const item = await client.questionnaire.findUnique({ where: { id } });
  if (!item) throw new AppError(API_MESSAGES.questionnaireNotFound, 404);
  return item;
};

export const questionnairesRepository = {
  findAll: async (filter: QuestionnaireListFilter) => {
    const where = {
      questionnaireKey: filter.key, isActive: filter.isActive,
      ...(filter.useInProject === undefined ? {} : filter.useInProject
        ? { definitionJson: { path: ["use_in_project"], equals: true } }
        : { OR: [
          { definitionJson: { path: ["use_in_project"], equals: false } },
          { definitionJson: { path: ["use_in_project"], equals: Prisma.DbNull } }
        ] })
    };
    const [items, total] = await prisma.$transaction([
      prisma.questionnaire.findMany({
        where,
        orderBy: [{ questionnaireKey: "asc" }, { version: "desc" }],
        skip: (filter.page - 1) * filter.pageSize,
        take: filter.pageSize
      }),
      prisma.questionnaire.count({ where })
    ]);
    return { items, total };
  },

  findById: (id: number) => prisma.questionnaire.findUnique({ where: { id } }),

  create: (input: CreateQuestionnaireInput) => transaction(async (client) => {
    const previous = await client.questionnaire.findFirst({
      where: { questionnaireKey: input.key },
      orderBy: { version: "desc" }
    });
    if (previous && previous.title !== input.title) {
      throw new AppError(API_MESSAGES.questionnaireFamilyTitleMismatch, 400);
    }
    const version = (previous?.version ?? 0) + 1;
    if (version > 2147483647) throw new AppError(API_MESSAGES.versionLimitReached, 409);
    const definition: QuestionnaireDefinition = { ...input, version };
    // Prisma create envia este JSONB com um byte nulo neste ambiente; o INSERT parametrizado evita a falha.
    const [created] = await client.$queryRaw<QuestionnaireRecord[]>`
      INSERT INTO admin.questionnaires (questionnaire_key, version, title, definition_json)
      VALUES (${input.key}, ${version}, ${input.title}, ${JSON.stringify(definition)}::jsonb)
      RETURNING id, questionnaire_key AS "questionnaireKey", version, title,
        definition_json AS "definitionJson", is_active AS "isActive",
        published_at AS "publishedAt", created_at AS "createdAt", updated_at AS "updatedAt"
    `;
    return created;
  }),

  update: (id: number, input: UpdateQuestionnaireInput) => transaction(async (client) => {
    const current = await findOrFail(client, id);
    if (current.publishedAt || current.isActive) {
      throw new AppError(API_MESSAGES.publishedQuestionnaireNotEditable, 409);
    }
    const previousDefinition = questionnaireDefinitionSchema.parse(current.definitionJson);
    const previousInformation = previousDefinition.information;
    const useInProject = input.use_in_project ?? previousDefinition.use_in_project;
    const information = input.information === undefined ? previousInformation : input.information;
    const definition: QuestionnaireDefinition = {
      key: current.questionnaireKey,
      version: current.version,
      title: current.title,
      sections: input.sections,
      ...(useInProject === undefined ? {} : { use_in_project: useInProject }),
      ...(information ? { information } : {})
    };
    return client.questionnaire.update({
      where: { id },
      data: { definitionJson: definition, updatedAt: new Date() }
    });
  }),

  publish: (id: number) => transaction(async (client) => {
    const current = await findOrFail(client, id);
    if (current.isActive) return current;
    if (current.publishedAt) {
      throw new AppError(API_MESSAGES.publishedQuestionnaireNotRepublishable, 409);
    }
    // Valida também o JSON persistido, não apenas o body recebido na criação.
    const definition = questionnaireDefinitionSchema.parse(current.definitionJson);
    if (definition.key !== current.questionnaireKey || definition.version !== current.version || definition.title !== current.title) {
      throw new AppError(API_MESSAGES.questionnaireIdentityMismatch, 409);
    }
    if (definition.use_in_project) {
      const other = await client.questionnaire.findFirst({
        where: {
          isActive: true,
          questionnaireKey: { not: current.questionnaireKey },
          definitionJson: { path: ["use_in_project"], equals: true }
        }
      });
      if (other) throw new AppError(API_MESSAGES.projectArtifactAlreadyActive, 409);
    }
    await client.questionnaire.updateMany({
      where: { questionnaireKey: current.questionnaireKey, isActive: true, id: { not: id } },
      data: { isActive: false, updatedAt: new Date() }
    });
    return client.questionnaire.update({
      where: { id },
      data: { isActive: true, publishedAt: new Date(), updatedAt: new Date() }
    });
  })
};
