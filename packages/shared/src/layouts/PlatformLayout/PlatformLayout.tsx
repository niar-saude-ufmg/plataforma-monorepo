import { useEffect, useState, type ReactNode } from 'react';
import { PageContainer, type PageContainerProps } from '@niar/ui';
import './PlatformLayout.css';

export type PlatformLayoutProps = Pick<PageContainerProps, 'tabs' | 'activeItem' | 'onItemChange'> & {
  children: ReactNode;
  actions?: ReactNode;
  background?: 'gray' | 'white';
};

export function PlatformLayout({ children, actions, tabs = [], activeItem, onItemChange, background = 'gray' }: PlatformLayoutProps) {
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
      actions={actions ? <div className="platform-layout__actions">{actions}</div> : undefined}>
      {children}
    </PageContainer>
  </div>;
}
