import type { CreateQuestionnaireInput } from "@niar/contracts";

export const questionnaireInput: CreateQuestionnaireInput = {
  key: "formulario_fiar",
  title: "Formulário de entrada FIAR",
  sections: [{
    id: "contexto",
    title: "Contexto da pesquisa",
    description: "Descreva a pesquisa.",
    questions: [
      { id: "objetivo", type: "textarea", label: "Qual é o objetivo da pesquisa?", required: true },
      {
        id: "fonte_dados", type: "radio", label: "Qual será a fonte dos dados?", required: true,
        options: [{ id: "propria", value: "Base própria" }, { id: "niar", value: "Base do NIAR" }]
      }
    ]
  }]
};

export const questionnaireWithGroupInput: CreateQuestionnaireInput = {
  key: "data_card",
  title: "Data Card",
  sections: [{
    id: "metodologia",
    title: "Metodologia da pesquisa",
    questions: [
      {
        id: "fontes_dados",
        type: "radio",
        label: "Qual será a fonte dos dados?",
        required: true,
        information: { content: "Informe se os dados são de base própria ou do NIAR.", severity: "info" },
        options: [{ id: "base_propria", value: "Base própria" }, { id: "base_niar", value: "Base do NIAR" }]
      },
      {
        id: "campos_sensiveis",
        type: "group",
        title: "Campos com dados sensíveis",
        fields: [
          { id: "campo", label: "Campo", type: "text" },
          { id: "tipo_dado_sensivel", label: "Tipo de dado sensível", type: "text" },
          { id: "medida_protecao", label: "Medida de proteção aplicada", type: "textarea" }
        ]
      }
    ]
  }]
};

export const repeatableQuestionnaireInput: CreateQuestionnaireInput = {
  ...questionnaireInput,
  information: { title: "Orientações", content: "Preencha um bloco por tarefa de IA.", severity: "info" },
  sections: [{
    id: "projeto", index: "Parte A", title: "Projeto",
    questions: [{ id: "tarefas_ia", index: "A3", title: "Tarefas de IA", label: "Identifique as tarefas de IA.", type: "table", columns: [
      { id: "codigo", label: "ID no formulário", type: "text" },
      { id: "nome", label: "Tarefa de IA", type: "text" },
      { id: "situacao", label: "Situação", type: "text" }
    ], reference: { id_column: "codigo", value_column: "nome" } }]
  }, {
    id: "tarefa_ia", index: "Parte B", title: "Tarefa de IA", reference: { table_id: "tarefas_ia" },
    questions: [{
      id: "objetivo_tarefa", type: "textarea", label: "O que a tarefa faz e para quê?", required: true,
      information: { title: "Objetivo da tarefa", content: "Descreva uma tarefa por ocorrência.", severity: "info" }
    }]
  }]
};
