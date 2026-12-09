import { useId, type ReactNode } from 'react';
import './PlatformHome.css';

export type PlatformHomeProps = { title: ReactNode; description: ReactNode; children?: ReactNode; variant?: 'welcome' | 'introduction' };

function Actions({ children }: { children: ReactNode }) {
  return <div className="platform-home__actions">{children}</div>;
}

export function PlatformHome({ title, description, children, variant = 'welcome' }: PlatformHomeProps) {
  const titleId = useId();
  return <section className={`platform-home platform-home--${variant}`} aria-labelledby={titleId}>
    <span className="platform-home__mark" aria-hidden="true" />
    <div className="platform-home__content">
      <h1 id={titleId} className="platform-home__title">{title}</h1>
      <p className="platform-home__description">{description}</p>
      {children}
    </div>
  </section>;
}

PlatformHome.Actions = Actions;
