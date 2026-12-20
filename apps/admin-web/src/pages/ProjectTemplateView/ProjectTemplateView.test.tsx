import { describe, it, vi, beforeEach, afterEach, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Route, Routes, Outlet } from "react-router-dom";
import { ProjectTemplateView } from "./ProjectTemplateView";
import * as hooks from "../../store/hooks";

vi.mock("../../components/ProjectTemplatePreview", () => ({
  ProjectTemplatePreview: ({ template, children }: any) => (
    <div data-testid="template-preview">
      <span>{template.name}</span>
      {children}
    </div>
  ),
}));

const mockDispatch = vi.fn();
vi.spyOn(hooks, "useAppDispatch").mockReturnValue(mockDispatch);

function setupRedux(detail: any, template: any) {
  vi.spyOn(hooks, "useAppSelector").mockImplementation((selector: any) => {
    if (selector.name.includes("Detail")) return detail;
    if (selector.name.includes("Selected")) return template;
    return undefined;
  });
}

describe("ProjectTemplateView", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("renderiza o template corretamente (caminho feliz)", () => {
    const template = {
      name: "Template A",
      templateKey: "key-a",
      version: 1,
      isActive: true,
      publishedAt: "2023-01-01",
      definitionJson: "{}",
    };
    setupRedux({ status: "succeeded" }, template);

    render(
      <MemoryRouter initialEntries={["/admin/role/configuracoes/templates-projeto/visualizar/1"]}>
        <Routes>
          <Route path="/admin/role/configuracoes/templates-projeto/visualizar/:id" element={<ProjectTemplateView />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByTestId("template-preview")).toHaveTextContent("Template A");
    expect(screen.getByRole("button", { name: /voltar/i })).toBeInTheDocument();
  });

  it("não mistura templates: só renderiza o selecionado", () => {
    const templateA = {
      name: "Template A",
      templateKey: "key-a",
      version: 1,
      isActive: true,
      publishedAt: "2023-01-01",
      definitionJson: "{}",
    };
    const templateB = {
      name: "Template B",
      templateKey: "key-b",
      version: 2,
      isActive: false,
      publishedAt: "2023-02-01",
      definitionJson: "{}",
    };
    setupRedux({ status: "succeeded" }, templateA);

    render(
      <MemoryRouter initialEntries={["/admin/role/configuracoes/templates-projeto/visualizar/1"]}>
        <Routes>
          <Route path="/admin/role/configuracoes/templates-projeto/visualizar/:id" element={<ProjectTemplateView />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByTestId("template-preview")).toHaveTextContent("Template A");
    expect(screen.queryByText("Template B")).not.toBeInTheDocument();
  });

  it("navega para o index ao clicar em Voltar", async () => {
    const template = {
      name: "Template A",
      templateKey: "key-a",
      version: 1,
      isActive: true,
      publishedAt: "2023-01-01",
      definitionJson: "{}",
    };
    setupRedux({ status: "succeeded" }, template);

    const TestWrapper = () => (
      <MemoryRouter initialEntries={["/admin/role/configuracoes/templates-projeto/visualizar/1"]}>
        <Routes>
          <Route path="/admin/role/configuracoes/templates-projeto" element={<Outlet />}>
            <Route path="visualizar/:id" element={<ProjectTemplateView />} />
            <Route index element={<div>Index de Templates</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    render(<TestWrapper />);
    fireEvent.click(screen.getByRole("button", { name: /voltar/i }));
    expect(await screen.findByText("Index de Templates")).toBeInTheDocument();
  });


  it("exibe Skeleton enquanto carrega", () => {
    setupRedux({ status: "pending" }, null);

    render(
      <MemoryRouter>
        <ProjectTemplateView />
      </MemoryRouter>
    );
    expect(screen.getByLabelText(/carregando o template/i)).toBeInTheDocument();
  });

  it("exibe EmptyState em caso de erro", () => {
    setupRedux({ status: "failed", error: { message: "Erro de teste" } }, null);

    render(
      <MemoryRouter>
        <ProjectTemplateView />
      </MemoryRouter>
    );
    expect(screen.getByText(/erro ao carregar o template/i)).toBeInTheDocument();
    expect(screen.getByText(/erro de teste/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /tentar novamente/i })).toBeInTheDocument();
  });
});
