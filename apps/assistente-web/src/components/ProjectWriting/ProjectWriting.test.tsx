import { useState } from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NiarProvider } from '@niar/ui';
import type { ChatMessage } from '@niar/ui';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProjectWriting } from './ProjectWriting';
import { PROJECT_WRITING_TEXTS } from '../../pages/Project/Project.steps';
import type {
  DraftPreview,
  ProjectWritingProps,
  WritingChats,
  WritingPreview,
} from './ProjectWriting.types';
import type { ProjectSectionDraft } from '../../types/assistant.types';

vi.mock('@niar/ui', () => ({
  NiarProvider: ({ children }: any) => <>{children}</>,
  Alert: ({ children, severity }: any) => (
    <div role="alert" data-severity={severity}>{children}</div>
  ),
  Button: ({ children, onClick, disabled }: any) => (
    <button onClick={onClick} disabled={disabled}>{children}</button>
  ),
  Stepper: ({ steps, activeStep, onStepChange }: any) => (
    <div>
      {steps.map((step: any, index: number) => {
        const label = typeof step === 'string' ? step : step.label;
        return (
          <button
            key={label}
            onClick={() => onStepChange(index)}
            aria-current={index === activeStep}
          >
            {label}
          </button>
        );
      })}
    </div>
  ),
  Chat: ({ title, subtitle, messages = [], onSend }: any) => (
    <section aria-label={title}>
      <h2>{title}</h2>
      <p>{subtitle}</p>
      <ul>
        {messages.map((message: ChatMessage) => (
          <li key={message.id}>{message.content}</li>
        ))}
      </ul>
      <button onClick={() => onSend?.('mensagem de teste')}>Enviar</button>
    </section>
  ),
  Textarea: ({ label, value, onChange, disabled }: any) => (
    <textarea
      aria-label={label}
      value={value}
      onChange={onChange}
      disabled={disabled}
    />
  ),
}));

vi.mock('../SectionDraftDialog', () => ({
  SectionDraftDialog: ({
    open,
    sectionLabel,
    initialContent,
    onApply,
    onCancel,
  }: any) =>
    open ? (
      <div role="dialog" aria-label="Revisar texto gerado">
        <p>Seção: {sectionLabel}</p>
        <textarea aria-label="Texto gerado" defaultValue={initialContent} />
        <button onClick={() => onApply('texto editado')}>Aplicar à seção</button>
        <button onClick={onCancel}>Cancelar</button>
      </div>
    ) : null,
}));

const defaultPreview: WritingPreview = {
  sections: [
    { key: 'background', label: 'Contexto', guidance: ['Orientação 1'], required: true },
    { key: 'objectives', label: 'Objetivos', guidance: ['Orientação 2'], required: true },
  ],
  activeSectionKey: 'background',
  values: {},
};

const defaultChats: WritingChats = { sections: {}, general: [] };

const buildProps = (
  overrides: Partial<ProjectWritingProps> = {},
): ProjectWritingProps => ({
  texts: PROJECT_WRITING_TEXTS,
  preview: defaultPreview,
  chats: defaultChats,
  generalChatOpen: false,
  onMinimizeGeneralChat: vi.fn(),
  onRestoreGeneralChat: vi.fn(),
  generating: {},
  draftPreview: null,
  onDismissDraftPreview: vi.fn(),
  onSelectSection: vi.fn(),
  onChangeSection: vi.fn(),
  onSendSectionMessage: vi.fn().mockResolvedValue({
    id: '1',
    role: 'assistant',
    content: 'ok',
    created_at: '',
  }),
  onSectionMessagesChange: vi.fn(),
  onSendGeneralMessage: vi.fn().mockResolvedValue({
    id: '2',
    role: 'assistant',
    content: 'ok',
    created_at: '',
  }),
  onGeneralMessagesChange: vi.fn(),
  onGenerateSectionDraft: vi.fn().mockResolvedValue(undefined),
  ...overrides,
});

type HarnessProps = {
  initialPreview?: WritingPreview;
  initialChats?: WritingChats;
  onSelectSection?: ProjectWritingProps['onSelectSection'];
  onChangeSection?: ProjectWritingProps['onChangeSection'];
  onGenerateSectionDraft?: (key: string) => Promise<ProjectSectionDraft>;
};

