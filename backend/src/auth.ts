// ===== ЛР 9: auth middleware — проверка Bearer token через Supabase Auth =====

import type { NextFunction, Request, Response } from 'express'
import type { SupabaseClient } from '@supabase/supabase-js'
import { HttpError } from './errors.js'

// ЛР 9: данные проверенного пользователя для текущего запроса
export type AuthContext = {
  token: string
  userId: string
}

// ЛР 9: достаёт результат requireUser из res.locals (только текущий запрос)
export function getAuth(response: Response): AuthContext {
  const auth = response.locals.auth as AuthContext | undefined
  if (!auth) throw new HttpError(401, 'UNAUTHORIZED', 'Требуется вход')
  return auth
}

// ЛР 9: middleware «требуется вход»
// 1) проверяет форму заголовка Authorization: Bearer <token>
// 2) вызывает getUser(token) — сетевая проверка подписи и срока (не просто base64)
// 3) кладёт { token, userId } в res.locals
// Клиенту — всегда безопасный 401 без уточнения «истёк / подделан / удалён»
export function createRequireUser(authClient: SupabaseClient) {
  return async function requireUser(
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    const header = request.get('authorization')
    if (!header?.startsWith('Bearer ')) {
      return next(new HttpError(401, 'UNAUTHORIZED', 'Требуется вход'))
    }
    const token = header.slice('Bearer '.length).trim()
    if (!token) return next(new HttpError(401, 'UNAUTHORIZED', 'Требуется вход'))

    try {
      const { data, error } = await authClient.auth.getUser(token)
      if (error || !data.user) {
        // ЛР 9: техническая причина — в журнал, без токена
        console.warn('Auth rejected:', error?.code ?? error?.status ?? 'no user')
        return next(new HttpError(401, 'UNAUTHORIZED', 'Сессия недействительна'))
      }
      response.locals.auth = { token, userId: data.user.id } satisfies AuthContext
      next()
    } catch {
      // ЛР 9: Supabase Auth недоступен — это ошибка сервера, а не пользователя
      next(new HttpError(500, 'INTERNAL_ERROR', 'Ошибка сервера'))
    }
  }
}
