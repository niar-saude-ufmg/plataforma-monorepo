import { Alert, Stepper, Chat, Button } from '@niar/ui';
import { AssistantStepLayout } from '../../layouts/AssistantStepLayout/AssistantStepLayout';
import type {
  ProjectWritingProps,
} from './ProjectWriting.types';
import { SectionEditor } from './SectionEditor';
import { useId } from 'react';
import { SectionDraftDialog } from '../SectionDraftDialog';
import { StepNavigation } from '../StepNavigation';
import './ProjectWriting.scss';


export function ProjectWriting(props: ProjectWritingProps) {
  const panelId = useId();
  const total = props.preview.sections.length;
  const foundIndex = props.preview.sections.findIndex(
    (section) => section.key === props.preview.activeSectionKey,
  );
  const activeIndex = foundIndex >= 0 ? foundIndex : 0;
  const activeSection = props.preview.sections[activeIndex];

  const { draftPreview, generating, generationErrors } = props;

  if (!activeSection) {
    return <Alert severity="info">Nenhuma seção disponível.</Alert>;
  }

  const sectionMessages = props.chats.sections[activeSection.key] ?? [];
  const generalMessages = props.chats.general ?? [];

  return <div className="project-writing">
    <p>Escreva nos campos ou use o chat da seção para gerar uma sugestão.</p>
    <AssistantStepLayout>
      <AssistantStepLayout.Navigation aria-label='Seções do projeto'>
        <h3 className="project-writing__navigation-title">Seções do Projeto</h3>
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
        <div className="project-writing__section-content">
          <h2 className="project-writing__section-title">{activeSection.label}</h2>
          <p className='project-writing__section-hint' >Em conversa no assistente</p>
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
      <AssistantStepLayout.Actions>
        <StepNavigation
          onBack={
            activeIndex > 0
              ? () => props.onSelectSection(props.preview.sections[activeIndex - 1].key)
              : props.onBackStep
          }
          onNext={
            activeIndex < total - 1
              ? () => props.onSelectSection(props.preview.sections[activeIndex + 1].key)
              : props.onReview
          }
          onExit={props.onExit}
          exitLabel="Salvar e sair"
          nextLabel={activeIndex < total - 1 ? 'Próxima seção' : 'Revisão'}
          nextDescription={
            activeIndex < total - 1
              ? `Próxima seção: ${props.preview.sections[activeIndex + 1].label}`
              : undefined
          }
        />
      </AssistantStepLayout.Actions>
      <AssistantStepLayout.Aside>
        <Chat
          title="Assistente de seção"
          subtitle={`Conversando sobre: ${activeSection.label}`}
          key={`intake:${activeSection.key}`}
          messages={sectionMessages}
          variant='fixed'
          className="project-writing__section-chat"
          onMessagesChange={(messages) =>
            props.onSectionMessagesChange(activeSection.key, messages)
          }
          onSend={(content) => props.onSendSectionMessage(activeSection.key, content)}
        />
        <div className="project-writing__generate-button">
        <Button
          color="primary"
          variant="outlined"
          disabled={generating[activeSection.key] === true}
          onClick={() => void props.onGenerateSectionDraft(activeSection.key, activeSection.label)}
        >
          {generating[activeSection.key] ? 'Gerando sugestão...' : 'Gerar sugestão de texto'}
        </Button>
        </div>
        {generationErrors[activeSection.key] && (
          <Alert severity="error">
            {generationErrors[activeSection.key]}
          </Alert>
        )}
        <p>Revise a sugestão antes de aplicar ao documento. As mensagens do chat não alteram o texto automaticamente.</p>
      </AssistantStepLayout.Aside>
    </AssistantStepLayout>
    <Chat
      title="Assistente geral"
      subtitle="Conversa geral do projeto"
      messages={generalMessages}
      variant="floating"
      onMessagesChange={props.onGeneralMessagesChange}
      onSend={props.onSendGeneralMessage}
      placement="left"
      initialState="minimized"
    />
    <SectionDraftDialog
      key={draftPreview?.sectionKey ?? 'empty'}
      open={draftPreview !== null}
      sectionLabel={draftPreview?.sectionLabel ?? ''}
      initialContent={draftPreview?.content ?? ''}
      onCancel={props.onDismissDraftPreview}
      onApply={(content) => {
        if (!draftPreview) return;
        props.onChangeSection(draftPreview.sectionKey, content);
        props.onDismissDraftPreview();
      }}
    />
  </div>;
}
