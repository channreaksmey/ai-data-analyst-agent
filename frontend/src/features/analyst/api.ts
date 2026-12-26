import { USE_MOCK_API, request } from '@/services/http'
import { generateMockAnalysis } from '@/services/mock/mockAnalyst'
import type { Dataset } from '@/features/datasets/types'
import type { AnalysisResult } from './types'

export interface QueryAnalysisPayload {
  dataset: Dataset
  prompt: string
  model: string
  sessionId?: string
}

export async function queryAnalysis(payload: QueryAnalysisPayload): Promise<AnalysisResult> {
  if (USE_MOCK_API) {
    return generateMockAnalysis(payload.dataset, payload.prompt)
  }

  return request<AnalysisResult>('/analysis/query', {
    method: 'POST',
    body: JSON.stringify({
      datasetId: payload.dataset.id,
      prompt: payload.prompt,
      model: payload.model,
      sessionId: payload.sessionId,
    }),
  })
}
