import { useState } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { niar } from "../../tokens";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Stepper, type StepperProps } from "./Stepper";

const meta = {
  title: "Componentes/Stepper",
  component: Stepper,
  args: {
    steps: ["Dados", "Revisão", "Envio"],
    activeStep: 1,
    orientation: "horizontal",
    variant: "default",
  },
  argTypes: {
    steps: {
      control: "object",
      description: "Etapas em texto ou objetos com label e description.",
      table: { category: "PROPS" },
    },
    variant: {
      control: "select",
      options: ["default", "clickable"],
      description: "Indicador padrão ou navegação clicável, em ambas as orientações.",
      table: { category: "PROPS", defaultValue: { summary: "default" } },
    },
    "aria-label": {
      control: "text",
      description: "Nome acessível para identificar o conjunto de etapas.",
      table: { category: "ACCESSIBILITY" },
    },
    onStepChange: {
      control: false,
      description: "Recebe o índice selecionado. A aplicação atualiza activeStep e controla a conclusão.",
      table: { category: "EVENTS", type: { summary: "(step: number) => void" } },
    },
    activeStep: {
      control: "number",
      description: "Índice da etapa ativa.",
      table: { category: "PROPS", defaultValue: { summary: "0" } },
    },
    orientation: {
      control: "select",
      options: ["horizontal", "vertical"],
      description: "Direção visual das etapas.",
      table: { category: "PROPS", defaultValue: { summary: "horizontal" } },
    },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Indicador de progresso por etapas, horizontal ou vertical, com descrições opcionais.",
      },
      source: {
        code: '<Stepper steps={["Dados", "Revisão", "Envio"]} activeStep={1} />',
      },
    },
  },
} satisfies Meta<typeof Stepper>;

export default meta;
type Story = StoryObj<typeof meta>;
export const Playground: Story = {
  parameters: {
    docs: {
      canvas: { sourceState: "shown" },
      description: { story: "Configure orientação, etapa ativa e conteúdo." },
    },
  },
};
export const Horizontal: Story = {
  args: {
    orientation: "horizontal",
    steps: [
      { label: "Dados", description: "Preencha o projeto" },
      { label: "Revisão", description: "Confira as informações" },
      { label: "Envio", description: "Encaminhe à comissão" },
    ],
  },
  parameters: {
    controls: { disable: true },
    docs: {
      canvas: { sourceState: "shown" },
      description: {
        story: "Stepper horizontal com labels e descrições opcionais.",
      },
      source: {
        code: '<Stepper orientation="horizontal" steps={[{ label: "Dados", description: "Preencha o projeto" }, { label: "Revisão", description: "Confira as informações" }, { label: "Envio", description: "Encaminhe à comissão" }]} />',
      },
    },
  },
};
export const Vertical: Story = {
  args: {
    orientation: "vertical",
    steps: [
      { label: "Dados", description: "Preencha o projeto" },
      { label: "Revisão", description: "Confira as informações" },
      { label: "Envio", description: "Encaminhe à comissão" },
    ],
  },
  parameters: {
    controls: { disable: true },
    docs: {
      canvas: { sourceState: "shown" },
      description: {
        story: "Stepper vertical com descrição dentro de cada etapa.",
      },
      source: {
        code: '<Stepper orientation="vertical" steps={[{ label: "Dados", description: "Preencha o projeto" }, { label: "Revisão", description: "Confira as informações" }, { label: "Envio", description: "Encaminhe à comissão" }]} />',
      },
    },
  },
};

function ClickableExample({ orientation }: Pick<StepperProps, "orientation">) {
  const [activeStep, setActiveStep] = useState(1);
  const prefix = `stepper-demo-${orientation}`;
  const steps = [
    { label: "Dados", description: "Preencha o projeto", completed: true, controls: `${prefix}-0` },
    { label: "Revisão", description: "Confira os dados", controls: `${prefix}-1` },
    { label: "Envio", description: "Indisponível", disabled: true, controls: `${prefix}-2` },
  ];
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography component="h3" variant="subtitle1" sx={{ mb: niar.spacing.md }}>
        {orientation === "horizontal" ? "Horizontal" : "Vertical"}
      </Typography>
      <Stepper variant="clickable" orientation={orientation} steps={steps} activeStep={activeStep} onStepChange={setActiveStep} aria-label={`Etapas do projeto: ${orientation}`} />
      {steps.map((step, index) => (
        <Box key={step.controls} id={step.controls} role="tabpanel" aria-label={step.label} hidden={index !== activeStep} sx={{ mt: niar.spacing.md }}>
          <Typography variant="body2">Etapa selecionada: {step.label}</Typography>
        </Box>
      ))}
    </Box>
  );
}

export const Clickable: Story = {
  name: "Clicável",
  render: () => (
    <Box sx={{ display: "flex", flexDirection: "column", gap: niar.spacing["2xl"], width: "100%", maxWidth: 720 }}>
      <ClickableExample orientation="horizontal" />
      <ClickableExample orientation="vertical" />
    </Box>
  ),
  parameters: {
    controls: { disable: true },
    docs: {
      canvas: { sourceState: "shown" },
      description: { story: "Exemplos compactos com seleção independente, descrições, uma etapa concluída e outra desabilitada. Clique em Dados/Revisão ou use o teclado para navegar." },
      source: { code: `<Stepper variant="clickable" orientation="horizontal" steps={steps} activeStep={activeStep} onStepChange={setActiveStep} />
<Stepper variant="clickable" orientation="vertical" steps={steps} activeStep={activeStep} onStepChange={setActiveStep} />` },
    },
  },
};
