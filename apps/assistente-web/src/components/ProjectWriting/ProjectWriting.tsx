import { Alert, Stepper, Chat, Button } from '@niar/ui';
import { AssistantStepLayout } from '../../layouts/AssistantStepLayout/AssistantStepLayout';
import type {
  ProjectWritingProps,
} from './ProjectWriting.types';
import { SectionEditor } from './SectionEditor';
import { useId, useMemo } from 'react';
import { SectionDraftDialog } from '../SectionDraftDialog';
import './ProjectWriting.scss';


export function ProjectWriting(props: ProjectWritingProps) {
  const panelId = useId();
  const { texts } = props;
  const total = props.preview.sections.length;
  const foundIndex = props.preview.sections.findIndex(
    (section) => section.key === props.preview.activeSectionKey,
  );
  const activeIndex = foundIndex >= 0 ? foundIndex : 0;
  const activeSection = props.preview.sections[activeIndex];

  const { draftPreview, generating } = props;
  const activeSectionKey = activeSection?.key ?? '';
  const activeSectionLabel = activeSection?.label ?? '';
  const sectionHistory = props.chats.sections[activeSectionKey];
  const sectionMessages = useMemo(() => [
    { id: `section-welcome-${activeSectionKey}`, role: 'assistant', content: texts.sectionChatWelcome(activeSectionLabel) },
    ...(sectionHistory ?? []),
  ], [activeSectionKey, activeSectionLabel, sectionHistory, texts.sectionChatWelcome]);
  const generalMessages = useMemo(() => [
    { id: 'general-welcome', role: 'assistant', content: texts.generalChatWelcome },
    ...props.chats.general,
  ], [props.chats.general, texts.generalChatWelcome]);

  if (!activeSection) {
    return <Alert severity="info">{texts.empty}</Alert>;
  }

  return <div className="project-writing">
    <p>{texts.introduction}</p>
    <AssistantStepLayout>
      <AssistantStepLayout.Navigation aria-label={texts.navigationTitle}>
        <h3 className="project-writing__navigation-title">{texts.navigationTitle}</h3>
        <p className="project-writing__position">
          {total > 0
            ? texts.position(activeIndex + 1, total)
            : texts.empty}
        </p>
        <Stepper
          variant="clickable"
          orientation="vertical"
          aria-label={texts.navigationTitle}
          activeStep={activeIndex}
          steps={props.preview.sections.map((section) => ({
            label: section.label,
            controls: panelId,
          }))}
          onStepChange={(step: number) => {
            const section = props.preview.sections[step];
            if (section) props.onSelectSection(section.key);
          }}
        />
      </AssistantStepLayout.Navigation>
      <AssistantStepLayout.Content id={panelId}>
        <div className="project-writing__section-content">
          <h2 className="project-writing__section-title">{activeSection.label}</h2>
          <p className='project-writing__section-hint' >{texts.sectionHint}</p>
          {activeSection.guidance.length > 0 && (
            <ul className="project-writing__guidance">
              {activeSection.guidance.map((item, index) => (
                <li key={`${item}-${index}`}>{item}</li>
              ))}
            </ul>
          )}
          <SectionEditor
            value={props.preview.values[activeSection.key] ?? ''}
            onChange={(value) => props.onChangeSection(activeSection.key, value)}
          />
        </div>
      </AssistantStepLayout.Content>
      <AssistantStepLayout.Aside>
        <Chat
          title={texts.sectionChatTitle}
          subtitle={texts.sectionChatSubtitle(activeSection.label)}
          key={`intake:${activeSection.key}`}
          messages={sectionMessages}
          variant='fixed'
          onSend={(content) => props.onSendSectionMessage(activeSection.key, content)}
          disabled={props.assistantPending}
        />
        <div className="project-writing__generate-button">
        <Button
          color="primary"
          variant="outlined"
          disabled={generating[activeSection.key] === true || props.assistantPending}
          onClick={() => void props.onGenerateSectionDraft(activeSection.key, activeSection.label)}
        >
          {generating[activeSection.key] ? texts.generating : texts.generate}
        </Button>
        </div>
        <p>{texts.suggestionHint}</p>
      </AssistantStepLayout.Aside>
    </AssistantStepLayout>
    <Chat
      title={texts.generalChatTitle}
      className="project-writing__general-chat"
      subtitle={texts.generalChatSubtitle}
      messages={generalMessages}
      variant="floating"
      onSend={props.onSendGeneralMessage}
      position="left"
      draggable
      open={props.generalChatOpen}
      onMinimize={props.onMinimizeGeneralChat}
      onRestore={props.onRestoreGeneralChat}
      disabled={props.assistantPending}
    />
    <SectionDraftDialog
      key={draftPreview?.sectionKey ?? 'empty'}
      open={draftPreview !== null}
      sectionLabel={draftPreview?.sectionLabel ?? ''}
      initialContent={draftPreview?.content ?? ''}
      feedback={draftPreview?.missing.length
        ? texts.draftMissing(draftPreview.missing)
        : draftPreview?.complete === false ? texts.draftIncomplete : undefined}
      onCancel={props.onDismissDraftPreview}
      onApply={(content) => {
        if (!draftPreview) return;
        props.onChangeSection(draftPreview.sectionKey, content);
        props.onDismissDraftPreview();
      }}
    />
  </div>;
}
