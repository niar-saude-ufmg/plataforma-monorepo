import { PlatformHome } from '@niar/shared';
import { Button } from '@niar/ui';
import { useNavigate } from 'react-router-dom';
import { newAssistantRoute } from '../../routes/assistant-routes';

export function Home() {
  const navigate = useNavigate();
  return <PlatformHome variant="introduction" title="Assistente de pesquisa"
    description="Estruture seu projeto de pesquisa com o apoio do assistente. Preencha o formulário FIAR, escreva as seções do projeto, revise o documento e avance para a engenharia de dados."
  >
    <PlatformHome.Actions>
      <Button variant="inverse" onClick={() => navigate(newAssistantRoute('/projetos/novo'))}>Iniciar projeto</Button>
      <Button variant="outlined" color="inverse" onClick={() => navigate(newAssistantRoute('/projetos'))}>Ver projetos</Button>
    </PlatformHome.Actions>
  </PlatformHome>;
}
