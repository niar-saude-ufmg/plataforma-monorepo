import "@testing-library/jest-dom/vitest";
import { createRef, type ChangeEvent } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Textarea } from "./Textarea";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
const script = 'def hello():\n    print("Hello, world!")\n\nhello()';

describe("Textarea", () => {
  it("mantém o modo texto padrão e as propriedades nativas", () => {
    render(<Textarea label="Descrição" defaultValue="Meu projeto" slotProps={{ htmlInput: { spellCheck: true } }} />);
    expect(screen.getByRole("textbox", { name: "Descrição" })).toHaveValue("Meu projeto");
    expect(screen.getByRole("textbox")).toHaveAttribute("spellcheck", "true");
    expect(screen.getByRole("textbox")).not.toHaveAttribute("mode");
  });

  it("preserva espaços, indentação e quebras de linha no código", () => {
    const onChange = vi.fn((event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => event.target.value);
    const inputRef = createRef<HTMLTextAreaElement>();
    const { rerender } = render(<Textarea mode="code" label="hello.py" value={script} onChange={onChange} inputRef={inputRef} />);
    const input = screen.getByRole("textbox", { name: "hello.py" });
    expect(input).toHaveValue(script);
    expect(inputRef.current).toBe(input);
    expect(input).toHaveAttribute("spellcheck", "false");
    expect(input).toHaveAttribute("autocorrect", "off");
    expect(input).toHaveAttribute("autocapitalize", "off");
    expect(input).not.toHaveAttribute("mode");
    const next = script + '\nprint("Fim")';
    fireEvent.change(input, { target: { value: next } });
    expect(onChange).toHaveBeenCalledOnce();
    expect(onChange).toHaveReturnedWith(next);
    rerender(<Textarea mode="code" label="hello.py" value={next} onChange={onChange} inputRef={inputRef} />);
    expect(input).toHaveValue(next);
  });

  it("preserva slotProps em objeto e em função, incluindo somente leitura", () => {
    const { rerender } = render(<Textarea mode="code" label="Código" defaultValue={script} slotProps={{ htmlInput: { readOnly: true, 'aria-label': 'Script Python' } }} />);
    expect(screen.getByRole("textbox", { name: "Script Python" })).toHaveAttribute("readonly");
    rerender(<Textarea mode="code" label="Código" defaultValue={script} slotProps={{ htmlInput: () => ({ readOnly: true, 'aria-label': 'Script atualizado' }) }} />);
    expect(screen.getByRole("textbox", { name: "Script atualizado" })).toHaveAttribute("readonly");
    expect(screen.getByRole("textbox")).toHaveAttribute("spellcheck", "false");
  });

  it("mantém erro acessível e estado desabilitado no modo código", () => {
    render(<Textarea mode="code" label="Script" error disabled helperText="Corrija a sintaxe." />);
    const input = screen.getByRole("textbox", { name: "Script" });
    expect(input).toBeDisabled();
    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription("Corrija a sintaxe.");
  });

  it("respeita a altura configurada por linhas", () => {
    // JSDOM não mede linhas. Simula uma linha de 18 px para verificar a altura calculada pelo MUI.
    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(18);
    const { rerender } = render(<Textarea mode="code" label="Script" minRows={6} />);
    expect(screen.getByRole("textbox")).toHaveStyle({ height: "108px" });
    rerender(<Textarea mode="code" label="Script" rows={8} />);
    expect(screen.getByRole("textbox")).toHaveStyle({ height: "144px" });
  });
});
