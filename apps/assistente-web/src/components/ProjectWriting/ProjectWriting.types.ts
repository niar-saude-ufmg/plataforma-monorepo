import type { ChatMessage } from '@niar/ui';

export type WritingChats = {
  sections: Record<string, ChatMessage[]>;
  general: ChatMessage[];
};

export type ProjectSectionPreview = {
  key: string;
  label: string;
  guidance: string[];
  required: boolean;
};

export type WritingPreview = {
  sections: ProjectSectionPreview[];
  activeSectionKey: string;
  values: Record<string, string>;
};

export type DraftPreview = {
  sectionKey: string;
  sectionLabel: string;
  content: string;
  complete: boolean;
  missing: string[];
} | null;

export type ProjectWritingTexts = {
  introduction: string;
  navigationTitle: string;
  position: (index: number, total: number) => string;
  empty: string;
  sectionHint: string;
  sectionChatTitle: string;
  sectionChatSubtitle: (label: string) => string;
  sectionChatWelcome: (label: string) => string;
  generate: string;
  generating: string;
  suggestionHint: string;
  draftMissing: (items: string[]) => string;
  draftIncomplete: string;
  generalChatTitle: string;
  generalChatSubtitle: string;
  generalChatWelcome: string;
};

export type ProjectWritingProps = {
  texts: ProjectWritingTexts;
  preview: WritingPreview;
  chats: WritingChats,
  generalChatOpen: boolean;
  assistantPending: boolean;
  onMinimizeGeneralChat: () => void;
  onRestoreGeneralChat: () => void;
  generating: Record<string, boolean>;
  draftPreview: DraftPreview;
  onDismissDraftPreview: () => void;

  onSelectSection: (key: string) => void;
  onChangeSection: (key: string, value: string) => void;

  onSendSectionMessage: (sectionKey: string, content: string) => Promise<ChatMessage>;

  onSendGeneralMessage: (content: string) => Promise<ChatMessage>;

  onGenerateSectionDraft: (sectionKey: string, sectionLabel: string) => Promise<void>;

}
