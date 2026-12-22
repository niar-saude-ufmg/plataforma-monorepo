import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { formatQuestionnaireVersion } from '@niar/contracts';
import { Button } from '@niar/ui';
import { QuestionnairePreview } from '../../components/QuestionnairePreview';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { fetchQuestionnaire } from '../../store/questionnaires/questionnaires.api';
import { selectQuestionnairesDetail, selectQuestionnairesSelected } from '../../store/questionnaires/questionnaires.selectors';
import { setSelectedQuestionnaire } from '../../store/questionnaires/questionnaires.slice';

export function QuestionnaireView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const detail = useAppSelector(selectQuestionnairesDetail);
  const selected = useAppSelector(selectQuestionnairesSelected);
  const questionnaireId = Number(id);
  const validId = Number.isSafeInteger(questionnaireId) && questionnaireId > 0;

  useEffect(() => {
    if (!validId) return;
    void dispatch(fetchQuestionnaire(questionnaireId));
    return () => { dispatch(setSelectedQuestionnaire(null)); };
  }, [dispatch, questionnaireId, validId]);

  const back = () => navigate('..');
  const retry = () => { void dispatch(fetchQuestionnaire(questionnaireId)); };

  return <section aria-label="Visualização do artefato FIAR">
    <Button variant="outlined" onClick={back}>Voltar à lista</Button>
    {!validId ? <p>Artefato FIAR inválido.</p> : detail.status === 'failed' ? <div role="alert">
      <p>{detail.error?.message ?? 'Não foi possível carregar o artefato FIAR.'}</p>
      <Button variant="outlined" onClick={retry}>Tentar novamente</Button>
    </div> : detail.status !== 'succeeded' || selected?.id !== questionnaireId ? <p role="status">Carregando artefato FIAR...</p> : <>
      {!selected.useInProject && <h2>{selected.title} — versão {formatQuestionnaireVersion(selected.version)}</h2>}
      <QuestionnairePreview definition={selected.definitionJson} useInProject={selected.useInProject} />
    </>}
  </section>;
}
