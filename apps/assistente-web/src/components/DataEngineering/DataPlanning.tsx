import { useCallback } from 'react';
import { Alert, Chat, type ChatMessage } from '@niar/ui';
import { datasets } from './fixtures';
type Props = {
  dataset: string; messages: ChatMessage[]; onMessagesChange: (messages: ChatMessage[]) => void;
  fail: boolean; error: string; onError: (message: string) => void;
};
export function DataPlanning({ dataset, messages, onMessagesChange, fail, error, onError }: Props) {
  const send = useCallback(async (): Promise<ChatMessage> => {
    onError('');
    await new Promise((resolve) => setTimeout(resolve, 650));
    if (fail) throw new Error('Falha simulada no planejamento. Tente enviar novamente.');
    return { id: `demo-${Date.now()}`, role: 'assistant', content: 'Exemplo de planejamento: podemos unir patients e encounters por patient_id, selecionar os diagnósticos e revisar os registros duplicados. Você quer manter uma linha por paciente ou uma linha por atendimento?' };
  }, [fail, onError]);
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
