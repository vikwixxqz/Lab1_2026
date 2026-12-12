// ===== ЛР 8: запрос сводки к собственному backend API =====
// Отправляются только поля, нужные расчёту: status и dueDate (без owner_id, email, токенов)

import type { Assignment } from '../types/assignment'

// ЛР 8: показатели, которые возвращает POST /api/summary/assignments
export type AssignmentSummary = {
  active: number
  completed: number
  overdue: number
}

// ЛР 8: адрес API из окружения — порт меняется без правки кода
const apiBaseUrl = import.meta.env.VITE_API_BASE_URL

// ЛР 8: проверка ответа во время выполнения (TypeScript не проверяет JSON из сети)
function isSummary(value: unknown): value is AssignmentSummary {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return ['active', 'completed', 'overdue'].every(
    (key) => typeof v[key] === 'number' && Number.isInteger(v[key]) && (v[key] as number) >= 0,
  )
}

// ЛР 8: текст ошибки из конверта { error: { message } }, если он есть
function errorMessageOf(payload: unknown): string | null {
  if (typeof payload !== 'object' || payload === null || !('error' in payload)) return null
  const error = payload.error
  if (typeof error !== 'object' || error === null || !('message' in error)) return null
  return typeof error.message === 'string' ? error.message : null
}

// ЛР 8: POST /api/summary/assignments — возвращает сводку или бросает понятную ошибку
export async function getAssignmentSummary(
  items: Assignment[],
): Promise<AssignmentSummary> {
  if (!apiBaseUrl) {
    throw new Error('Не задан VITE_API_BASE_URL в frontend/.env.local')
  }

  let response: Response
  try {
    response = await fetch(`${apiBaseUrl}/api/summary/assignments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: items.map(({ status, dueDate }) => ({ status, dueDate })),
      }),
    })
  } catch {
    // ЛР 8: сеть или backend недоступны — fetch бросает ошибку без ответа
    throw new Error(
      'API сводки недоступен: запустите backend (npm run dev в папке backend). ' +
        'Задания в Supabase продолжают работать.',
    )
  }

  const payload: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(errorMessageOf(payload) ?? `Ошибка API: ${response.status}`)
  }
  const data = typeof payload === 'object' && payload !== null && 'data' in payload
    ? payload.data
    : null
  if (!isSummary(data)) {
    throw new Error('API вернул ответ неожиданного формата.')
  }
  return data
}
