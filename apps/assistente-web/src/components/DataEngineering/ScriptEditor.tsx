import { Alert, Button, Textarea } from '@niar/ui';
import { formatVersionDate, type LocalVersion } from './fixtures';
type Props = {
  script: string; onChange: (script: string) => void; status: 'draft' | 'saved' | 'restored'; versions: LocalVersion[];
  reference: LocalVersion | undefined; changed: boolean; canRestore: boolean;
  onGenerate: () => void; onSave: () => void; onReplan: () => void; onRestore: () => void;
};
export function ScriptEditor({ script, onChange, status, versions, reference, changed, canRestore, onGenerate, onSave, onReplan, onRestore }: Props) {
  return <div className="data-engineering__stack">
    <h2>Script de engenharia de dados</h2>
    <p>Revise e edite o script gerado a partir do projeto, do dicionário de dados e da discussão de planejamento.</p>
    <Alert severity="info">
      Gerar novamente: nesta prévia, substitui o código atual por um exemplo local.<br />
      Salvar esta versão: guarda uma cópia local do script, da validação e da conversa.<br />
      Replanejar: apaga o rascunho, a validação e a conversa para voltar ao planejamento.<br />
      Restaurar: recupera uma versão salva, substituindo o rascunho e a conversa atuais.<br />
      Salvar e sair: encerra a prévia sem salvar no servidor nem criar uma versão.
    </Alert>
    <div className="data-engineering__stack data-engineering__version">
      <p role="status" className={reference ? changed ? 'data-engineering__warning' : 'data-engineering__success' : undefined}>
        {!reference ? 'Rascunho · Nenhuma versão salva' : changed ? 'Rascunho com alterações' : `Versão v${reference.version_number} ${status === 'restored' ? 'restaurada' : 'salva'}`}
      </p>
      {reference ? <>
        <p>v{reference.version_number} · {reference.label} · Salva em {formatVersionDate(reference.created_at)}</p>
        <p>{changed ? 'O script, a validação ou a conversa foram alterados desde essa cópia.' : status === 'restored' ? 'O script, a validação e a conversa foram recuperados.' : 'O rascunho corresponde à versão salva.'} {canRestore ? `Há ${versions.length} ${versions.length === 1 ? 'versão no histórico' : 'versões no histórico'}; Restaurar permite recuperar uma cópia.` : !changed ? 'Não há alterações para salvar ou restaurar.' : ''}</p>
      </> : <p>Salve uma versão para criar um ponto de recuperação nesta página.</p>}
    </div>
    <Textarea label="data_clean.py" slotProps={{ htmlInput: { 'aria-label': 'Código Python' } }} mode="code" fullWidth minRows={22} value={script} onChange={(e) => onChange(e.target.value)} placeholder="# Escreva seu script aqui" />
    <p>Você pode editar o código. Depois de alterar, valide novamente antes de submeter.</p>
    <div className="data-engineering__actions">
      <Button variant="outlined" color="secondary" onClick={onGenerate}>Gerar novamente</Button>
      <Button variant="outlined" color="secondary" onClick={onSave} disabled={!changed}>Salvar esta versão</Button>
      <Button variant="outlined" color="secondary" onClick={onReplan}>Replanejar</Button>
      <Button variant="outlined" color="secondary" onClick={onRestore} disabled={!canRestore}>Restaurar</Button>
    </div>
  </div>;
}
