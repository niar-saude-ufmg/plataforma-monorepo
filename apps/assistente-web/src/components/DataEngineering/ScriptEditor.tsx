import { Alert, Button, Loading, Textarea } from '@niar/ui';
import type { ScriptEditorProps } from './DataEngineering.types';
export function ScriptEditor({ script, onChange, onBlur, generating, status, versions, reference, changed, canRestore, onGenerate, onSave, onReplan, onRestore, formatVersionDate, texts }: ScriptEditorProps) {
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
    {generating && <div className="data-engineering__generating" role="status">
      <Loading aria-label={texts.generating} />
      <span>{texts.generating}</span>
    </div>}
    <Textarea label={texts.codeLabel} disabled={generating} slotProps={{ htmlInput: { 'aria-label': texts.codeLabel, onBlur } }} mode="code" fullWidth minRows={22} value={script} onChange={(e) => onChange(e.target.value)} placeholder={texts.placeholder} />
    <p>{texts.editHint}</p>
    <div className="data-engineering__actions">
      <Button variant="outlined" color="secondary" onClick={onGenerate} disabled={generating}>{texts.actions.generate}</Button>
      <Button variant="outlined" color="secondary" onClick={onSave} disabled={generating || !changed}>{texts.actions.save}</Button>
      <Button variant="outlined" color="secondary" onClick={onReplan} disabled={generating}>{texts.actions.replan}</Button>
      <Button variant="outlined" color="secondary" onClick={onRestore} disabled={generating || !canRestore}>{texts.actions.restore}</Button>
    </div>
  </div>;
}
