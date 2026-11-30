import { useId, type ReactNode } from 'react';
import './PlatformHome.css';

export type PlatformHomeProps = { title: ReactNode; description: ReactNode; actions?: ReactNode; variant?: 'welcome' | 'introduction' };

export function PlatformHome({ title, description, actions, variant = 'welcome' }: PlatformHomeProps) {
  const titleId = useId();
  return <section className={`platform-home platform-home--${variant}`} aria-labelledby={titleId}>
    <span className="platform-home__mark" aria-hidden="true" />
    <div className="platform-home__content">
      <h1 id={titleId} className="platform-home__title">{title}</h1>
      <p className="platform-home__description">{description}</p>
      {actions && <div className="platform-home__actions">{actions}</div>}
    </div>
  </section>;
}
