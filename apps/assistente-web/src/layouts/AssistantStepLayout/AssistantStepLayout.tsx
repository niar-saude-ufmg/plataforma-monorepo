import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import './AssistantStepLayout.scss';

export type AssistantStepLayoutProps = { children: ReactNode };

function Navigation(props: ComponentPropsWithoutRef<'nav'>) {
  return <nav {...props} className="assistant-step-layout__navigation" />;
}

function Content(props: ComponentPropsWithoutRef<'div'>) {
  return <div {...props} className="assistant-step-layout__content" />;
}

function Actions({ children }: AssistantStepLayoutProps) {
  return <div className="assistant-step-layout__actions">{children}</div>;
}

function Aside({ children }: AssistantStepLayoutProps) {
  return <div className="assistant-step-layout__aside">{children}</div>;
}

/** Named regions keep the layout independent of each step's content and behavior. */
export function AssistantStepLayout({ children }: AssistantStepLayoutProps) {
  return <div className="assistant-step-layout">{children}</div>;
}

AssistantStepLayout.Navigation = Navigation;
AssistantStepLayout.Content = Content;
AssistantStepLayout.Actions = Actions;
AssistantStepLayout.Aside = Aside;
