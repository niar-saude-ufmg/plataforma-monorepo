import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Stepper } from "./Stepper";

afterEach(cleanup);

describe("Stepper", () => {
  it("preserva o indicador padrão sem botões de navegação", () => {
    render(<Stepper steps={["Dados", "Revisão"]} />);
    expect(screen.getByText("Dados")).toBeVisible();
    expect(screen.getByText("Revisão")).toBeVisible();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it.each(["horizontal", "vertical"] as const)("permite selecionar etapas na orientação %s, sem alterar o estado controlado", (orientation) => {
    const onStepChange = vi.fn();
    const steps = [
      { label: "Dados", description: "Preencha o projeto", controls: "dados" },
      { label: "Revisão", description: "Confira os dados", controls: "revisao" },
    ];
    const { rerender } = render(<Stepper variant="clickable" orientation={orientation} steps={steps} activeStep={0} onStepChange={onStepChange} />);
    const next = screen.getByRole("tab", { name: /Revisão/ });
    expect(screen.getByText("Confira os dados")).toBeVisible();
    expect(next).toHaveAttribute("aria-controls", "revisao");
    expect(next).not.toHaveAttribute("aria-current");
    fireEvent.click(next);
    expect(onStepChange).toHaveBeenCalledWith(1);
    expect(next).not.toHaveAttribute("aria-current");
    rerender(<Stepper variant="clickable" orientation={orientation} steps={steps} activeStep={1} onStepChange={onStepChange} />);
    expect(next).toHaveAttribute("aria-current", "step");
  });

  it.each([
    ["horizontal", "ArrowRight"],
    ["vertical", "ArrowDown"],
  ] as const)("move o foco pelo teclado na orientação %s e ignora etapas desabilitadas", (orientation, key) => {
    render(<Stepper variant="clickable" orientation={orientation} steps={["Dados", { label: "Bloqueada", disabled: true }, "Revisão"]} />);
    const first = screen.getByRole("tab", { name: /Dados/ });
    act(() => first.focus());
    fireEvent.keyDown(first, { key });
    expect(screen.getByRole("tab", { name: /Revisão/ })).toHaveFocus();
  });

  it("não conclui etapas anteriores implicitamente nem bloqueia etapas posteriores", () => {
    const { container } = render(<Stepper variant="clickable" activeStep={1} steps={["Dados", "Revisão", "Envio"]} />);
    expect(container.querySelectorAll(".MuiStep-root.Mui-completed")).toHaveLength(0);
    expect(screen.getByRole("tab", { name: /Envio/ })).toBeEnabled();
  });

  it("respeita conclusão explícita e bloqueia a seleção de etapas desabilitadas", () => {
    const onStepChange = vi.fn();
    const { container } = render(<Stepper variant="clickable" steps={[{ label: "Dados", completed: true }, { label: "Envio", disabled: true }]} onStepChange={onStepChange} />);
    expect(container.querySelectorAll(".MuiStep-root.Mui-completed")).toHaveLength(1);
    const disabled = screen.getByRole("tab", { name: /Envio/ });
    expect(disabled).toBeDisabled();
    fireEvent.click(disabled);
    expect(onStepChange).not.toHaveBeenCalled();
    expect(screen.getByRole("tab", { name: /Dados/ })).toHaveAttribute("type", "button");
  });
});
