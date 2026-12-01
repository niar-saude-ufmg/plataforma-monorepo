export const QUESTIONNAIRE_TEXT_TYPES = ["text", "textarea"] as const;
export const QUESTIONNAIRE_CHOICE_TYPES = ["radio", "checkbox", "select"] as const;
export const QUESTIONNAIRE_QUESTION_TYPES = [...QUESTIONNAIRE_TEXT_TYPES, ...QUESTIONNAIRE_CHOICE_TYPES] as const;

export type QuestionnaireQuestionType = (typeof QUESTIONNAIRE_QUESTION_TYPES)[number];

export const QUESTIONNAIRE_QUESTION_TYPE_LABELS: Record<QuestionnaireQuestionType, string> = {
  text: "Texto curto",
  textarea: "Texto longo",
  radio: "Escolha única",
  checkbox: "Múltipla escolha",
  select: "Lista suspensa"
};

export type QuestionnaireOption = { id: string; value: string };

export const QUESTIONNAIRE_INFORMATION_SEVERITIES = ["info", "success", "warning", "error"] as const;
export type QuestionnaireInformationSeverity = (typeof QUESTIONNAIRE_INFORMATION_SEVERITIES)[number];

export const QUESTIONNAIRE_INFORMATION_SEVERITY_LABELS: Record<QuestionnaireInformationSeverity, string> = {
  info: "Informativa",
  success: "Sucesso",
  warning: "Aviso",
  error: "Erro"
};

export type QuestionnaireInformation = {
  title?: string;
  content: string;
  severity: QuestionnaireInformationSeverity;
};

type QuestionnaireQuestionBase = {
  id: string;
  index?: string;
  title?: string;
  /** Enunciado apresentado ao pesquisador. */
  label: string;
  required: boolean;
  description?: string;
  /** Ausente quando Adicionar informação estiver desmarcado. */
  information?: QuestionnaireInformation;
};

export type QuestionnaireQuestion = QuestionnaireQuestionBase & (
  | { type: "text" | "textarea"; options?: never }
  | { type: "radio" | "checkbox" | "select"; options: QuestionnaireOption[] }
);

export type QuestionnaireTableColumn = {
  id: string;
  label: string;
  type: (typeof QUESTIONNAIRE_TEXT_TYPES)[number];
};

export type QuestionnaireTableReference = {
  id_column: string;
  value_column: string;
};

export type QuestionnaireTable = {
  id: string;
  type: "table";
  index?: string;
  title?: string;
  label: string;
  required?: boolean;
  information?: QuestionnaireInformation;
  columns: QuestionnaireTableColumn[];
  reference?: QuestionnaireTableReference;
};

/** O grupo possui índice e título; seus itens têm somente enunciado e tipo. */
export type QuestionnaireGroupField =
  | (Omit<QuestionnaireQuestionBase, "index" | "title" | "required"> & { required?: boolean } & (
    | { type: "text" | "textarea"; options?: never }
    | { type: "radio" | "checkbox" | "select"; options: QuestionnaireOption[] }
  ))
  | Omit<QuestionnaireTable, "index" | "title" | "reference">;

export type QuestionnaireGroup = {
  id: string;
  type: "group";
  index?: string;
  title?: string;
  information?: QuestionnaireInformation;
  fields: QuestionnaireGroupField[];
};

export type QuestionnaireItem = QuestionnaireQuestion | QuestionnaireGroup | QuestionnaireTable;

export type QuestionnaireSection = {
  id: string;
  index?: string;
  title: string;
  description?: string;
  /** Cada linha selecionada desta tabela origina uma ocorrência da seção. */
  reference?: { table_id: string };
  questions: QuestionnaireItem[];
};

export type CreateQuestionnaireInput = {
  /** Inclui o formulário no fluxo de novos projetos quando esta versão estiver ativa. */
  use_in_project?: boolean;
  key: string;
  title: string;
  information?: QuestionnaireInformation;
  sections: QuestionnaireSection[];
};

