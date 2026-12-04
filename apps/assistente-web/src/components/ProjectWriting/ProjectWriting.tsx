import { Alert, Stepper, Chat } from '@niar/ui';

console.log('ProjectWriting module loaded', Chat);

import { AssistantStepLayout } from '../../layouts/AssistantStepLayout/AssistantStepLayout';
import type {
  ProjectWritingProps,
} from './ProjectWriting.types';
import { SectionEditor } from './SectionEditor';
import { useId } from 'react';


export function ProjectWriting(props: ProjectWritingProps) {
  const panelId = useId();
  const total = props.preview.sections.length;
  const foundIndex = props.preview.sections.findIndex(
    (section) => section.key === props.preview.activeSectionKey,
  );
  const activeIndex = foundIndex >= 0 ? foundIndex : 0;
  const activeSection = props.preview.sections[activeIndex];

  if (!activeSection) {
    return <Alert severity="info">Nenhuma seção disponível.</Alert>;
  }

  let sectionMessages = props.chats.sections[activeSection.key] ?? [];
  // const generalMessages = props.chats.general ?? [];


  return <>
    <AssistantStepLayout>
      <AssistantStepLayout.Navigation aria-label='Seções do projeto'>
        <p className="project-writing__navigation-title">Seções do Projeto</p>
        <p className="project-writing__position">
          {total > 0
            ? `Seção ${activeIndex + 1} de ${total}`
            : 'Nenhuma seção disponível'}
        </p>
        <Stepper
          variant="clickable"
          orientation="vertical"
          aria-label="Seções do projeto"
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
        <h3 className="project-writing__section-title">{activeSection.label}</h3>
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
      </AssistantStepLayout.Content>
      <AssistantStepLayout.Actions>
        placeholder
      </AssistantStepLayout.Actions>
      <AssistantStepLayout.Aside>
        placeholder
        <Chat
          title="Assistente de seção"
          subtitle={`Conversando sobre: ${activeSection.label}`}
          key={`intake:${activeSection.key}`}
          messages={sectionMessages}
          variant='fixed'
          onMessagesChange={(messages) =>
            props.onSectionMessagesChange(activeSection.key, messages)
          }
          onSend={(content) => props.onSendSectionMessage(activeSection.key, content)}
        />
      </AssistantStepLayout.Aside>
    </AssistantStepLayout>
    {/*<Chat
      title="Assistente geral"
      subtitle="Conversa geral do projeto"
      messages={generalMessages}
      variant='floating'
      onMessagesChange={props.onGeneralMessagesChange}
      onSend={props.onSendGeneralMessage}
    />*/}
  </>;
}
