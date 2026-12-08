import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { ChatBox } from "@mui/x-chat";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { IconButton } from "../IconButton/IconButton";
import { niar } from "../../tokens";
import { chatLocaleText, type ChatLocaleText } from "./Chat.locale";
export type { ChatLocaleText } from "./Chat.locale";
import { createChatAdapter, fromMuiMessage, toMuiMessage } from "./Chat.adapter";
import {
  chatBodyStyles,
  chatBoxStyles,
  chatHeaderStyles,
  chatSurfaceStyles,
} from "./Chat.styles";

export type ChatVariant = "fixed" | "floating";
type ChatFloatingState = "minimized" | "open" | "maximized";
export type ChatMessage = {
  id: number | string;
  role: string;
  content: string;
  created_at?: string;
  channel?: string;
  section_key?: string | null;
};

export type ChatProps = {
  messages?: readonly ChatMessage[];
  onSend: (content: string) => Promise<ChatMessage>;
  onMessagesChange?: (messages: ChatMessage[]) => void;
  onError?: (error: Error) => void;
  onMinimize?: () => void;
  onMaximize?: () => void;
  onRestore?: () => void;
  variant?: ChatVariant;
  open?: boolean;
  position?: "left" | "right";
  draggable?: boolean;
  onPositionChange?: (position: 'left' | 'right') => void;
  className?: string;
  title?: string;
  subtitle?: string;
  disabled?: boolean;
  localeText?: ChatLocaleText;
  roleDisplayNames?: { user?: string; assistant?: string; system?: string };
  "aria-label"?: string;
};

const noMessages: readonly ChatMessage[] = [];

function ChatContent({
  messages = noMessages,
  onSend,
  onMessagesChange,
  onError,
  localeText,
  roleDisplayNames,
  disabled,
}: ChatProps) {
  const incoming = useMemo(() => messages.map((message) => toMuiMessage(message, "chat")), [messages]);
  const [history, setHistory] = useState(incoming);
  const [draft, setDraft] = useState("");
  const lastSent = useRef("");
  const currentValue = draft;
  const currentValueRef = useRef(currentValue);
  currentValueRef.current = currentValue;
  const adapter = useMemo(() => createChatAdapter(async (content) => {
    lastSent.current = content;
    return onSend(content);
  }), [onSend]);

  useEffect(() => setHistory(incoming), [incoming]);

  const changeValue = (next: string) => setDraft(next);

  return (
    <ChatBox
      adapter={adapter}
      messages={history}
      onMessagesChange={(next) => {
        setHistory(next);
        onMessagesChange?.(next.map(fromMuiMessage));
      }}
      initialConversations={[{ id: "chat", title: localeText?.threadLandmarkLabel ?? chatLocaleText.threadLandmarkLabel }]}
      initialActiveConversationId="chat"
      composerValue={currentValue}
      onComposerValueChange={changeValue}
      onError={(error) => {
        if (!currentValueRef.current) changeValue(lastSent.current);
        onError?.(new Error(error.message));
      }}
      slots={{ messageAvatar: null }}
      slotProps={{ composerRoot: { disabled } }}
      variant="default"
      localeText={{
        ...chatLocaleText,
        ...localeText,
      }}
      roleDisplayNames={{
        user: localeText?.messageAuthorUserLabel ?? chatLocaleText.messageAuthorUserLabel,
        assistant: localeText?.messageAuthorAssistantLabel ?? chatLocaleText.messageAuthorAssistantLabel,
        system: localeText?.messageAuthorSystemLabel ?? chatLocaleText.messageAuthorSystemLabel,
        ...roleDisplayNames,
      }}
      features={{ attachments: false, helperText: false, conversationHeader: false, streamingIndicator: true }}
      sx={chatBoxStyles}
    />
  );
}

