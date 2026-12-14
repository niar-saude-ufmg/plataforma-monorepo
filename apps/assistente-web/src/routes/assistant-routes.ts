import { APP_ROUTES } from '@niar/config';

export const assistantRoute = (path = '') => `${APP_ROUTES.assistant}${path}`;

export const researcherPlatformRoute = (section: 'home' | 'projetos' = 'home') =>
  `${APP_ROUTES.admin}/pesquisador/${section}`;
