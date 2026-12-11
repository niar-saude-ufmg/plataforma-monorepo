import type { ProjectQuestionnaireResponse, QuestionnaireDefinition } from '@niar/contracts';

/** Definição de exemplo do Formulário de Entrada do FIAR-Saúde, usada só em teste. */
export const FIAR_DEFINITION = {
  "key": "fiar_entrada_teste",
  "version": 1,
  "title": "Formulário de Entrada do Projeto no FIAR-Saúde",
  "use_in_project": true,
  "information": {
    "severity": "info",
    "content": "Este formulário é o primeiro contato estruturado entre a equipe do projeto e o NIAR-Saúde. Ele é aberto na entrada e atualizado quando houver mudanças relevantes. Não é preciso preenchê-lo de novo a cada ciclo: ao atualizar, altere só o que mudou.\n\nResponda com o que a equipe já sabe. Não é necessário fazer novas análises nem conhecer os conceitos do FIAR-Saúde.\n\nO formulário tem duas partes:\n\n- Parte A, projeto: preenchida na entrada e atualizada quando houver mudanças relevantes.\n- Parte B, Tarefa de IA: um bloco para cada tarefa apresentada para avaliação, conforme a descrição inicial da equipe.\n\nA equipe descreve as tarefas com base no que conhece do projeto. O NIAR-Saúde utiliza essas informações para confirmar ou ajustar a delimitação das tarefas e das unidades de avaliação.\n\nResponda aos campos com as informações disponíveis. Quando necessário, utilize:\n\n- Não sabemos: a equipe não conhece a informação ou não sabe responder.\n- Não realizado: a prática ou ação ainda não foi realizada. Informe se está planejada, quando souber.\n- Ainda não definido: a escolha ou decisão ainda não foi tomada.\n- Não se aplica: o campo não se aplica à tarefa descrita. Explique brevemente o motivo.\n\nEssas respostas descrevem a situação informada pela equipe. Não constituem resultados da avaliação nem determinam a aplicabilidade dos requisitos do FIAR-Saúde.\n\nO formulário não substitui Data Card, Model Card, aprovação ética, RIPD ou outros documentos. Basta indicar onde eles estão."
  },
  "sections": [
    {
      "id": "controle_documento",
      "title": "Controle do documento",
      "questions": [
        {
          "id": "controle",
          "type": "group",
          "index": "Controle",
          "title": "Controle do documento",
          "fields": [
            {
              "id": "controle_nome",
              "type": "text",
              "label": "Nome do projeto",
              "required": false
            },
            {
              "id": "controle_abertura",
              "type": "text",
              "label": "Data de abertura",
              "required": false
            },
            {
              "id": "controle_atualizacao",
              "type": "text",
              "label": "Última atualização",
              "required": false
            },
            {
              "id": "controle_autor",
              "type": "text",
              "label": "Atualizado por",
              "required": false
            },
            {
              "id": "controle_alteracao",
              "type": "textarea",
              "label": "O que mudou nesta atualização",
              "required": false
            }
          ],
          "information": {
            "severity": "info",
            "content": "Versão do modelo do formulário oficial: 2.0.\no formulário deve registrar a data em “Última atualização”, seu nome em “Atualizado por” e uma breve descrição da alteração. No primeiro preenchimento, registre “Preenchimento inicial”."
          }
        }
      ]
    },
    {
      "id": "parte_a",
      "index": "Parte A",
      "title": "Projeto",
      "questions": [
        {
          "id": "a1_identificacao",
          "type": "group",
          "index": "A1",
          "title": "Identificação",
          "fields": [
            {
              "id": "a1_nome_projeto",
              "type": "text",
              "label": "Nome do projeto",
              "required": false
            },
            {
              "id": "a1_instituicao_equipe",
              "type": "text",
              "label": "Instituição e equipe",
              "required": false
            },
            {
              "id": "a1_responsavel",
              "type": "text",
              "label": "Responsável pelo projeto",
              "required": false
            },
            {
              "id": "a1_ponto_focal",
              "type": "text",
              "label": "Ponto focal junto ao NIAR-Saúde",
              "required": false
            },
            {
              "id": "a1_contato",
              "type": "text",
              "label": "Contato do ponto focal",
              "required": false
            },
            {
              "id": "a1_pagina",
              "type": "text",
              "label": "Página ou repositório, se existente",
              "required": false
            }
          ],
          "information": {
            "severity": "info",
            "content": "O ponto focal é a pessoa de contato para as comunicações com o NIAR-Saúde. Pode ser o próprio responsável pelo projeto.\n\nOs responsáveis técnicos pelas tarefas apresentadas para avaliação devem ser informados em A4."
          }
        },
        {
          "id": "a2_objetivo",
          "type": "textarea",
          "label": "Qual problema o projeto busca resolver? Pode ser clínico, assistencial, operacional, administrativo ou de pesquisa.",
          "required": false,
          "index": "A2",
          "title": "Objetivo do projeto"
        },
        {
          "id": "a3_tarefas",
          "type": "table",
          "index": "A3",
          "title": "Tarefas de IA",
          "label": "Liste as tarefas conforme a compreensão da equipe.",
          "required": false,
          "columns": [
            {
              "id": "task_id",
              "label": "ID no formulário",
              "type": "text"
            },
            {
              "id": "task_name",
              "label": "Tarefa de IA (nome curto)",
              "type": "text"
            },
            {
              "id": "task_status",
              "label": "Situação",
              "type": "text"
            }
          ],
          "reference": {
            "id_column": "task_id",
            "value_column": "task_name"
          },
          "information": {
            "severity": "info",
            "content": "No FIAR-Saúde, uma Tarefa de IA reúne modelo, dados e procedimentos orientados a um objetivo específico, que pode ser clínico, assistencial, operacional ou de pesquisa.\n\nPara preencher este formulário, descreva o que a IA faz e qual resultado produz. Exemplos:\n\n* gerar dados sintéticos a partir de uma base de dados;\n* classificar exames de imagem;\n* prever um desfecho, como internação ou óbito.\n\nListe as tarefas conforme a compreensão da equipe. Não é necessário definir a unidade formal de avaliação: o NIAR-Saúde poderá ajustar essa organização durante a delimitação.\n\nSe uma tarefa utiliza o resultado de outra, indique essa relação na descrição da tarefa (em B1 ou na tabela de descrição breve abaixo).\n\nUse identificadores sequenciais: T-01, T-02 etc. Eles servem para relacionar as informações dentro deste formulário; não representam, por si só, a delimitação formal das unidades de avaliação.\n\nNa coluna Situação, use uma das opções:\n\n- Apresentada para avaliação: tarefa incluída nesta solicitação de avaliação.\n- Existente, fora do escopo desta avaliação: tarefa que já existe, mas não está sendo apresentada neste momento.\n- Apenas prevista: tarefa futura que ainda não foi iniciada.\n\nPreencha um bloco da Parte B para cada tarefa apresentada para avaliação.\n\nA coluna Aplicar indica quais tarefas apresentadas para avaliação terão um bloco da Parte B."
          }
        },
        {
          "id": "a3_descricao_breve",
          "type": "table",
          "index": "A3",
          "title": "Descrição breve das demais tarefas",
          "label": "Para as demais, basta uma descrição breve na tabela abaixo. Não é necessário detalhar dados, modelos ou procedimentos neste momento.",
          "required": false,
          "columns": [
            {
              "id": "task_id",
              "label": "ID",
              "type": "text"
            },
            {
              "id": "description",
              "label": "Descrição breve",
              "type": "textarea"
            },
            {
              "id": "forecast",
              "label": "Previsão de início, se apenas prevista",
              "type": "text"
            }
          ]
        },
        {
          "id": "a4_pessoas",
          "type": "table",
          "index": "A4",
          "title": "Pessoas e responsabilidades",
          "label": "Indique as pessoas e os papéis que exercem nas tarefas listadas em A3.",
          "required": false,
          "columns": [
            {
              "id": "person",
              "label": "Pessoa ou situação informada",
              "type": "text"
            },
            {
              "id": "role",
              "label": "Papel (ex.: responsável técnico, desenvolvimento, dados, uso)",
              "type": "textarea"
            },
            {
              "id": "tasks",
              "label": "Tarefas (T-xx ou \"todas\")",
              "type": "text"
            }
          ],
          "information": {
            "severity": "info",
            "content": "Indique as pessoas e os papéis que exercem nas tarefas listadas em A3. Inclua explicitamente o responsável técnico por cada tarefa apresentada para avaliação, quando definido. Uma mesma pessoa pode responder por várias tarefas.\n\nCaso a responsabilidade técnica ainda não esteja definida ou a equipe não saiba informá-la, registre essa situação. Não deduza responsabilidades apenas pela autoria de artigos, código ou documentos."
          }
        },
        {
          "id": "a5_aprovacoes",
          "type": "table",
          "index": "A5",
          "title": "Aprovações e autorizações",
          "label": "Informe as aprovações e autorizações relacionadas às tarefas ou aos dados utilizados.",
          "required": false,
          "columns": [
            {
              "id": "approval",
              "label": "Aprovação ou autorização",
              "type": "text"
            },
            {
              "id": "status",
              "label": "Situação",
              "type": "text"
            },
            {
              "id": "location",
              "label": "Identificação ou localização, se houver",
              "type": "textarea"
            },
            {
              "id": "tasks",
              "label": "Tarefas ou dados a que se refere",
              "type": "textarea"
            },
            {
              "id": "notes",
              "label": "Observação ou justificativa",
              "type": "textarea"
            }
          ],
          "information": {
            "severity": "info",
            "content": "Informe as aprovações e autorizações relacionadas às tarefas ou aos dados utilizados. Exemplos: parecer de comitê de ética, autorização institucional e termo de uso de dados.\n\nNa coluna Situação, use: existe / em andamento / não existe / não se aplica / não sabemos. Para “não se aplica”, explique o motivo.\n\nSe não houver aprovações ou autorizações, ou a equipe não souber informar, registre isso explicitamente."
          }
        },
        {
          "id": "a6_materiais",
          "type": "table",
          "index": "A6",
          "title": "Documentos e materiais existentes",
          "label": "Indique se cada material existe: sim / não / não sabemos.",
          "required": false,
          "columns": [
            {
              "id": "material",
              "label": "Material",
              "type": "text"
            },
            {
              "id": "exists",
              "label": "Existe?",
              "type": "text"
            },
            {
              "id": "location",
              "label": "Onde está ou como poderá ser disponibilizado",
              "type": "textarea"
            },
            {
              "id": "tasks",
              "label": "Tarefas a que se refere",
              "type": "textarea"
            }
          ],
          "information": {
            "severity": "info",
            "content": "Indique se cada material existe: sim / não / não sabemos. Quando existir, informe onde está ou como poderá ser disponibilizado e a quais tarefas se refere. Acrescente linhas quando houver mais de um documento do mesmo tipo.\n\nEsta lista é um levantamento dos materiais disponíveis. Não é necessário produzir os documentos listados para preencher o formulário. A ausência de um material não gera automaticamente uma pendência.\n\nMateriais a levantar:\nDescrição do projeto\nData Card\nModel Card\nArtigo ou relatório técnico\nCódigo ou repositório\nResultados de desempenho\nAnálise de disparidades (Fairness Report ou equivalente)\nAnálise de explicabilidade\nRegistro de decisão técnica\nDocumentação de privacidade ou RIPD\nDocumentação de segurança\nDocumentação de governança\nOutro — especificar\nAs aprovações e autorizações são informadas em A5. Restrições de acesso ou divulgação podem ser descritas em B8."
          }
        },
        {
          "id": "a7_duvidas",
          "type": "textarea",
          "label": "Questões que a equipe gostaria de discutir com o NIAR-Saúde.\n\n---",
          "required": false,
          "index": "A7",
          "title": "Dúvidas ou observações"
        }
      ]
    },
    {
      "id": "parte_b",
      "index": "Parte B",
      "title": "Tarefa de IA",
      "description": "Um bloco para cada tarefa apresentada para avaliação, selecionada em A3.",
      "reference": {
        "table_id": "a3_tarefas"
      },
      "questions": [
        {
          "id": "b1_objetivo",
          "type": "textarea",
          "label": "Descreva, em linguagem simples, o que a tarefa faz e qual é o seu objetivo.",
          "required": false,
          "index": "B1",
          "title": "O que a tarefa faz e para quê",
          "information": {
            "severity": "info",
            "content": "Descreva, em linguagem simples, o que a tarefa faz e qual é o seu objetivo.\n\nDiferencie o resultado produzido da finalidade pretendida.\n\nExemplos:\n\n- “Gera registros sintéticos a partir de uma base de dados para uso em experimentos de pesquisa.”\n- “Classifica radiografias de tórax como normais ou alteradas, com a finalidade de apoiar a priorização da fila de laudos.”\n\nInforme em B5 se esse uso já acontece e em B6 se é apenas pretendido."
          }
        },
        {
          "id": "b2_io",
          "type": "group",
          "index": "B2",
          "title": "Entradas e saídas",
          "fields": [
            {
              "id": "b2_entradas",
              "type": "textarea",
              "label": "Entradas (o que a tarefa recebe)",
              "required": false
            },
            {
              "id": "b2_saidas",
              "type": "textarea",
              "label": "Saídas (o que ela produz)",
              "required": false
            }
          ]
        },
        {
          "id": "b3_dados",
          "type": "group",
          "index": "B3",
          "title": "Dados",
          "fields": [
            {
              "id": "b3_fontes",
              "type": "textarea",
              "label": "Fontes de dados — nome, tipo ou origem geral",
              "required": false
            },
            {
              "id": "b3_periodo",
              "type": "text",
              "label": "Período coberto, se conhecido",
              "required": false
            },
            {
              "id": "b3_pessoais",
              "type": "checkbox",
              "label": "Os dados utilizados incluem informações pessoais ou de saúde? Marque todas as opções aplicáveis.",
              "required": false,
              "options": [
                {
                  "id": "option_1",
                  "value": "Não incluem informações pessoais nem de saúde"
                },
                {
                  "id": "option_2",
                  "value": "Incluem informações pessoais"
                },
                {
                  "id": "option_3",
                  "value": "Incluem informações de saúde"
                },
                {
                  "id": "option_4",
                  "value": "Incluem outras informações sensíveis — especificar"
                },
                {
                  "id": "option_5",
                  "value": "Não sabemos"
                }
              ]
            },
            {
              "id": "b3_outras_sensiveis",
              "type": "textarea",
              "label": "Outras informações sensíveis — especificar",
              "required": false
            },
            {
              "id": "b3_anonimizados",
              "type": "checkbox",
              "label": "A equipe utiliza dados descritos como anonimizados ou pseudonimizados? Marque todas as opções aplicáveis e indique a quais fontes se referem.",
              "required": false,
              "options": [
                {
                  "id": "option_1",
                  "value": "Anonimizados"
                },
                {
                  "id": "option_2",
                  "value": "Pseudonimizados"
                },
                {
                  "id": "option_3",
                  "value": "Nenhuma dessas situações"
                },
                {
                  "id": "option_4",
                  "value": "Não sabemos"
                }
              ]
            },
            {
              "id": "b3_observacoes",
              "type": "textarea",
              "label": "Fontes correspondentes e observações",
              "required": false
            }
          ],
          "information": {
            "severity": "info",
            "content": "Não inclua registros individuais, dados pessoais das pessoas presentes nas bases, credenciais ou conteúdo sensível neste formulário."
          }
        },
        {
          "id": "b4_modelo",
          "type": "group",
          "index": "B4",
          "title": "Modelo e procedimentos",
          "fields": [
            {
              "id": "b4_modelo_metodo",
              "type": "textarea",
              "label": "Modelo ou método de IA",
              "required": false
            },
            {
              "id": "b4_treino",
              "type": "textarea",
              "label": "Como foi treinado ou ajustado (resumo)",
              "required": false
            },
            {
              "id": "b4_avaliacao",
              "type": "textarea",
              "label": "Como foi avaliado (resumo e métricas, se houver)",
              "required": false
            },
            {
              "id": "b4_versao",
              "type": "textarea",
              "label": "Versão ou identificação do modelo e dos procedimentos descritos, se disponível",
              "required": false
            }
          ],
          "information": {
            "severity": "info",
            "content": "Resuma apenas o que já foi realizado e as informações disponíveis. Se a informação estiver em um documento listado em A6, pode indicar o documento e a seção. Não é necessário realizar novos treinamentos,  testes ou cálculos para preencher estes campos."
          }
        },
        {
          "id": "b5_uso",
          "type": "group",
          "index": "B5",
          "title": "Uso atual",
          "fields": [
            {
              "id": "b5_como",
              "type": "textarea",
              "label": "Como a tarefa é utilizada atualmente",
              "required": false
            },
            {
              "id": "b5_quem",
              "type": "textarea",
              "label": "Quem utiliza seus resultados",
              "required": false
            },
            {
              "id": "b5_ambiente",
              "type": "textarea",
              "label": "Ambiente em que é desenvolvida, avaliada ou utilizada",
              "required": false
            },
            {
              "id": "b5_estagio",
              "type": "checkbox",
              "label": "Estágio atual — marque todas as opções aplicáveis",
              "required": false,
              "options": [
                {
                  "id": "option_1",
                  "value": "Pesquisa ou desenvolvimento"
                },
                {
                  "id": "option_2",
                  "value": "Validação retrospectiva"
                },
                {
                  "id": "option_3",
                  "value": "Validação prospectiva"
                },
                {
                  "id": "option_4",
                  "value": "Protótipo técnico"
                },
                {
                  "id": "option_5",
                  "value": "Piloto controlado"
                },
                {
                  "id": "option_6",
                  "value": "Integração com sistema ativo"
                },
                {
                  "id": "option_7",
                  "value": "Operação em produção"
                },
                {
                  "id": "option_8",
                  "value": "Uso assistencial ou operacional"
                },
                {
                  "id": "option_9",
                  "value": "Não sabemos"
                },
                {
                  "id": "option_10",
                  "value": "Outro — especificar"
                }
              ]
            },
            {
              "id": "b5_outro",
              "type": "textarea",
              "label": "Outro estágio — especificar",
              "required": false
            },
            {
              "id": "b5_visualizam",
              "type": "radio",
              "label": "Os resultados já são visualizados por profissionais ou pesquisadores?",
              "required": false,
              "options": [
                {
                  "id": "option_1",
                  "value": "Não"
                },
                {
                  "id": "option_2",
                  "value": "Sim"
                },
                {
                  "id": "option_3",
                  "value": "Não sabemos"
                }
              ]
            },
            {
              "id": "b5_visualizacao_contexto",
              "type": "textarea",
              "label": "Se sim, indique quem visualiza e em qual contexto",
              "required": false
            },
            {
              "id": "b5_decisao",
              "type": "radio",
              "label": "Os resultados já são utilizados para apoiar ou influenciar decisões?",
              "required": false,
              "options": [
                {
                  "id": "option_1",
                  "value": "Não"
                },
                {
                  "id": "option_2",
                  "value": "Sim"
                },
                {
                  "id": "option_3",
                  "value": "Não sabemos"
                }
              ]
            },
            {
              "id": "b5_decisao_contexto",
              "type": "textarea",
              "label": "Se sim, descreva quais decisões, quem decide e qual é o papel dos resultados",
              "required": false
            },
            {
              "id": "b5_integrada",
              "type": "radio",
              "label": "A tarefa está integrada a algum sistema, plataforma ou fluxo de trabalho?",
              "required": false,
              "options": [
                {
                  "id": "option_1",
                  "value": "Não"
                },
                {
                  "id": "option_2",
                  "value": "Sim"
                },
                {
                  "id": "option_3",
                  "value": "Não sabemos"
                }
              ]
            },
            {
              "id": "b5_integracao_contexto",
              "type": "textarea",
              "label": "Se sim, indique qual e como ocorre essa integração",
              "required": false
            }
          ],
          "information": {
            "severity": "info",
            "content": "Descreva somente o que já acontece hoje. Inclua o uso em pesquisa, quando for o caso.\n\nConsidere decisões clínicas, assistenciais, operacionais, administrativas ou de pesquisa."
          }
        },
        {
          "id": "b6_futuro",
          "type": "group",
          "index": "B6",
          "title": "Uso pretendido",
          "fields": [
            {
              "id": "b6_uso",
              "type": "textarea",
              "label": "Uso pretendido",
              "required": false
            },
            {
              "id": "b6_integracao",
              "type": "textarea",
              "label": "Integração pretendida",
              "required": false
            },
            {
              "id": "b6_previsao",
              "type": "text",
              "label": "Previsão, se houver",
              "required": false
            },
            {
              "id": "b6_decisoes",
              "type": "textarea",
              "label": "Que decisões a tarefa poderá apoiar ou influenciar e qual será seu papel nessas decisões?",
              "required": false
            }
          ],
          "information": {
            "severity": "info",
            "content": "O que se pretende fazer no futuro e ainda não acontece."
          }
        },
        {
          "id": "b7_grupos",
          "type": "textarea",
          "label": "Descreva as pessoas e os grupos que podem usar ou ser afetados.",
          "required": false,
          "index": "B7",
          "title": "Pessoas e grupos que podem usar ou ser afetados",
          "information": {
            "severity": "info",
            "content": "Inclua usuários diretos, população atendida ou representada nos dados, profissionais, gestores ou outros grupos que possam ser afetados.\n\nDiferencie os grupos relacionados à situação atual daqueles relacionados apenas ao uso pretendido. Registre o que a equipe já conhece, sem necessidade de realizar nova análise."
          }
        },
        {
          "id": "b8_riscos",
          "type": "group",
          "index": "B8",
          "title": "Riscos, limitações e restrições conhecidos",
          "fields": [
            {
              "id": "b8_riscos_conhecidos",
              "type": "textarea",
              "label": "Riscos ou limitações conhecidos",
              "required": false
            },
            {
              "id": "b8_nao_usar",
              "type": "textarea",
              "label": "Situações em que a tarefa não deve ser usada",
              "required": false
            },
            {
              "id": "b8_restricoes",
              "type": "textarea",
              "label": "Restrições de acesso ou divulgação de código, dados ou resultados: indique o material, o motivo e o prazo ou condição de liberação, se houver",
              "required": false
            }
          ],
          "information": {
            "severity": "info",
            "content": "Registre apenas o que a equipe já sabe. Não é preciso fazer nova análise."
          }
        }
      ]
    },
    {
      "id": "confirmacao",
      "title": "Confirmação",
      "questions": [
        {
          "id": "confirmacao_campos",
          "type": "group",
          "index": "Confirmação",
          "title": "Confirmação",
          "fields": [
            {
              "id": "confirmacao_nome",
              "type": "text",
              "label": "Nome de quem preencheu ou atualizou",
              "required": false
            },
            {
              "id": "confirmacao_papel",
              "type": "text",
              "label": "Papel no projeto",
              "required": false
            },
            {
              "id": "confirmacao_data",
              "type": "text",
              "label": "Data",
              "required": false
            }
          ]
        }
      ]
    }
  ]
} as const satisfies QuestionnaireDefinition;

export const FIAR_QUESTIONNAIRE: ProjectQuestionnaireResponse = {
  id: 7,
  key: FIAR_DEFINITION.key,
  version: FIAR_DEFINITION.version,
  title: FIAR_DEFINITION.title,
  definition_json: FIAR_DEFINITION,
  use_in_project: true,
  is_active: true,
  published_at: '2026-12-01T10:00:00.000Z',
};
