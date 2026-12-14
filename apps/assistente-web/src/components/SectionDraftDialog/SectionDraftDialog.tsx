import { useId, useState } from 'react';
import { FixedDialog } from '@niar/shared';
import { Alert, Button, Textarea } from '@niar/ui';
import './SectionDraftDialog.scss';

export type SectionDraftDialogProps = {
  open: boolean;
  sectionLabel: string;
  initialContent: string;
  feedback?: string;
  applying?: boolean;
  onCancel: () => void;
  onApply: (content: string) => void;
};

type DraftEditorProps = Omit<SectionDraftDialogProps, 'open'>;

function DraftEditor({ sectionLabel, initialContent, feedback, applying = false, onCancel, onApply }: DraftEditorProps) {
  const id = useId();
  const [content, setContent] = useState(initialContent);
  return <FixedDialog open title="Revisar texto gerado" ariaLabel="Revisar texto gerado" minWidth="800px" onClose={() => { if (!applying) onCancel(); }}>
    <div className="section-draft-dialog">
      <p className="section-draft-dialog__description">Seção: {sectionLabel}. Revise e ajuste a sugestão antes de aplicá-la ao projeto.</p>
      <Alert severity="warning">Ao aplicar o texto gerado, o conteúdo atual desta seção, caso exista, será substituído.</Alert>
      {feedback && <Alert severity="warning">{feedback}</Alert>}
      <Textarea id={id} label="Texto gerado" fullWidth minRows={10} value={content} disabled={applying}
        onChange={(event) => setContent(event.target.value)} />
    </div>
    <FixedDialog.Actions>
      <Button type="button" variant="outlined" color="secondary" disabled={applying} onClick={onCancel}>Cancelar</Button>
      <Button type="button" variant="contained" disabled={applying || !content.trim()}
        onClick={() => { if (!applying && content.trim()) onApply(content); }}>Aplicar à seção</Button>
    </FixedDialog.Actions>
  </FixedDialog>;
}

/** Revisa a sugestão localmente; somente onApply entrega o texto à etapa de escrita. */
export function SectionDraftDialog({ open, ...props }: SectionDraftDialogProps) {
  if (!open) return null;
  return <DraftEditor key={JSON.stringify([props.sectionLabel, props.initialContent])} {...props} />;
}
