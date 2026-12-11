import {
  ChatMessage,
} from '@niar/ui';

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
} | null;

export type ProjectWritingTexts = {
  introduction: string;
  navigationTitle: string;
  position: (index: number, total: number) => string;
  empty: string;
  sectionHint: string;
  sectionChatTitle: string;
  sectionChatSubtitle: (label: string) => string;
  generate: string;
  generating: string;
  suggestionHint: string;
  generalChatTitle: string;
  generalChatSubtitle: string;
};

export type ProjectWritingProps = {
  texts: ProjectWritingTexts;
  preview: WritingPreview;
  chats: WritingChats,
  generalChatOpen: boolean;
  onMinimizeGeneralChat: () => void;
  onRestoreGeneralChat: () => void;
  generating: Record<string, boolean>;
  generationErrors: Record<string, string>;
  draftPreview: DraftPreview;
  onDismissDraftPreview: () => void;

  onSelectSection: (key: string) => void;
  onChangeSection: (key: string, value: string) => void;

  onSendSectionMessage: (sectionKey: string, content: string) => Promise<ChatMessage>;
  onSectionMessagesChange: (sectionKey: string, messages: ChatMessage[]) => void;

  onSendGeneralMessage: (content: string) => Promise<ChatMessage>;
  onGeneralMessagesChange: (messages: ChatMessage[]) => void;

  onGenerateSectionDraft: (sectionKey: string, sectionLabel: string) => Promise<unknown>;

}
