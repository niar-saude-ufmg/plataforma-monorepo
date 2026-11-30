import './Home.scss';
import { Button } from '@niar/ui';
import { useNavigate } from 'react-router-dom';
import { newAssistantRoute } from '../../routes/assistant-routes';

export function Home() {
  const navigate = useNavigate();
  return <section className="assistant-next-home" aria-labelledby="assistant-next-title">
    <span className="assistant-next-home__mark" aria-hidden="true" />
    <div className="assistant-next-home__content">
      <h1 id="assistant-next-title">Assistente de pesquisa</h1>
      <p>Estruture seu projeto de pesquisa com o apoio do assistente. Preencha o formulário FIAR, escreva as seções do projeto, revise o documento e avance para a engenharia de dados.</p>
      <div className="assistant-next-home__actions">
        <Button variant="inverse" onClick={() => navigate(newAssistantRoute('/projetos/novo'))}>Iniciar projeto</Button>
        <Button variant="outlined" color="inverse" onClick={() => navigate(newAssistantRoute('/projetos'))}>Ver projetos</Button>
      </div>
    </div>
  </section>;
}