export function Chat({
  variant = "fixed",
  open,
  position = "right",
  draggable = false,
  onPositionChange,
  className,
  onMinimize,
  onMaximize,
  onRestore,
  title = "Assistente",
  subtitle,
  localeText,
  roleDisplayNames,
  "aria-label": ariaLabel,
  ...chatProps
}: ChatProps) {
  const [internalState, setInternalState] = useState<ChatFloatingState>("open");
  const [currentPosition, setCurrentPosition] = useState(position);
  const dragStart = useRef<number | null>(null);
  const dragOrigin = useRef(0);
  const [dragOffset, setDragOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const snapFrom = useRef<number | null>(null);
  useEffect(() => setCurrentPosition(position), [position]);
  const state = variant !== 'floating' ? 'open' : open === false ? 'minimized' : open === true && internalState === 'minimized' ? 'open' : internalState;
  const minimized = state === "minimized";
  const lastExpanded = useRef<"open" | "maximized">("open");
  const previousState = useRef(state);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const restoreRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const bodyId = useId();
  const labels = { ...chatLocaleText, ...localeText };
  const canMove = draggable && variant === 'floating' && state !== 'maximized';
  useLayoutEffect(() => {
    const element = surfaceRef.current;
    const from = snapFrom.current;
    snapFrom.current = null;
    if (!element || from === null || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    element.animate?.([
      { transform: `translateX(${from - element.getBoundingClientRect().left}px)` },
      { transform: 'translateX(0)' },
    ], { duration: 220, easing: 'ease-out' });
  }, [currentPosition, dragging]);
  const moveTo = (side: 'left' | 'right') => {
    if (side === currentPosition) return;
    setCurrentPosition(side);
    onPositionChange?.(side);
  };

  useEffect(() => {
    if (state !== "minimized") lastExpanded.current = state;
    if (previousState.current === state) return;
    previousState.current = state;
    if (state === "minimized") restoreRef.current?.focus();
    else surfaceRef.current?.querySelector<HTMLTextAreaElement>("textarea")?.focus();
  }, [state]);

  const changeState = (next: ChatFloatingState) => {
    if (open === undefined || next !== 'minimized') setInternalState(next);
    if (next === "minimized") onMinimize?.();
    else if (state === "minimized" || next === "open") onRestore?.();
    else onMaximize?.();
  };

  return (
    <Box
      className={className}
      ref={surfaceRef}
      role="region"
      aria-labelledby={ariaLabel ? undefined : titleId}
      aria-label={ariaLabel}
      sx={[
        chatSurfaceStyles(variant, state, currentPosition),
        { transform: dragging ? `translateX(${dragOffset}px)` : undefined },
      ].flat()}
    >
      <Box
        sx={[...(Array.isArray(chatHeaderStyles) ? chatHeaderStyles : [chatHeaderStyles]), ...(canMove ? [{ cursor: dragging ? 'grabbing' : 'grab', touchAction: 'none', userSelect: 'none' }] : [])]}
        tabIndex={canMove ? 0 : undefined}
        aria-label={canMove ? 'Mover chat: use as setas esquerda e direita ou arraste o cabeçalho' : undefined}
        onKeyDown={(event) => {
          if (!canMove || event.target !== event.currentTarget) return;
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            moveTo(event.key === 'ArrowLeft' ? 'left' : 'right');
          }
        }}
        onPointerDown={(event) => {
          if (!canMove || event.button !== 0 || (event.target as HTMLElement).closest('button')) return;
          dragStart.current = event.clientX;
          surfaceRef.current?.getAnimations?.().forEach((animation) => animation.cancel());
          dragOrigin.current = surfaceRef.current?.getBoundingClientRect().left ?? 0;
          setDragging(true);
          setDragOffset(0);
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (dragStart.current === null || !canMove) return;
          const width = surfaceRef.current?.getBoundingClientRect().width ?? 0;
          const nextLeft = Math.max(0, Math.min(window.innerWidth - width, dragOrigin.current + event.clientX - dragStart.current));
          setDragOffset(nextLeft - dragOrigin.current);
        }}
        onPointerUp={(event) => {
          const start = dragStart.current;
          dragStart.current = null;
          snapFrom.current = surfaceRef.current?.getBoundingClientRect().left ?? null;
          setDragging(false);
          setDragOffset(0);
          if (start === null || !canMove || Math.abs(event.clientX - start) < 40) return;
          moveTo(event.clientX > start ? 'right' : 'left');
        }}
        onPointerCancel={() => {
          dragStart.current = null;
          snapFrom.current = surfaceRef.current?.getBoundingClientRect().left ?? null;
          setDragging(false);
          setDragOffset(0);
        }}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography id={titleId} component="h2" variant="subtitle1" noWrap>
            {title}
          </Typography>
          {subtitle && !minimized && (
            <Typography variant="body2" color="text.secondary">
              {subtitle}
            </Typography>
          )}
        </Box>
        {variant === "floating" && (
          <Box sx={{ display: "flex", gap: niar.spacing["2xs"], flexShrink: 0 }}>
            {minimized ? (
              <IconButton
                ref={restoreRef}
                name="expandLess"
                aria-label={labels.restoreChatLabel}
                aria-controls={bodyId}
                aria-expanded={false}
                onClick={() => changeState(lastExpanded.current)}
              />
            ) : (
              <>
                <IconButton
                  name={state === "maximized" ? "closeFullscreen" : "openInFull"}
                  aria-label={state === "maximized" ? labels.restoreChatSizeLabel : labels.maximizeChatLabel}
                  aria-controls={bodyId}
                  onClick={() => changeState(state === "maximized" ? "open" : "maximized")}
                />
                <IconButton
                  name="minimize"
                  aria-label={labels.minimizeChatLabel}
                  aria-controls={bodyId}
                  aria-expanded={true}
                  onClick={() => changeState("minimized")}
                />
              </>
            )}
          </Box>
        )}
      </Box>
      <Box id={bodyId} hidden={minimized} sx={chatBodyStyles}>
        <ChatContent
          {...chatProps}
          localeText={localeText}
          roleDisplayNames={roleDisplayNames}
        />
      </Box>
    </Box>
  );
}
