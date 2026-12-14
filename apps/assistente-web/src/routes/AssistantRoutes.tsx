import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { APP_ROUTES } from '@niar/config';
import { AssistantLayout } from '../layouts/AssistantLayout/AssistantLayout';
import { Home } from '../pages/Home/Home';
import { Information } from '../pages/Information/Information';
import { Project } from '../pages/Project/Project';
import { Projects } from '../pages/Projects/Projects';
import { assistantRoute } from './assistant-routes';

function LegacyAssistantRedirect() {
  const { pathname, search, hash } = useLocation();
  const path = pathname.replace(`${APP_ROUTES.assistant}/novo`, '');

  return <Navigate to={`${APP_ROUTES.assistant}${path}${search}${hash}`} replace />;
}

export function AssistantRoutes() {
  return <Routes>
    <Route path="novo/*" element={<LegacyAssistantRedirect />} />
    <Route element={<AssistantLayout />}>
      <Route index element={<Home />} />
      <Route path="projetos" element={<Projects />} />
      <Route path="projetos/novo" element={<Project />} />
      <Route path="projetos/:id" element={<Project />} />
      <Route path="informacoes" element={<Information />} />
      <Route path="*" element={<Navigate to={assistantRoute()} replace />} />
    </Route>
  </Routes>;
}
