import { APP_ROUTES } from '@niar/config';
import { assistantRoute } from '../routes';

export const newAssistantRoute = (path = '') => assistantRoute(`/novo${path}`);

export const researcherPlatformRoute = (section: 'home' | 'projetos' = 'home') =>
  `${APP_ROUTES.admin}/pesquisador/${section}`;
