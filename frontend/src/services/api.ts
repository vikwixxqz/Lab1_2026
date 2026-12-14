// ===== ЛР 9: общий helper запросов к собственному Node API =====
// Токен передаётся в заголовке Authorization: Bearer … прямо перед запросом.
// Токен берётся из актуальной Session (useAuth обновляет её при refresh) и нигде не сохраняется

// ЛР 8: адрес API из окружения — порт меняется без правки кода
const apiBaseUrl = import.meta.env.VITE_API_BASE_URL

// ЛР 9: ошибка API с HTTP-статусом, кодом и ошибками полей из конверта { error }
export class ApiError extends Error {
  status: number
  code: string
  fields: Record<string, string>

  constructor(status: number, code: string, message: string, fields: Record<string, string> = {}) {
    super(message)
    this.status = status
    this.code = code
    this.fields = fields
  }
}

// ЛР 9: безопасно достаёт { code, message, fields } из ответа об ошибке
function parseErrorBody(payload: unknown): { code?: string; message?: string; fields?: Record<string, string> } {
  if (typeof payload !== 'object' || payload === null || !('error' in payload)) return {}
  const error = payload.error
  if (typeof error !== 'object' || error === null) return {}
  const e = error as Record<string, unknown>
  const fields: Record<string, string> = {}
  if (typeof e.fields === 'object' && e.fields !== null) {
    for (const [key, value] of Object.entries(e.fields)) {
      if (typeof value === 'string') fields[key] = value
    }
  }
  return {
    code: typeof e.code === 'string' ? e.code : undefined,
    message: typeof e.message === 'string' ? e.message : undefined,
    fields,
  }
}

// ЛР 9: запрос к API с Bearer token; возвращает data из конверта { data }
export async function apiFetch<T>(
  path: string,
  accessToken: string,
  init: RequestInit = {},
): Promise<T> {
  if (!apiBaseUrl) {
    throw new ApiError(0, 'CONFIG', 'Не задан VITE_API_BASE_URL в frontend/.env.local')
  }

  let response: Response
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
        ...init.headers,
      },
    })
  } catch {
    // ЛР 8: сеть или backend недоступны — fetch бросает ошибку без ответа
    throw new ApiError(
      0,
      'NETWORK',
      'API недоступен: запустите backend (npm run dev в папке backend).',
    )
  }

  const payload: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const { code, message, fields } = parseErrorBody(payload)
    // ЛР 9: 401 — сессия истекла или недействительна (сам токен не показываем)
    if (response.status === 401) {
      throw new ApiError(401, code ?? 'UNAUTHORIZED', 'Сессия истекла. Войдите снова.')
    }
    throw new ApiError(
      response.status,
      code ?? 'HTTP_ERROR',
      message ?? `Ошибка API: ${response.status}`,
      fields,
    )
  }
  if (typeof payload !== 'object' || payload === null || !('data' in payload)) {
    throw new ApiError(response.status, 'BAD_RESPONSE', 'API вернул ответ неожиданного формата.')
  }
  return payload.data as T
}
