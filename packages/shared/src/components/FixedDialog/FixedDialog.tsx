import { Dialog } from '@niar/ui';
import { Children, isValidElement, type ReactNode } from 'react';

export type FixedDialogProps = {
  open: boolean;
  title: ReactNode;
  children: ReactNode;
  onClose: () => void;
  ariaLabel?: string;
  minWidth?: string;
};

function Actions({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export function FixedDialog({
  open,
  title,
  children,
  onClose,
  ariaLabel = 'Ação obrigatória',
  minWidth = '360px',
}: FixedDialogProps) {
  const items = Children.toArray(children);
  const isActions = (child: ReactNode) => isValidElement(child) && child.type === Actions;
  const actions = items.filter(isActions);
  const content = items.filter((child) => !isActions(child));
  return (
    <Dialog
      open={open}
      title={title}
      aria-label={ariaLabel}
      onClose={onClose}
      showCloseButton={false}
      minWidth={minWidth}
      closeOnBackdropClick={false}
      disableEscapeKeyDown={true}
      actions={actions}
    >
      {content}
    </Dialog>
  );
}

FixedDialog.Actions = Actions;
