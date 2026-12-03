import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ListText } from "./ListText";

afterEach(cleanup);

describe("ListText", () => {
  it("renderiza os pares de detalhe", () => {
    render(<ListText items={[{ label: "Status", value: "Em análise" }]} />);
    expect(screen.getByRole("list", { name: "Detalhes" })).toBeInTheDocument();
    expect(screen.getByText("Status")).toBeInTheDocument();
    expect(screen.getByText("Em análise")).toBeInTheDocument();
  });
});

describe("ListText com textos longos", () => {
  it.each(["stacked", "inline"] as const)("preserva o conteúdo e as quebras no layout %s", (layout) => {
    const value = "Primeira linha\nSegunda linha " + "palavra".repeat(40);
    render(<ListText layout={layout} dividers items={[{ label: "Orientação", value }]} />);
    const text = screen.getByText((_, element) => element?.textContent === value && element.tagName === "P");
    expect(text).toHaveStyle({ overflowWrap: "anywhere", whiteSpace: "pre-wrap" });
    expect(screen.getByText("Orientação")).toHaveStyle({ overflowWrap: "anywhere", whiteSpace: "pre-wrap" });
  });
});
