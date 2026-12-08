import { Children, isValidElement, useEffect, useState, type ReactNode } from 'react';
import { PageContainer, type PageContainerProps } from '@niar/ui';
import './PlatformLayout.css';

export type PlatformLayoutProps = Pick<PageContainerProps, 'tabs' | 'activeItem' | 'onItemChange'> & {
  children: ReactNode;
  background?: 'gray' | 'white';
};

function Actions({ children }: { children: ReactNode }) {
  return <div className="platform-layout__actions">{children}</div>;
}

export function PlatformLayout({ children, tabs = [], activeItem, onItemChange, background = 'gray' }: PlatformLayoutProps) {
  const items = Children.toArray(children);
  const isActions = (child: ReactNode) => isValidElement(child) && child.type === Actions;
  const actions = items.filter(isActions);
  const content = items.filter((child) => !isActions(child));
  const [compact, setCompact] = useState(() => typeof window !== 'undefined' && window.innerWidth < 900);
  useEffect(() => {
    const update = () => setCompact(window.innerWidth < 900);
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);
  return <div className={`platform-layout platform-layout--${background}`}>
    <PageContainer tabs={tabs} activeItem={activeItem} onItemChange={onItemChange} showAvatar={false}
      navigation={compact ? 'sidebar' : 'tabs'}
      sidebarItems={tabs.map(({ label, value }) => ({ label: String(label), value, selected: value === activeItem }))}
      actions={actions.length ? actions : undefined}>
      {content}
    </PageContainer>
  </div>;
}

PlatformLayout.Actions = Actions;
