import { PlatformHome } from '@niar/shared';
import { selectAuthSelected } from '../../store/auth/auth.selectors';
import { useAppSelector } from '../../store/hooks';

export function RoleHome() {
  const user = useAppSelector(selectAuthSelected);
  if (!user) return null;
  return <PlatformHome title={`Boas vindas, ${user.name}.`}
    description="Boas-vindas à plataforma de integração do NIAR-Saúde. Aqui você poderá acessar as funcionalidades disponíveis para o seu perfil, acompanhar as etapas dos projetos de pesquisa e consultar as informações relacionadas ao fluxo de submissão, avaliação e acompanhamento na plataforma." />;
}