export type UpdateQuestionnaireInput = Pick<CreateQuestionnaireInput, "sections"> & {
  /** Ausente preserva a opção configurada nesta versão. */
  use_in_project?: boolean;
  /** Ausente preserva a informação geral; null remove o texto de apoio. */
  information?: QuestionnaireInformation | null;
};
export type QuestionnaireDefinition = CreateQuestionnaireInput & { version: number };

export type QuestionnaireResponse = {
  use_in_project: boolean;
  id: number;
  key: string;
  version: number;
  title: string;
  definition_json: QuestionnaireDefinition;
  is_active: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export type QuestionnairesListResponse = {
  items: QuestionnaireResponse[];
  pagination: { page: number; page_size: number; total_items: number; total_pages: number };
};

/** A versão é sequencial; o sufixo .0 é apenas apresentação, não SemVer. */
export const formatQuestionnaireVersion = (version: number): string => `${version}.0`;

export type QuestionnaireTableRow = {
  /** Identidade estável da linha; não depende do texto editável nas células. */
  id: string;
  values: Record<string, string>;
  selected?: boolean;
};
export type QuestionnaireSimpleAnswer = string | string[];
export type QuestionnaireGroupAnswers = Record<string, QuestionnaireSimpleAnswer | QuestionnaireTableRow[]>;
export type QuestionnaireAnswerValue = QuestionnaireSimpleAnswer | QuestionnaireTableRow[] | QuestionnaireGroupAnswers;
export type QuestionnaireItemAnswers = Record<string, QuestionnaireAnswerValue>;
export type QuestionnaireSectionOccurrence = {
  /** ID estável da linha selecionada na tabela de origem. */
  id: string;
  /** Derivada da coluna de descrição configurada na origem. */
  description: string;
  answers: QuestionnaireItemAnswers;
};
export type QuestionnaireSectionAnswers = QuestionnaireItemAnswers | QuestionnaireSectionOccurrence[];
export type QuestionnaireDraftAnswersInput = {
  questionnaire_id: number;
  sections: Record<string, QuestionnaireSectionAnswers>;
};

/** Recalcula ocorrências após editar a origem e preserva respostas pela identidade da linha. */
export const getQuestionnaireReferenceOccurrences = (
  definition: QuestionnaireDefinition,
  sections: QuestionnaireDraftAnswersInput["sections"],
  sectionId: string,
): QuestionnaireSectionOccurrence[] => {
  const destination = definition.sections.find((section) => section.id === sectionId);
  if (!destination?.reference) return [];
  for (const section of definition.sections) {
    const sourceAnswers = sections[section.id];
    if (!sourceAnswers || Array.isArray(sourceAnswers)) continue;
    for (const item of section.questions) {
      if (item.type !== "table" || item.id !== destination.reference.table_id || !item.reference) continue;
      const rows = sourceAnswers[item.id];
      if (!Array.isArray(rows)) return [];
      const previous = sections[sectionId];
      const saved = new Map(Array.isArray(previous) ? previous.map((occurrence) => [occurrence.id, occurrence.answers]) : []);
      const valueColumn = item.reference.value_column;
      return rows.filter((row): row is QuestionnaireTableRow => typeof row === "object" && row !== null && "values" in row && row.selected === true)
        .map((row) => ({ id: row.id, description: row.values[valueColumn] ?? "", answers: saved.get(row.id) ?? {} }));
    }
  }
  return [];
};

/** Persistido no section_data da sessão; omitido no PATCH preserva o formulário salvo. */
export type QuestionnaireWizardSectionData = Record<string, unknown> & {
  /** Definido pelo servidor na criação da sessão. */
  readonly _project_form_enabled?: boolean;
  _questionnaire?: QuestionnaireDraftAnswersInput;
};

export type ProjectQuestionnaireResponse = Pick<QuestionnaireResponse,
  "id" | "key" | "version" | "title" | "definition_json" | "use_in_project" | "is_active" | "published_at"
>;
