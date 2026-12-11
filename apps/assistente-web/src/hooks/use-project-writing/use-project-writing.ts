import { useEffect, useRef, useState } from 'react';
import type { ChatMessage } from '@niar/ui';
import { getGeneralChatFixture, getSectionChatFixture, getSectionDraftFixture } from '../../components/ProjectWriting/ProjectWriting.fixtures';
import type { DraftPreview, ProjectWritingProps, WritingChats, WritingPreview } from '../../components/ProjectWriting/ProjectWriting.types';
import { getProjectWritingStepState } from './use-project-writing.steps';
import type { ProjectContext, ProjectStageResult } from '../use-project/use-project.types';

export function useProjectWriting({ project }: { project: ProjectContext }) {
  const pendingGenerations = useRef(new Set<string>());
  const [generalChatOpen, setGeneralChatOpen] = useState(false);
  const [preview, setPreview] = useState<WritingPreview>({ sections: [], activeSectionKey: '', values: {} });
  const [chats, setChats] = useState<WritingChats>({ sections: {}, general: [] });
  const [generating, setGenerating] = useState<Record<string, boolean>>({});
  const [generationErrors, setGenerationErrors] = useState<Record<string, string>>({});
  const [drafts, setDrafts] = useState<NonNullable<DraftPreview>[]>([]);

  useEffect(() => {
    if (!project.session) {
      setPreview({ sections: [], activeSectionKey: '', values: {} });
      return;
    }
    const data = project.session.section_data;
    const sections = (project.session.section_template?.sections ?? []).map((section) => ({
      key: section.key,
      label: section.label,
      guidance: section.guidance ? [section.guidance] : [],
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
  const updateSectionMessages = (sectionKey: string, messages: ChatMessage[]) => setChats((current) => ({
    ...current,
    sections: { ...current.sections, [sectionKey]: messages },
  }));
  const updateGeneralMessages = (messages: ChatMessage[]) => setChats((current) => ({ ...current, general: messages }));

  const sendSectionMessage = (sectionKey: string): Promise<ChatMessage> => getSectionChatFixture(sectionKey);
  const sendGeneralMessage = (): Promise<ChatMessage> => getGeneralChatFixture();
  const generateSectionDraft = async (sectionKey: string): Promise<string> => {
    const hasText = Boolean(preview.values[sectionKey]?.trim());
    const hasMessages = (chats.sections[sectionKey]?.length ?? 0) > 0;
    if (!hasText && !hasMessages) {
      throw new Error('Não há contexto suficiente para gerar esta seção. Preencha o texto da seção ou converse com o assistente sobre ela antes de gerar.');
    }
    return getSectionDraftFixture(sectionKey);
  };

  const generateDraft = async (sectionKey: string, sectionLabel: string) => {
    if (pendingGenerations.current.has(sectionKey)) return;
    pendingGenerations.current.add(sectionKey);
    setGenerating((current) => ({ ...current, [sectionKey]: true }));
    setGenerationErrors((current) => ({ ...current, [sectionKey]: '' }));
    try {
      const content = await generateSectionDraft(sectionKey);
      setDrafts((current) => [...current, { sectionKey, sectionLabel, content }]);
    } catch (error) {
      setGenerationErrors((current) => ({
        ...current,
        [sectionKey]: error instanceof Error ? error.message : 'Não foi possível gerar a sugestão.',
      }));
    } finally {
      pendingGenerations.current.delete(sectionKey);
      setGenerating((current) => ({ ...current, [sectionKey]: false }));
    }
  };
  const dismissDraftPreview = () => setDrafts((current) => current.slice(1));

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
    generating,
    generationErrors,
    draftPreview: drafts[0] ?? null,
    onDismissDraftPreview: dismissDraftPreview,
    preview,
    chats,
    onSelectSection: (key) => {
      const index = preview.sections.findIndex((section) => section.key === key);
      navigation.onSelectStep(index);
    },
    onChangeSection: changeSection,
    onSendSectionMessage: sendSectionMessage,
    onSectionMessagesChange: updateSectionMessages,
    onSendGeneralMessage: sendGeneralMessage,
    onGeneralMessagesChange: updateGeneralMessages,
    onGenerateSectionDraft: generateDraft,
  };

  return { props, navigation } satisfies ProjectStageResult<Omit<ProjectWritingProps, 'texts'>, typeof navigation>;
}
