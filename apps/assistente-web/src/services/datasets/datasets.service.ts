import type { DatasetSchema, DatasetSummary } from '../../types/assistant.types';
import { request } from '../http';

export const listDatasetsRequest = () => request<DatasetSummary[]>('/cleaning/datasets');
export const getSchemaRequest = (datasetId: number) =>
  request<DatasetSchema>(`/cleaning/datasets/${datasetId}/schema`);
