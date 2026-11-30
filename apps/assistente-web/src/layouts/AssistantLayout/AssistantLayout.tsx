import { useEffect, useState } from 'react';
import { Button, NiarProvider, PageContainer } from '@niar/ui';
import { APP_ROUTES } from '@niar/config';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { newAssistantRoute, researcherPlatformRoute } from '../../routes/assistant-routes';
import '../../styles/niar.css';
import './AssistantLayout.scss';

const tabs = [
  { label: 'Início', value: newAssistantRoute() },
  { label: 'Projetos', value: newAssistantRoute('/projetos') },
  { label: 'Informações', value: newAssistantRoute('/informacoes') },
];

export function AssistantLayout() {
  const [compact, setCompact] = useState(() => window.innerWidth < 900);
  useEffect(() => {
    const updateCompact = () => setCompact(window.innerWidth < 900);
    window.addEventListener('resize', updateCompact);
    return () => window.removeEventListener('resize', updateCompact);
  }, []);
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  if (loading) return <p role="status">Carregando...</p>;
  if (!user) return <Navigate to={APP_ROUTES.login} replace />;
  if (user.role !== 'researcher') return <Navigate to={APP_ROUTES.admin} replace />;
  const activeItem = tabs.slice(1).find(({ value }) => pathname === value || pathname.startsWith(`${value}/`))?.value ?? tabs[0].value;

  return (
    <NiarProvider>
      <div className="assistant-next">
        <PageContainer tabs={tabs} navigation={compact ? 'sidebar' : 'tabs'}
          sidebarItems={tabs.map(({ label, value }) => ({ label, value, selected: value === activeItem }))} activeItem={activeItem} onItemChange={navigate} showAvatar={false}
          actions={<div className="assistant-next-header-actions">
            <Button variant="outlined" color="secondary" size="small" href={researcherPlatformRoute()}>Plataforma</Button>
            <Button variant="outlined" size="small" onClick={() => { logout(); navigate(APP_ROUTES.login, { replace: true }); }}>Sair</Button>
          </div>}>
          <Outlet />
        </PageContainer>
      </div>
    </NiarProvider>
  );
}
