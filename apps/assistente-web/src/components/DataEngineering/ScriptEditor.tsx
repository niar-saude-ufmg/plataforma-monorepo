import { Alert, Button, Textarea } from '@niar/ui';
import { formatVersionDate } from './fixtures';
import type { ScriptEditorProps } from './DataEngineering.types';
export function ScriptEditor({ script, onChange, status, versions, reference, changed, canRestore, onGenerate, onSave, onReplan, onRestore, texts }: ScriptEditorProps) {
  return <div className="data-engineering__stack">
    <h2>{texts.title}</h2>
    <p>{texts.description}</p>
    <Alert severity="info">{texts.notice.split('\n').map((line) => <span key={line}>{line}<br /></span>)}</Alert>
    <div className="data-engineering__stack data-engineering__version">
      <p role="status" className={reference ? changed ? 'data-engineering__warning' : 'data-engineering__success' : undefined}>
        {!reference ? texts.status.empty : changed ? texts.status.changed : status === 'restored' ? texts.status.restored(reference.version_number) : texts.status.saved(reference.version_number)}
      </p>
      {reference ? <>
        <p>{texts.status.reference(reference.version_number, reference.label, formatVersionDate(reference.created_at))}</p>
        <p>{changed ? texts.status.changedDescription : status === 'restored' ? texts.status.restoredDescription : texts.status.cleanDescription} {canRestore ? texts.status.history(versions.length) : !changed ? texts.status.noChanges : ''}</p>
      </> : <p>{texts.status.emptyDescription}</p>}
    </div>
    <Textarea label={texts.codeLabel} slotProps={{ htmlInput: { 'aria-label': texts.codeLabel } }} mode="code" fullWidth minRows={22} value={script} onChange={(e) => onChange(e.target.value)} placeholder={texts.placeholder} />
    <p>{texts.editHint}</p>
    <div className="data-engineering__actions">
      <Button variant="outlined" color="secondary" onClick={onGenerate}>{texts.actions.generate}</Button>
      <Button variant="outlined" color="secondary" onClick={onSave} disabled={!changed}>{texts.actions.save}</Button>
      <Button variant="outlined" color="secondary" onClick={onReplan}>{texts.actions.replan}</Button>
      <Button variant="outlined" color="secondary" onClick={onRestore} disabled={!canRestore}>{texts.actions.restore}</Button>
    </div>
  </div>;
}
