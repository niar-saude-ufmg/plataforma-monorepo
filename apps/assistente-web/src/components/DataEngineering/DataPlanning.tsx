import { Alert, Chat, type ChatMessage } from '@niar/ui';
import { datasets } from './fixtures';
import type { DataPlanningProps } from './DataEngineering.types';
export function DataPlanning({ dataset, messages, onMessagesChange, error, onError, onSend, texts }: DataPlanningProps) {
  return <div className="data-engineering__stack">
    <h2>{texts.title}</h2>
    <p>{texts.description}</p>
    <Alert severity="info">{texts.notice}<br />{texts.scriptHint}</Alert>
    <p>{texts.topics}</p>
    {error && <Alert severity="error">{error}</Alert>}
    <Chat variant="fixed" title={texts.chatTitle} subtitle={texts.chatSubtitle(datasets.find(({ id }) => id === dataset)?.name ?? texts.emptyDataset)}
      messages={messages} onMessagesChange={onMessagesChange} onError={(e) => onError(e.message)} onSend={onSend} />
  </div>;
}
