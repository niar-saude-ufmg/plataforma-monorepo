import { Alert, Button, Loading } from '@niar/ui';
import { VerificationResults } from '../VerificationResults';
import type { ScriptValidationProps } from './DataEngineering.types';
export function ScriptValidation({ result, stale, busy, onValidate, texts }: ScriptValidationProps) {
  return <div className="data-engineering__stack">
    <h2>{texts.title}</h2>
    <p>{texts.description}</p>
    <Alert severity="warning">{texts.submissionRequirements}</Alert>
    {stale && <Alert severity="warning">{texts.stale}</Alert>}
    {busy ? <><Loading aria-label={texts.validating} /><p role="status">{texts.validating}</p></> : result && !stale ? <>
      <p role="status" className={result.valid ? 'data-engineering__success' : 'data-engineering__warning'}>{result.valid ? texts.valid : texts.invalid}</p>
      <VerificationResults title={texts.criteriaTitle} statusPosition="after" statusLabels={texts.statusLabels} items={[
        { id: 'syntax', title: texts.criteria.syntax.title, status: result.syntax_ok ? 'passed' : 'failed', description: result.syntax_ok ? texts.criteria.syntax.passed : texts.criteria.syntax.failed },
        { id: 'safety', title: texts.criteria.safety.title, status: result.safety_ok ? 'passed' : 'failed', description: result.safety_ok ? texts.criteria.safety.passed : texts.criteria.safety.failed },
        { id: 'lint', title: texts.criteria.lint.title, status: result.lint_ok ? 'passed' : 'failed', description: result.lint_ok ? texts.criteria.lint.passed : texts.criteria.lint.failed },
      ]} />
      {result.issues.length > 0 ? <ul>{result.issues.map((issue) => <li key={issue}>{issue}</li>)}</ul> : <p>{texts.noIssues}</p>}
    </> : <p role="status">{texts.empty}</p>}
    <div><Button variant="outlined" disabled={busy} onClick={onValidate}>{result && !stale ? texts.validateAgain : texts.validate}</Button></div>
  </div>;
}
