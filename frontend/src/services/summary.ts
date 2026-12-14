// ===== ЛР 8: запрос сводки к собственному backend API =====
// ЛР 9: браузер больше не присылает список — сервер сам загружает строки пользователя
//       из Supabase: GET /api/summary?from&to с Bearer token

import { apiFetch } from './api'

// ЛР 8: показатели сводки
// ЛР 9: + total (сколько заданий в периоде), период и «сегодня» сервера
export type AssignmentSummary = {
  active: number
  completed: number
  overdue: number
  total: number
  from: string
  to: string
  today: string
}

// ЛР 9: период по сроку сдачи (обе границы включаются)
export type SummaryRange = {
  from: string
  to: string
}

// ЛР 8: проверка ответа во время выполнения (TypeScript не проверяет JSON из сети)
function isSummary(value: unknown): value is AssignmentSummary {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return (
    ['active', 'completed', 'overdue', 'total'].every(
      (key) => typeof v[key] === 'number' && Number.isInteger(v[key]) && (v[key] as number) >= 0,
    ) &&
    ['from', 'to', 'today'].every((key) => typeof v[key] === 'string')
  )
}

// ЛР 9: GET /api/summary — личная сводка по данным из БД
export async function getAssignmentSummary(
  range: SummaryRange,
  accessToken: string,
): Promise<AssignmentSummary> {
  const query = new URLSearchParams({ from: range.from, to: range.to })
  const data = await apiFetch<unknown>(`/api/summary?${query}`, accessToken)
  if (!isSummary(data)) {
    throw new Error('API вернул сводку неожиданного формата.')
  }
  return data
}
