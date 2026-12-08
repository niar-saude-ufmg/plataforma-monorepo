import { afterAll, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { unzipSync, strFromU8 } from "fflate";
import { writeFile, unlink } from "node:fs/promises";
import request from "supertest";
import jwt from "jsonwebtoken";
import type { UserRole } from "@niar/contracts";
import type { ProjectListFilter, ProjectListResult, ProjectRecord } from "../src/repositories/projects-repository.js";

process.env.SECRET_KEY = "test-secret";
process.env.EXPORTS_DIR = "/tmp";

type StoredUser = {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
  accountStatus: "active";
};

type DownloadRecord = {
  id: number;
  documentType: string;
  originalFilename: string;
  storagePath: string;
  projectVersion: { versionNumber: number };
};

const findAll = jest.fn<(filter: ProjectListFilter) => Promise<ProjectListResult>>();
const findByProjectId = jest.fn<(projectId: number, ownerUserId?: number) => Promise<ProjectRecord | null>>();
const findDocument = jest.fn<
  (projectId: number, documentId: number, ownerUserId?: number) => Promise<DownloadRecord | null>
>();
const findUserById = jest.fn<(id: number) => Promise<StoredUser | null>>();

jest.unstable_mockModule("../src/repositories/projects-repository.js", () => ({
  projectsRepository: { findAll, findById: findByProjectId, findDocument }
}));

jest.unstable_mockModule("../src/repositories/users-repository.js", () => ({
  usersRepository: { findById: findUserById }
}));

const { app } = await import("../src/app.js");

const downloadPath = "/tmp/niar-admin-project-download-test.docx";

const tokenFor = (userId: number) =>
  jwt.sign({ sub: String(userId) }, process.env.SECRET_KEY!, { algorithm: "HS256" });

const authUser = (id: number, role: UserRole): StoredUser => ({
  id,
  email: `${role}${id}@niar.local`,
  fullName: `Usuário ${id}`,
  role,
  accountStatus: "active"
});

const projectRecord = (): ProjectRecord =>
  ({
    id: 42,
    ownerUserId: 10,
    assignedCommitteeMemberUserId: null,
    assignedByUserId: null,
    assignedAt: null,
    title: "Projeto de pesquisa",
    submittedAt: new Date("2026-09-20T10:00:00.000Z"),
    createdAt: new Date("2026-09-20T10:00:00.000Z"),
    updatedAt: new Date("2026-09-25T12:00:00.000Z"),
    owner: {
      id: 10,
      fullName: "Pesquisador 10",
      email: "researcher10@niar.local"
    },
    assignedCommitteeMember: null,
    assignedBy: null,
    versions: [
      {
        id: 51,
        projectId: 42,
        versionNumber: 1,
        sourceWizardSessionId: 7,
        questionnaireId: null,
        projectSectionTemplateId: null,

        revisionEvaluationId: null,
        userCoepDataId: null,
        characterizationSnapshot: {},
        status: "needs_changes",
        submittedAt: new Date("2026-09-20T10:00:00.000Z"),
        createdAt: new Date("2026-09-20T10:00:00.000Z"),
        evaluations: [],
        statusHistory: [
          {
            id: 70,
            projectVersionId: 51,
            status: "submitted_to_committee",
            notes: null,
            actorUserId: 10,
            evaluationId: null,
            createdAt: new Date("2026-09-20T10:00:00.000Z")
          },
          {
            id: 71,
            projectVersionId: 51,
            status: "needs_changes",
            notes: "Complementar metodologia",
            actorUserId: 20,
            evaluationId: null,
            createdAt: new Date("2026-09-21T14:00:00.000Z")
          }
        ],
        documents: [
          {
            id: 101,
            projectVersionId: 51,
            sourceExportArtifactId: 88,
            deliveryNumber: 0,
            questionnaireId: null,
            documentType: "project_docx",
            originalFilename: "projeto-v1.docx",
            storagePath: "/segredo/interno/projeto-v1.docx",
            createdAt: new Date("2026-09-20T10:00:00.000Z")
          }
        ]
      }
    ]
  }) as ProjectRecord;

beforeEach(() => {
  findAll.mockReset();
  findByProjectId.mockReset();
  findDocument.mockReset();
  findUserById.mockReset();
});

afterAll(async () => {
  await unlink(downloadPath).catch(() => undefined);
  await unlink(`${downloadPath}.py`).catch(() => undefined);
});

describe("GET /api/admin/projects", () => {
  it("exige autenticação", async () => {
    const response = await request(app).get("/api/admin/projects");
    expect(response.status).toBe(401);
    expect(findAll).not.toHaveBeenCalled();
  });

  it("limita pesquisador aos próprios projetos", async () => {
    findUserById.mockResolvedValueOnce(authUser(10, "researcher"));
    findAll.mockResolvedValueOnce({ items: [], total: 0 });

    const response = await request(app)
      .get("/api/admin/projects?page=2&page_size=5")
      .set("Authorization", `Bearer ${tokenFor(10)}`);

    expect(response.status).toBe(200);
    expect(findAll).toHaveBeenCalledWith(
      expect.objectContaining({ ownerUserId: 10, page: 2, pageSize: 5 })
    );
  });

  it("não permite que pesquisador filtre por outro pesquisador", async () => {
    findUserById.mockResolvedValueOnce(authUser(10, "researcher"));

    const response = await request(app)
      .get("/api/admin/projects?researcher_id=11")
      .set("Authorization", `Bearer ${tokenFor(10)}`);

    expect(response.status).toBe(403);
    expect(findAll).not.toHaveBeenCalled();
  });

  it("repassa paginação e filtros seguros para administrador", async () => {
    findUserById.mockResolvedValueOnce(authUser(20, "admin"));
    findAll.mockResolvedValueOnce({ items: [], total: 0 });

    const response = await request(app)
      .get(
        "/api/admin/projects?page=3&page_size=10&status=needs_changes&researcher_id=10&version_number=2&document_type=project_docx&has_document=true&search=42&submitted_from=2026-09-01&updated_to=2026-09-30&order_by=id&order_direction=asc"
      )
      .set("Authorization", `Bearer ${tokenFor(20)}`);

    expect(response.status).toBe(200);
    expect(findAll).toHaveBeenCalledWith(
      expect.objectContaining({
        currentUserId: 20,
        currentUserRole: "admin",
        page: 3,
        pageSize: 10,
        status: "needs_changes",
        ownerUserId: 10,
        versionNumber: 2,
        documentType: "project_docx",
        hasDocument: true,
        search: "42",
        orderBy: "id",
        orderDirection: "asc"
      })
    );
  });

  it("considera o dia inteiro quando o limite superior é uma data sem horário", async () => {
    findUserById.mockResolvedValueOnce(authUser(20, "admin"));
    findAll.mockResolvedValueOnce({ items: [], total: 0 });

    const response = await request(app)
      .get("/api/admin/projects?submitted_to=2026-09-30&updated_to=2026-09-30")
      .set("Authorization", `Bearer ${tokenFor(20)}`);

    expect(response.status).toBe(200);
    expect(findAll).toHaveBeenCalledWith(
      expect.objectContaining({
        submittedTo: new Date("2026-09-30T23:59:59.999Z"),
        updatedTo: new Date("2026-09-30T23:59:59.999Z")
      })
    );
  });

  it("retorna histórico único e documentos por versão sem expor caminho interno", async () => {
    findUserById.mockResolvedValueOnce(authUser(30, "committee"));
    findAll.mockResolvedValueOnce({ items: [projectRecord()], total: 1 });

    const response = await request(app)
      .get("/api/admin/projects")
      .set("Authorization", `Bearer ${tokenFor(30)}`);

    expect(response.status).toBe(200);
    expect(findAll).toHaveBeenCalledWith(expect.objectContaining({ ownerUserId: undefined }));
    expect(response.body).toEqual({
      items: [
        {
        id: 42,
        project_version_id: 51,
        title: "Projeto de pesquisa",
        updated_at: "2026-09-25T12:00:00.000Z",
        current_version: { id: 51, version_number: 1, status: "needs_changes", revision_evaluation_id: null },
        versions: [{ id: 51, version_number: 1, source_wizard_session_id: 7, status: "needs_changes", revision_evaluation_id: null, characterization_snapshot: {}, submitted_at: "2026-09-20T10:00:00.000Z" }],
        evaluation_status: "waiting",
        researcher: {
          id: 10,
          full_name: "Pesquisador 10",
          email: "researcher10@niar.local"
        },
        status: [
          {
            code: "submitted_to_committee",
            label: "Enviado ao comitê",
            version_number: 1,
            project_version_id: 51, evaluation_id: null,
            created_at: "2026-09-20T10:00:00.000Z",
            notes: null
          },
          {
            code: "needs_changes",
            label: "Precisa de alterações",
            version_number: 1,
            project_version_id: 51, evaluation_id: null,
            created_at: "2026-09-21T14:00:00.000Z",
            notes: "Complementar metodologia"
          }
        ],
        documents: [
          {
            id: 101,
            project_version_id: 51, delivery_number: 0, questionnaire_id: null,
            version_number: 1,
            document_type: "project_docx",
            original_filename: "projeto-v1.docx",
            created_at: "2026-09-20T10:00:00.000Z",
            download_url: "/api/admin/projects/42/documents/101/download"
          }
        ],
        evaluations: []
        }
      ],
      pagination: {
        page: 1,
        page_size: 20,
        total_items: 1,
        total_pages: 1
      }
    });
    expect(JSON.stringify(response.body)).not.toContain("storage_path");
    expect(JSON.stringify(response.body)).not.toContain("/segredo/interno");
  });

  it("retorna a decisão para perfis administrativos, mas não para o pesquisador", async () => {
    const record = projectRecord();
    record.versions[0].evaluations = [{
      id: 88,
      roundNumber: 1, deliveryNumber: 0, committeeMemberUserId: null,
      projectVersionId: 51,
      assignedToUserId: 31,
      assignedByUserId: 20,
      evaluatedByUserId: 31,
      status: "project_approved",
      justification: null,
      certificationDecision: null,
      certificationReason: null,
      evaluatedAt: new Date("2026-09-22T10:00:00.000Z"),
      createdAt: new Date("2026-09-22T10:00:00.000Z"),
      updatedAt: new Date("2026-09-22T10:00:00.000Z"),
      evaluatedBy: { id: 31, fullName: "Membro 31", email: "comite31@niar.local", role: "committee" }
    }];

    findUserById.mockResolvedValueOnce(authUser(20, "admin"));
    findAll.mockResolvedValueOnce({ items: [record], total: 1 });

    const adminResponse = await request(app)
      .get("/api/admin/projects")
      .set("Authorization", `Bearer ${tokenFor(20)}`);

    expect(adminResponse.body.items[0].evaluations).toEqual([{
      id: 88,
      project_version_id: 51, round_number: 1, delivery_number: 0, assigned_to_user_id: 31,
      version_number: 1,
      status: "project_approved",
      justification: null,
      certification_decision: null,
      certification_reason: null,
      evaluated_at: "2026-09-22T10:00:00.000Z",
      updated_at: "2026-09-22T10:00:00.000Z"
    }]);
    expect(adminResponse.body.items[0].evaluation_status).toBe("project_approved");

    findUserById.mockResolvedValueOnce(authUser(10, "researcher"));
    findAll.mockResolvedValueOnce({ items: [record], total: 1 });

    const researcherResponse = await request(app)
      .get("/api/admin/projects")
      .set("Authorization", `Bearer ${tokenFor(10)}`);

    expect(researcherResponse.body.items[0]).not.toHaveProperty("evaluations");
    expect(researcherResponse.body.items[0]).not.toHaveProperty("evaluation_status");
  });

  it("repassa o filtro derivado de avaliação", async () => {
    findUserById.mockResolvedValueOnce(authUser(30, "committee"));
    findAll.mockResolvedValueOnce({ items: [], total: 0 });

    const response = await request(app)
      .get("/api/admin/projects?evaluation_status=project_approved")
      .set("Authorization", `Bearer ${tokenFor(30)}`);

    expect(response.status).toBe(200);
    expect(findAll).toHaveBeenCalledWith(expect.objectContaining({ evaluationStatus: "project_approved" }));
  });

  it("repassa o papel do comitê para aplicar o escopo de projetos enviados", async () => {
    findUserById.mockResolvedValueOnce(authUser(40, "committee"));
    findAll.mockResolvedValueOnce({ items: [], total: 0 });

    const response = await request(app)
      .get("/api/admin/projects")
      .set("Authorization", "Bearer " + tokenFor(40));

    expect(response.status).toBe(200);
    expect(findAll).toHaveBeenCalledWith(
      expect.objectContaining({
        currentUserId: 40,
        currentUserRole: "committee"
      })
    );
  });

  it("limita filtros de documento da comissão aos tipos autorizados", async () => {
    findUserById.mockResolvedValueOnce(authUser(30, "committee"));

    const forbidden = await request(app)
      .get("/api/admin/projects?document_type=data_card")
      .set("Authorization", `Bearer ${tokenFor(30)}`);

    expect(forbidden.status).toBe(403);
    expect(findAll).not.toHaveBeenCalled();

    findUserById.mockResolvedValueOnce(authUser(30, "committee"));
    findAll.mockResolvedValueOnce({ items: [], total: 0 });

    const allowed = await request(app)
      .get("/api/admin/projects?has_document=true")
      .set("Authorization", `Bearer ${tokenFor(30)}`);

    expect(allowed.status).toBe(200);
    expect(findAll).toHaveBeenCalledWith(
      expect.objectContaining({ documentType: "project_docx", hasDocument: true })
    );
  });

  it("rejeita limites de paginação inseguros", async () => {
    findUserById.mockResolvedValueOnce(authUser(20, "admin"));
    const response = await request(app)
      .get("/api/admin/projects?page_size=101")
      .set("Authorization", `Bearer ${tokenFor(20)}`);
    expect(response.status).toBe(400);
    expect(findAll).not.toHaveBeenCalled();
  });
});

describe("GET /api/admin/projects/:projectId", () => {
  it("aplica o escopo do pesquisador também no acesso por URL", async () => {
    findUserById.mockResolvedValueOnce(authUser(10, "researcher"));
    findByProjectId.mockResolvedValueOnce(null);

    const response = await request(app)
      .get("/api/admin/projects/42")
      .set("Authorization", `Bearer ${tokenFor(10)}`);

    expect(response.status).toBe(404);
    expect(findByProjectId).toHaveBeenCalledWith(42, 10);
  });

  it("permite que comissão consulte o detalhe", async () => {
    findUserById.mockResolvedValueOnce(authUser(30, "committee"));
    findByProjectId.mockResolvedValueOnce(projectRecord());

    const response = await request(app)
      .get("/api/admin/projects/42")
      .set("Authorization", `Bearer ${tokenFor(30)}`);

    expect(response.status).toBe(200);
    expect(findByProjectId).toHaveBeenCalledWith(42, undefined);
  });
});

describe("GET /api/admin/projects/:projectId/documents/:documentId/download", () => {
  const record = (documentType: string): DownloadRecord => ({
    id: 101,
    documentType,
    originalFilename: "projeto-v1.docx",
    storagePath: downloadPath,
    projectVersion: { versionNumber: 1 }
  });

  it.each([
    ["researcher" as const, 10, 10],
    ["admin" as const, 20, undefined],
    ["committee" as const, 30, undefined]
  ])("permite DOCX para %s", async (role, userId, expectedOwnerScope) => {
    await writeFile(downloadPath, "conteúdo-docx");
    findUserById.mockResolvedValueOnce(authUser(userId, role));
    findDocument.mockResolvedValueOnce(record("project_docx"));

    const response = await request(app)
      .get("/api/admin/projects/42/documents/101/download")
      .set("Authorization", `Bearer ${tokenFor(userId)}`);

    expect(response.status).toBe(200);
    expect(response.headers["content-disposition"]).toContain("projeto-v1.docx");
    expect(findDocument).toHaveBeenCalledWith(42, 101, expectedOwnerScope);
  });

  it("permite tipo adicional para admin", async () => {
    await writeFile(downloadPath, "data-card");
    findUserById.mockResolvedValueOnce(authUser(20, "admin"));
    findDocument.mockResolvedValueOnce(record("data_card"));

    const response = await request(app)
      .get("/api/admin/projects/42/documents/101/download")
      .set("Authorization", `Bearer ${tokenFor(20)}`);

    expect(response.status).toBe(200);
  });

  it.each(["researcher", "committee"] as const)("bloqueia tipo futuro para %s", async (role) => {
    const userId = role === "researcher" ? 10 : 30;
    findUserById.mockResolvedValueOnce(authUser(userId, role));
    findDocument.mockResolvedValueOnce(record("data_card"));

    const response = await request(app)
      .get("/api/admin/projects/42/documents/101/download")
      .set("Authorization", `Bearer ${tokenFor(userId)}`);

    expect(response.status).toBe(403);
  });

  it("não revela documento de outro pesquisador", async () => {
    findUserById.mockResolvedValueOnce(authUser(10, "researcher"));
    findDocument.mockResolvedValueOnce(null);

    const response = await request(app)
      .get("/api/admin/projects/99/documents/101/download")
      .set("Authorization", `Bearer ${tokenFor(10)}`);

    expect(response.status).toBe(404);
    expect(findDocument).toHaveBeenCalledWith(99, 101, 10);
  });

  it("não baixa arquivos fora do diretório de exports", async () => {
    findUserById.mockResolvedValueOnce(authUser(20, "admin"));
    findDocument.mockResolvedValueOnce({ ...record("data_card"), storagePath: "/etc/passwd" });

    const response = await request(app)
      .get("/api/admin/projects/42/documents/101/download")
      .set("Authorization", `Bearer ${tokenFor(20)}`);

    expect(response.status).toBe(404);
  });
});


describe("GET /api/admin/projects/:projectId/documents/download-zip", () => {
  const url = "/api/admin/projects/42/documents/download-zip";
  const selectedProject = (): ProjectRecord => {
    const project = projectRecord();
    const version = project.versions[0];
    const document = version.documents[0];
    version.documents = [
      { ...document, id: 101, documentType: "project_docx", storagePath: downloadPath, originalFilename: "projeto.docx" },
      { ...document, id: 102, documentType: "data_clean_script", storagePath: `${downloadPath}.py`, originalFilename: "data_clean.py" },
      { ...document, id: 103, documentType: "private_note", storagePath: downloadPath, originalFilename: "interno.txt" }
    ];
    return project;
  };
  it("exige autenticação", async () => {
    expect((await request(app).get(`${url}?document_ids=101`)).status).toBe(401);
  });
  it.each(["", "?document_ids=", "?document_ids=101,101", "?document_ids=0", "?document_ids=abc", "?document_ids=101&document_ids=102"])("rejeita seleção inválida: %s", async (query) => {
    findUserById.mockResolvedValueOnce(authUser(20, "admin"));
    expect((await request(app).get(url + query).set("Authorization", `Bearer ${tokenFor(20)}`)).status).toBe(400);
    expect(findByProjectId).not.toHaveBeenCalled();
  });
  it.each([
    ["researcher" as const, 10, 10], ["admin" as const, 20, undefined], ["committee" as const, 30, undefined]
  ])("gera ZIP somente com os IDs selecionados para %s", async (role, id, scope) => {
    await writeFile(downloadPath, "documento");
    await writeFile(`${downloadPath}.py`, "print('ok')");
    findUserById.mockResolvedValueOnce(authUser(id, role));
    findByProjectId.mockResolvedValueOnce(selectedProject());
    const response = await request(app).get(`${url}?document_ids=101,102`).responseType("arraybuffer").set("Authorization", `Bearer ${tokenFor(id)}`);
    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toContain("application/zip");
    expect(response.headers["content-disposition"]).toContain("projeto-42-documentos.zip");
    const entries = unzipSync(new Uint8Array(response.body));
    expect(Object.keys(entries)).toEqual([
      "versao-1/entrega-0/documento-101-projeto.docx", "versao-1/entrega-0/documento-102-data_clean.py"
    ]);
    expect(strFromU8(entries[Object.keys(entries)[0]])).toBe("documento");
    expect(strFromU8(entries[Object.keys(entries)[1]])).toBe("print('ok')");
    expect(findByProjectId).toHaveBeenCalledWith(42, scope);
    expect(findDocument).not.toHaveBeenCalled();
  });
  it("rejeita um projeto de outro pesquisador", async () => {
    findUserById.mockResolvedValueOnce(authUser(10, "researcher"));
    findByProjectId.mockResolvedValueOnce(null);
    expect((await request(app).get(`${url}?document_ids=101`).set("Authorization", `Bearer ${tokenFor(10)}`)).status).toBe(404);
    expect(findByProjectId).toHaveBeenCalledWith(42, 10);
  });
  it("rejeita todos se algum ID não pertencer ao projeto", async () => {
    findUserById.mockResolvedValueOnce(authUser(20, "admin"));
    findByProjectId.mockResolvedValueOnce(selectedProject());
    expect((await request(app).get(`${url}?document_ids=101,999`).set("Authorization", `Bearer ${tokenFor(20)}`)).status).toBe(404);
  });
  it("não permite incluir um tipo privado no ZIP do pesquisador", async () => {
    findUserById.mockResolvedValueOnce(authUser(10, "researcher"));
    findByProjectId.mockResolvedValueOnce(selectedProject());
    expect((await request(app).get(`${url}?document_ids=101,103`).set("Authorization", `Bearer ${tokenFor(10)}`)).status).toBe(403);
  });
  it("continua bloqueando arquivos fora do diretório de exports", async () => {
    const project = selectedProject();
    project.versions[0].documents[0].storagePath = "/etc/passwd";
    findUserById.mockResolvedValueOnce(authUser(20, "admin"));
    findByProjectId.mockResolvedValueOnce(project);
    expect((await request(app).get(`${url}?document_ids=101`).set("Authorization", `Bearer ${tokenFor(20)}`)).status).toBe(404);
  });
  it("distingue arquivos com o mesmo nome em versões e entregas diferentes", async () => {
    await writeFile(downloadPath, "documento");
    const project = selectedProject();
    const previous = project.versions[0];
    project.versions.push({ ...previous, id: 12, versionNumber: 2, documents: [{ ...previous.documents[0], id: 201, deliveryNumber: 1 }] });
    findUserById.mockResolvedValueOnce(authUser(20, "admin"));
    findByProjectId.mockResolvedValueOnce(project);
    const response = await request(app).get(`${url}?document_ids=101,201`).responseType("arraybuffer").set("Authorization", `Bearer ${tokenFor(20)}`);
    expect(Object.keys(unzipSync(new Uint8Array(response.body)))).toEqual([
      "versao-1/entrega-0/documento-101-projeto.docx", "versao-2/entrega-1/documento-201-projeto.docx"
    ]);
  });
});
