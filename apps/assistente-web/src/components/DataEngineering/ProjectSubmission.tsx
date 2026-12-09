import { Alert, Button, Icon } from '@niar/ui';
export type SubmissionStatus = 'idle' | 'sending' | 'error' | 'sent';
type Props = { includeForm: boolean; projectTitle: string; validated: boolean; status: SubmissionStatus; onReview: () => void };
export function ProjectSubmission({ includeForm, projectTitle, validated, status, onReview }: Props) {
  const sent = status === 'sent';
  const documents = [
    { title: 'Projeto de pesquisa', description: 'projeto.docx · Documento do projeto (prévia)' },
    ...(includeForm ? [{ title: 'Formulário FIAR', description: 'Respostas do formulário de entrada (prévia)' }] : []),
    { title: 'Engenharia de dados', description: `data_clean.py · ${validated ? 'Script validado na simulação' : 'Rascunho não validado nesta prévia'}` },
  ];
  return <div className="data-engineering__stack" aria-busy={status === 'sending'}>
    <h2>{sent ? 'Projeto enviado para avaliação' : 'Submeter para avaliação'}</h2>
    <p>{sent ? 'Simulação concluída do envio dos documentos e do script ao comitê gestor.' : 'Confira os documentos e o script que comporão a entrega ao comitê gestor.'}</p>
    <p className="data-engineering__subtitle">{projectTitle || 'Projeto sem título'}</p>
    <ul className="data-engineering__documents">
      {documents.map((document) => <li key={document.title}>
        <Icon name="description" aria-hidden="true" />
        <div><h3>{document.title}</h3><p>{document.description}</p></div>
      </li>)}
    </ul>
    <p>{sent ? 'Versão 1 do projeto representada nesta simulação. Nenhuma avaliação foi criada.' : 'Na integração futura, a primeira versão do projeto será criada ao enviar para avaliação.'}</p>
    <p>O script precisa estar validado e não pode criar ou alterar a estrutura do banco de dados, como em comandos CREATE TABLE. Nesta prévia, a navegação e o envio simulado permanecem liberados.</p>
    {!sent && <div><Button variant="outlined" onClick={onReview} disabled={status === 'sending'}>Revisar script</Button></div>}
    {status === 'idle' && <Alert severity="info">Após enviar, acompanhe a avaliação em Meus projetos na Plataforma.<br />A edição será liberada quando houver uma solicitação de alterações. Nesta prévia, nenhum envio real ocorre.</Alert>}
    {status === 'sending' && <Alert severity="info" role="status">Enviando projeto{includeForm ? ', formulário FIAR' : ''} e script na simulação. Aguarde a confirmação antes de sair.</Alert>}
    {status === 'error' && <Alert severity="error">Não foi possível concluir o envio simulado. Seu rascunho foi preservado.<br />Consulte o estado do projeto antes de tentar novamente em um envio real.</Alert>}
    {sent && <Alert severity="success">Projeto enviado para avaliação na simulação. Acompanhe em Meus projetos na Plataforma.<br />Nenhum documento foi enviado nem avaliação criada nesta prévia.</Alert>}
  </div>;
}
