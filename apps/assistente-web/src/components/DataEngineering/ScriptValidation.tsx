import { Alert, Button, Loading } from '@niar/ui';
import { VerificationResults } from '../VerificationResults';
import type { ScriptValidationResult } from './fixtures';
type Props = { result: ScriptValidationResult | null; stale: boolean; busy: boolean; onValidate: () => void };
export function ScriptValidation({ result, stale, busy, onValidate }: Props) {
  return <div className="data-engineering__stack">
    <h2>Resultados da validação</h2>
    <p>Confira a sintaxe, a segurança e o lint do script antes de enviar o projeto para avaliação.</p>
    {stale && <Alert severity="warning">Resultado anterior obsoleto: o código foi alterado. Valide novamente para atualizar a demonstração.</Alert>}
    {busy ? <><Loading aria-label="Validando script (simulação)" /><p role="status">Validando script na simulação...</p></> : result && !stale ? <>
      <p role="status" className={result.valid ? 'data-engineering__success' : 'data-engineering__warning'}>{result.valid ? 'Script validado (simulação)' : 'A simulação encontrou pontos para revisar.'}</p>
      <VerificationResults title="Critérios técnicos" statusPosition="after" statusLabels={{ passed: 'OK', failed: 'Falha', warning: 'Atenção' }} items={[
        { id: 'syntax', title: 'Sintaxe', status: result.syntax_ok ? 'passed' : 'failed', description: result.syntax_ok ? 'O script tem sintaxe Python válida na simulação.' : 'Revise a sintaxe Python.' },
        { id: 'safety', title: 'Segurança', status: result.safety_ok ? 'passed' : 'failed', description: result.safety_ok ? 'A simulação não identificou operações proibidas no script.' : 'A simulação identificou uma operação não permitida.' },
        { id: 'lint', title: 'Lint', status: result.lint_ok ? 'passed' : 'failed', description: result.lint_ok ? 'Nenhum problema de lint foi identificado na simulação.' : 'Revise nomes e imports não utilizados.' },
      ]} />
      {result.issues.length > 0 ? <ul>{result.issues.map((issue) => <li key={issue}>{issue}</li>)}</ul> : <p>Nenhum problema encontrado na simulação. Se você editar ou gerar o script novamente, será necessário repetir a validação.</p>}
    </> : <p role="status">Script não validado para o texto atual.</p>}
    {(!result || stale || !result.valid) && <div><Button variant="outlined" disabled={busy} onClick={onValidate}>Validar script (simulação)</Button></div>}
  </div>;
}
