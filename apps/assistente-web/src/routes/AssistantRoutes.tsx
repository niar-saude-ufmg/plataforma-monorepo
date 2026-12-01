import { Navigate, Route, Routes } from 'react-router-dom';
import { AssistantLayout } from '../layouts/AssistantLayout/AssistantLayout';
import { Home } from '../pages/Home/Home';
import { Information } from '../pages/Information/Information';
import { Project } from '../pages/Project/Project';
import { Projects } from '../pages/Projects/Projects';
import { newAssistantRoute } from './assistant-routes';

export function AssistantRoutes() {
  return <Routes>
    <Route element={<AssistantLayout />}>
      <Route index element={<Home />} />
      <Route path="projetos" element={<Projects />} />
      <Route path="projetos/novo" element={<Project />} />
      <Route path="projetos/:id" element={<Project />} />
      <Route path="informacoes" element={<Information />} />
      <Route path="*" element={<Navigate to={newAssistantRoute()} replace />} />
    </Route>
  </Routes>;
}
