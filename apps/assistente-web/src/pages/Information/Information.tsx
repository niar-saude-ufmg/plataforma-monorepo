import './Information.scss';
import { Alert, Card, PageIntro } from '@niar/ui';
import { DATASET_SYNTHETIC_ALERT, DOC_SECTIONS, DOC_SECTION_DESCRIPTIONS } from '../../constants';

export function Information() {
  return <div className="assistant-next-page assistant-next-information">
    <PageIntro title="Informações" description="Conheça o assistente, o formulário FIAR, as seções do projeto e a engenharia de dados." />
    <Card variant="outlined">
      <h2>Sobre o NIAR-Saúde</h2>
      <p>O NIAR-Saúde (Núcleo de Inteligência Artificial Responsável para a Saúde) é uma iniciativa do Departamento de Ciência da Computação da UFMG voltada ao desenvolvimento e uso responsável de inteligência artificial em saúde pública.</p>
      <p>Este assistente apoia pesquisadores na documentação estruturada de projetos de ciência de dados em saúde no âmbito do SUS, com conversa guiada por seção, exportação do documento do projeto e geração assistida do script de engenharia de dados (data_clean.py).</p>
      <p>Comece pelo formulário FIAR, escreva as seções do projeto com o apoio do assistente, revise o documento e avance para a engenharia de dados.</p>
    </Card>
    <Card variant="outlined">
      <h2>Formulário de entrada FIAR</h2>
      <p>O formulário reúne as informações iniciais sobre o projeto e suas tarefas de inteligência artificial. Suas respostas ajudam a contextualizar a pesquisa e apoiam o comitê na avaliação do projeto.</p>
      <p>Informe os objetivos do projeto, a equipe e as pessoas responsáveis, os dados utilizados e o uso previsto de cada tarefa de IA. Quando houver mais de uma tarefa, descreva as particularidades de cada uma nos campos correspondentes.</p>
      <p>O preenchimento vem antes da escrita das seções do projeto. Na etapa de revisão, confira se as respostas do formulário e o texto do projeto estão completos e coerentes entre si.</p>
      <Alert severity="info">O formulário não substitui Data Card, Model Card, aprovação ética ou outros documentos. Quando solicitado, indique onde esses materiais estão disponíveis.</Alert>
    </Card>
    <Card variant="outlined">
      <h2>Seções do projeto de pesquisa</h2>
      <p>Cada seção orienta um aspecto do estudo e ajuda a construir o documento do projeto e o planejamento da engenharia de dados.</p>
      <dl className="assistant-next-information__sections">
        {DOC_SECTIONS.map(({ key, label }) => <div key={key}><dt>{label}</dt><dd>{DOC_SECTION_DESCRIPTIONS[key]}</dd></div>)}
      </dl>
    </Card>
    <Card variant="outlined">
      <h2>Engenharia de dados e o script</h2>
      <p>Após revisar o documento do projeto, a engenharia de dados conduz o planejamento e a geração do script data_clean.py com base no esquema do conjunto vinculado e no conteúdo do projeto.</p>
      <div className="assistant-next-information__engineering">
        <div><h3>Fluxo da engenharia de dados</h3><ol>{['Selecionar conjunto', 'Explorar dados', 'Discussão de planejamento', 'Rascunho do script', 'Validação', 'Submeter'].map((label) => <li key={label}>{label}</li>)}</ol></div>
        <div><h3>Como o script é desenvolvido</h3>
          <p>Rascunho inicial: gerado a partir das seções do projeto vinculado (fontes, variáveis e métodos) e dos metadados do conjunto de dados.</p>
          <p>Discussão de planejamento: o assistente conduz perguntas sobre objetivo, coorte, filtros, junções e transformações, referenciando tabelas e colunas reais do esquema.</p>
          <p>Geração do script: código Python com pandas e SQLAlchemy, sem operações DDL; cada execução parte das tabelas fonte originais.</p>
          <p>Validação: verificação estática do script antes da submissão ou exportação.</p>
        </div>
      </div>
      <Alert severity="info">{DATASET_SYNTHETIC_ALERT}</Alert>
    </Card>
  </div>;
}
