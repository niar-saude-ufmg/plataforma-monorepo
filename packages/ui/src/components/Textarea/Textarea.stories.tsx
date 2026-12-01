import Box from "@mui/material/Box";
import { niar } from "../../tokens";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Textarea } from "./Textarea";

const meta = {
  title: "Componentes/Textarea",
  component: Textarea,
  args: { label: "Descrição do projeto", fullWidth: true, mode: "text" },
  argTypes: {
    mode: {
      control: "select",
      options: ["text", "code"],
      description: "Texto comum ou código monoespaçado, sem correção automática.",
      table: { category: "PROPS", defaultValue: { summary: "text" } },
    },
    label: {
      control: "text",
      description: "Rótulo visível do campo.",
      table: { category: "PROPS" },
    },
    fullWidth: {
      control: "boolean",
      description: "Ocupa toda a largura disponível.",
      table: { category: "PROPS", defaultValue: { summary: "false" } },
    },
    minRows: {
      control: "number",
      description: "Quantidade mínima de linhas exibidas.",
      table: { category: "PROPS", defaultValue: { summary: "4" } },
    },
    error: {
      control: "boolean",
      description: "Indica que o valor precisa de correção.",
      table: { category: "PROPS" },
    },
    helperText: {
      control: "text",
      description: "Mensagem auxiliar ou de validação.",
      table: { category: "PROPS" },
    },
    disabled: {
      control: "boolean",
      description: "Impede edição e interação.",
      table: { category: "PROPS" },
    },
    onChange: {
      action: "changed",
      description: "Callback do MUI ao alterar o texto.",
      table: { category: "EVENTS" },
    },
    onFocus: {
      action: "focused",
      description: "Callback executado ao receber foco.",
      table: { category: "EVENTS" },
    },
    onBlur: {
      action: "blurred",
      description: "Callback executado ao perder foco.",
      table: { category: "EVENTS" },
    },
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 480 }}>
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component: "Campo multiline outlined para textos longos.",
      },
      source: { code: '<Textarea label="Descrição do projeto" />' },
    },
  },
} satisfies Meta<typeof Textarea>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Playground: Story = {
  parameters: {
    docs: {
      canvas: { sourceState: "shown" },
      description: {
        story: "Configure o rótulo, estado e mensagens do campo.",
      },
    },
  },
};
export const Error: Story = {
  args: { error: true, helperText: "Informe a descrição." },
  parameters: {
    controls: { disable: true },
    docs: {
      canvas: { sourceState: "shown" },
      description: { story: "Campo com mensagem de validação." },
      source: {
        code: '<Textarea label="Descrição do projeto" error helperText="Informe a descrição." />',
      },
    },
  },
};
export const Disabled: Story = {
  args: { disabled: true },
  parameters: {
    controls: { disable: true },
    docs: {
      canvas: { sourceState: "shown" },
      description: { story: "Campo indisponível para edição." },
      source: { code: '<Textarea label="Descrição do projeto" disabled />' },
    },
  },
};

const pythonExample = 'def hello():\n    print("Hello, world!")\n\nhello()';

export const Code: Story = {
  name: "Código",
  args: { mode: "code", label: "hello.py", defaultValue: pythonExample, helperText: "Você pode editar o código Python." },
  decorators: [],
  render: (args) => (
    <Box sx={{ display: "flex", flexDirection: "column", gap: niar.spacing.xl, width: "100%", maxWidth: 720 }}>
      <Textarea {...args} />
      <Textarea mode="code" label="Código com erro" defaultValue={'print("Hello, world!"'} error helperText="Feche o parêntese antes de executar." fullWidth />
      <Textarea mode="code" label="Código desabilitado" defaultValue={pythonExample} disabled fullWidth />
      <Textarea mode="code" label="Código somente leitura" defaultValue={pythonExample} slotProps={{ htmlInput: { readOnly: true } }} helperText="O código pode ser selecionado e copiado." fullWidth />
    </Box>
  ),
  parameters: {
    controls: { disable: true },
    docs: {
      canvas: { sourceState: "shown" },
      description: { story: "Código Python curto nos estados editável, erro, desabilitado e somente leitura. Clique no primeiro campo para conferir o foco. O erro é ilustrativo; o componente não executa nem valida Python." },
      source: { code: `<Textarea mode="code" label="hello.py" defaultValue={'def hello():\\n    print("Hello, world!")\\n\\nhello()'} fullWidth />` },
    },
  },
};