function ProjectWritingHarness({
  initialPreview,
  initialChats,
  onSelectSection,
  onChangeSection,
  onGenerateSectionDraft,
}: HarnessProps) {
  const [preview, setPreview] = useState<WritingPreview>(
    initialPreview ?? defaultPreview,
  );
  const [chats, setChats] = useState<WritingChats>(
    initialChats ?? defaultChats,
  );

  const handleSelectSection = (key: string) => {
    onSelectSection?.(key);
    setPreview((current) => ({ ...current, activeSectionKey: key }));
  };

  const handleChangeSection = (key: string, value: string) => {
    onChangeSection?.(key, value);
    setPreview((current) => ({
      ...current,
      values: { ...current.values, [key]: value },
    }));
  };

  const handleSectionMessagesChange = (
    sectionKey: string,
    messages: ChatMessage[],
  ) => {
    setChats((current) => ({
      ...current,
      sections: { ...current.sections, [sectionKey]: messages },
    }));
  };

  const [generating, setGenerating] = useState<Record<string, boolean>>({});
  const [draftPreview, setDraftPreview] = useState<DraftPreview>(null);
  const generateDraft = async (sectionKey: string, sectionLabel: string) => {
    setGenerating((current) => ({ ...current, [sectionKey]: true }));
    try {
      const result = await (onGenerateSectionDraft ?? (async () => ({
        content: 'texto gerado',
        complete: true,
        missing: [],
      })))(sectionKey);
      setDraftPreview({ sectionKey, sectionLabel, ...result });
    } catch {
      // O erro da API é apresentado pela página, fora deste componente dumb.
    } finally {
      setGenerating((current) => ({ ...current, [sectionKey]: false }));
    }
  };
  const props = buildProps({
    preview,
    chats,
    onSelectSection: handleSelectSection,
    onChangeSection: handleChangeSection,
    onSectionMessagesChange: handleSectionMessagesChange,
    generating,
    draftPreview,
    onDismissDraftPreview: () => setDraftPreview(null),
    onGenerateSectionDraft: generateDraft,
  });

  return <ProjectWriting {...props} />;
}

function renderProjectWriting(props: HarnessProps = {}) {
  return render(
    <NiarProvider>
      <ProjectWritingHarness {...props} />
    </NiarProvider>,
  );
}

afterEach(() => {
  vi.clearAllMocks();
});

