import { ApiError, USE_MOCK_API, request } from '@/services/http'
import { parseUploadedFile } from '@/services/mock/sampleDatasets'
import type { Dataset } from './types'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api'

export async function fetchDatasets(): Promise<Dataset[]> {
  return request<Dataset[]>('/datasets')
}

export async function uploadDatasetFile(file: File): Promise<Dataset> {
  if (USE_MOCK_API) {
    return parseUploadedFile(file)
  }

  const formData = new FormData()
  formData.append('file', file)

  const response = await fetch(`${API_BASE_URL}/datasets/upload`, {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    throw new ApiError(response.status, `Upload failed with status ${response.status}`)
  }

  return (await response.json()) as Dataset
}

export async function deleteDatasetById(id: string): Promise<void> {
  if (USE_MOCK_API) return
  await request<void>(`/datasets/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
