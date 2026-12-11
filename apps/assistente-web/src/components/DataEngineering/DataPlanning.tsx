import { useCallback } from 'react';
import { Alert, Chat, type ChatMessage } from '@niar/ui';
import { datasets } from './fixtures';
type Props = {
  dataset: string; messages: ChatMessage[]; onMessagesChange: (messages: ChatMessage[]) => void;
  error: string; onError: (message: string) => void; onSend: () => Promise<ChatMessage>;
};
export function DataPlanning({ dataset, messages, onMessagesChange, error, onError, onSend }: Props) {
  const send = useCallback(async (): Promise<ChatMessage> => {
    onError('');
    return onSend();
  }, [onError, onSend]);
  return <div className="data-engineering__stack">
    <h2>Planejamento</h2>
    <p>Converse com o assistente sobre a coorte, os filtros, as junções e o conjunto final necessário para a análise.</p>
    <Alert severity="info">Use esta conversa para definir o planejamento da análise.<br />Na etapa Script, você poderá gerar ou atualizar o código.</Alert>
    <p>Tópicos: objetivo da análise, coorte, filtros, junções, variáveis derivadas, valores ausentes e granularidade final.</p>
    {error && <Alert severity="error">{error}</Alert>}
    <Chat variant="fixed" title="Assistente de engenharia de dados" subtitle={`Planejamento · ${datasets.find(({ id }) => id === dataset)?.name ?? 'Nenhum conjunto selecionado'}`}
      messages={messages} onMessagesChange={onMessagesChange} onError={(e) => onError(e.message)} onSend={send} />
  </div>;
}