describe('ProjectWriting', () => {
  describe('navegação entre seções', () => {
    it('troca a seção ativa ao clicar no Stepper', async () => {
      const onSelectSection = vi.fn();
      renderProjectWriting({ onSelectSection });

      expect(screen.getByRole('heading', { name: 'Contexto' })).toBeInTheDocument();
      expect(screen.getByText('Seção 1 de 2')).toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', { name: 'Objetivos' }));

      expect(onSelectSection).toHaveBeenCalledWith('objectives');
      expect(screen.getByRole('heading', { name: 'Objetivos' })).toBeInTheDocument();
      expect(screen.getByText('Seção 2 de 2')).toBeInTheDocument();
    });

    it('preserva o texto ao trocar de seção', async () => {
      renderProjectWriting({
        initialPreview: {
          ...defaultPreview,
          values: { background: 'Texto inicial' },
        },
      });

      const editor = screen.getByRole('textbox', {
        name: 'Escreva ou edite esta seção',
      });
      expect(editor).toHaveValue('Texto inicial');

      await userEvent.clear(editor);
      await userEvent.type(editor, 'Texto editado');

      await userEvent.click(screen.getByRole('button', { name: 'Objetivos' }));
      await userEvent.click(screen.getByRole('button', { name: 'Contexto' }));

      expect(
        screen.getByRole('textbox', { name: 'Escreva ou edite esta seção' }),
      ).toHaveValue('Texto editado');
    });
  });

  describe('editor de seção', () => {
    it('exibe o valor atual da seção selecionada', async () => {
      renderProjectWriting({
        initialPreview: {
          ...defaultPreview,
          values: {
            background: 'Texto de contexto',
            objectives: 'Texto de objetivos',
          },
        },
      });

      expect(
        screen.getByRole('textbox', { name: 'Escreva ou edite esta seção' }),
      ).toHaveValue('Texto de contexto');

      await userEvent.click(screen.getByRole('button', { name: 'Objetivos' }));

      expect(
        screen.getByRole('textbox', { name: 'Escreva ou edite esta seção' }),
      ).toHaveValue('Texto de objetivos');
    });

    it('chama onChangeSection ao digitar', async () => {
      const onChangeSection = vi.fn();
      renderProjectWriting({ onChangeSection });

      await userEvent.type(
        screen.getByRole('textbox', { name: 'Escreva ou edite esta seção' }),
        'abc',
      );

      expect(onChangeSection).toHaveBeenLastCalledWith('background', 'abc');
    });
  });

  describe('geração de sugestão', () => {
    it('gera uma sugestão para cada seção selecionada', async () => {
      const onGenerateSectionDraft = vi.fn().mockResolvedValue({
        content: 'texto gerado',
        complete: true,
        missing: [],
      });
      renderProjectWriting({ onGenerateSectionDraft });

      await userEvent.click(screen.getByRole('button', { name: 'Gerar sugestão de texto' }));
      const firstDialog = await screen.findByRole('dialog', { name: 'Revisar texto gerado' });
      expect(within(firstDialog).getByText('Seção: Contexto')).toBeInTheDocument();
      await userEvent.click(within(firstDialog).getByRole('button', { name: 'Cancelar' }));

      await userEvent.click(screen.getByRole('button', { name: 'Objetivos' }));
      await userEvent.click(screen.getByRole('button', { name: 'Gerar sugestão de texto' }));
      const secondDialog = await screen.findByRole('dialog', { name: 'Revisar texto gerado' });
      expect(within(secondDialog).getByText('Seção: Objetivos')).toBeInTheDocument();
      expect(onGenerateSectionDraft).toHaveBeenNthCalledWith(1, 'background');
      expect(onGenerateSectionDraft).toHaveBeenNthCalledWith(2, 'objectives');
    });

    it('abre o diálogo com o conteúdo gerado em caso de sucesso', async () => {
      const onGenerateSectionDraft = vi.fn().mockResolvedValue({
        content: 'texto gerado',
        complete: true,
        missing: [],
      });
      renderProjectWriting({ onGenerateSectionDraft });

      await userEvent.click(
        screen.getByRole('button', { name: 'Gerar sugestão de texto' }),
      );

      const dialog = await screen.findByRole('dialog', { name: 'Revisar texto gerado' });
      expect(within(dialog).getByRole('textbox', { name: 'Texto gerado' })).toHaveValue('texto gerado');
      expect(onGenerateSectionDraft).toHaveBeenCalledWith('background');
    });

    it('não abre o diálogo quando a geração falha; o erro é responsabilidade da página', async () => {
      const onGenerateSectionDraft = vi
        .fn()
        .mockRejectedValue(new Error('Falha simulada'));
      renderProjectWriting({ onGenerateSectionDraft });

      await userEvent.click(
        screen.getByRole('button', { name: 'Gerar sugestão de texto' }),
      );

      expect(onGenerateSectionDraft).toHaveBeenCalledWith('background');
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      await waitFor(() => expect(
        screen.getByRole('button', { name: 'Gerar sugestão de texto' }),
      ).toBeEnabled());
    });

    it('aplica a sugestão à seção de origem mesmo após trocar a seção', async () => {
      const onChangeSection = vi.fn();
      renderProjectWriting({ onChangeSection });

      await userEvent.click(
        screen.getByRole('button', { name: 'Gerar sugestão de texto' }),
      );
      const dialog = await screen.findByRole('dialog', { name: 'Revisar texto gerado' });

      await userEvent.click(screen.getByRole('button', { name: 'Objetivos' }));
      await userEvent.click(
        within(dialog).getByRole('button', { name: 'Aplicar à seção' }),
      );

      expect(onChangeSection).toHaveBeenCalledWith('background', 'texto editado');
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  describe('chat da seção', () => {
    it('isola o histórico por seção', async () => {
      renderProjectWriting({
        initialChats: {
          sections: {
            background: [
              { id: 'b1', role: 'assistant', content: 'Mensagem do contexto' },
            ],
            objectives: [
              { id: 'o1', role: 'assistant', content: 'Mensagem dos objetivos' },
            ],
          },
          general: [],
        },
      });

      const sectionChat = screen.getByRole('region', {
        name: 'Assistente de seção',
      });
      expect(within(sectionChat).getByText('Mensagem do contexto')).toBeInTheDocument();
      expect(
        within(sectionChat).queryByText('Mensagem dos objetivos'),
      ).not.toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', { name: 'Objetivos' }));

      const updatedSectionChat = screen.getByRole('region', {
        name: 'Assistente de seção',
      });
      expect(
        within(updatedSectionChat).getByText('Mensagem dos objetivos'),
      ).toBeInTheDocument();
      expect(
        within(updatedSectionChat).queryByText('Mensagem do contexto'),
      ).not.toBeInTheDocument();
    });
  });
});
