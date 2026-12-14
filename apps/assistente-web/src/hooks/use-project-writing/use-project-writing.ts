import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChatMessage } from '@niar/ui';
import type { AssistantMessage, ProjectSectionDraft } from '../../types/assistant.types';
import type { DraftPreview, ProjectWritingProps, WritingChats, WritingPreview } from '../../components/ProjectWriting/ProjectWriting.types';
import { getProjectWritingStepState } from './use-project-writing.steps';
import type { ProjectContext, ProjectStageResult } from '../use-project/use-project.types';

type UseProjectWritingOptions = {
  project: ProjectContext;
  assistantPending: boolean;
  onSendSectionMessage: (sectionKey: string, content: string) => Promise<ChatMessage>;
  onSendGeneralMessage: (content: string) => Promise<ChatMessage>;
  onGenerateSectionDraft: (sectionKey: string) => Promise<ProjectSectionDraft>;
};

function getSectionChats(messages: AssistantMessage[], firstSectionKey?: string): WritingChats['sections'] {
  return messages
    .filter((message) => (message.channel ?? 'intake') === 'intake')
    .sort((left, right) => Date.parse(left.created_at) - Date.parse(right.created_at))
    .reduce<WritingChats['sections']>((sections, message) => {
      const sectionKey = message.section_key ?? firstSectionKey;
      if (sectionKey) (sections[sectionKey] ??= []).push(message);
      return sections;
    }, {});
}

export function useProjectWriting({
  project,
  assistantPending,
  onSendSectionMessage,
  onSendGeneralMessage,
  onGenerateSectionDraft,
}: UseProjectWritingOptions) {
  const pendingGenerations = useRef(new Set<string>());
  const [generalChatOpen, setGeneralChatOpen] = useState(false);
  const [preview, setPreview] = useState<WritingPreview>({ sections: [], activeSectionKey: '', values: {} });
  const [generating, setGenerating] = useState<Record<string, boolean>>({});
  const [draftPreview, setDraftPreview] = useState<DraftPreview>(null);

  useEffect(() => {
    if (!project.session) {
      setPreview({ sections: [], activeSectionKey: '', values: {} });
      return;
    }
    const data = project.session.section_data;
    const sections = (project.session.section_template?.sections ?? []).map((section) => ({
      key: section.key,
      label: section.label,
      guidance: section.guidance ?? [],
      required: section.required,
    }));
    const values = Object.fromEntries(sections.map(({ key }) => [key, typeof data[key] === 'string' ? data[key] as string : '']));
    const savedSection = typeof data._current_section === 'string' ? data._current_section : '';
    const activeSectionKey = sections.some(({ key }) => key === savedSection) ? savedSection : sections[0]?.key ?? '';
    setPreview({ sections, values, activeSectionKey });
  }, [project.id, project.session?.id, project.session?.section_data, project.session?.section_template?.id]);

  const selectSection = (key: string) => setPreview((current) => ({ ...current, activeSectionKey: key }));
  const changeSection = (key: string, value: string) => setPreview((current) => ({
    ...current,
    values: { ...current.values, [key]: value },
  }));
  const firstSectionKey = preview.sections[0]?.key;
  const sessionMessages = project.session?.messages ?? [];
  const sessionMessagesKey = JSON.stringify(sessionMessages);
  const chats = useMemo<WritingChats>(() => {
    const messages = JSON.parse(sessionMessagesKey) as AssistantMessage[];
    return {
      sections: getSectionChats(messages, firstSectionKey),
      general: messages
        .filter((message) => message.channel === 'advisory')
        .sort((left, right) => Date.parse(left.created_at) - Date.parse(right.created_at)),
    };
  }, [sessionMessagesKey, firstSectionKey]);

  const saveWritingDraft = (sectionKey: string) => project.onSaveDraft('project', {
    ...preview.values,
    _current_section: sectionKey,
  });

  const sendSectionChatMessage = async (sectionKey: string, content: string) => {
    await saveWritingDraft(sectionKey);
    return onSendSectionMessage(sectionKey, content);
  };
  const sendGeneralChatMessage = async (content: string) => {
    await saveWritingDraft(preview.activeSectionKey);
    return onSendGeneralMessage(content);
  };

  const generateDraft = async (sectionKey: string, sectionLabel: string) => {
    if (assistantPending || pendingGenerations.current.has(sectionKey)) return;
    pendingGenerations.current.add(sectionKey);
    setGenerating((current) => ({ ...current, [sectionKey]: true }));
    try {
      await saveWritingDraft(sectionKey);
      const result = await onGenerateSectionDraft(sectionKey);
      setDraftPreview({ sectionKey, sectionLabel, ...result });
    } catch {
      // A falha da API fica no estado da operação Redux e é apresentada pela página.
    } finally {
      pendingGenerations.current.delete(sectionKey);
      setGenerating((current) => ({ ...current, [sectionKey]: false }));
    }
  };

  const stepState = getProjectWritingStepState(preview);
  const navigation = project.createNavigation({
    step: 'project',
    getDraft: (section) => ({ ...preview.values, _current_section: section?.key ?? preview.activeSectionKey }),
    items: preview.sections,
    activeIndex: stepState.activeIndex,
    onSelect: (index) => {
      const section = preview.sections[index];
      if (section) selectSection(section.key);
    },
    previousStep: project.steps[Math.max(0, project.activeStep - 1)]?.key ?? 'questionnaire',
    nextStep: 'review',
  });
  const props: Omit<ProjectWritingProps, 'texts'> = {
    generalChatOpen,
    onMinimizeGeneralChat: () => setGeneralChatOpen(false),
    onRestoreGeneralChat: () => setGeneralChatOpen(true),
    assistantPending,
    generating,
    draftPreview,
    onDismissDraftPreview: () => setDraftPreview(null),
    preview,
    chats,
    onSelectSection: (key) => {
      const index = preview.sections.findIndex((section) => section.key === key);
      navigation.onSelectStep(index);
    },
    onChangeSection: changeSection,
    onSendSectionMessage: sendSectionChatMessage,
    onSendGeneralMessage: sendGeneralChatMessage,
    onGenerateSectionDraft: generateDraft,
  };

  return { props, navigation } satisfies ProjectStageResult<Omit<ProjectWritingProps, 'texts'>, typeof navigation>;
}
