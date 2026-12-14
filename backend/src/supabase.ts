// ===== ЛР 9: Supabase-клиенты backend =====
// Используется только publishable key. Границу доступа задают проверенный JWT и RLS

import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'

// ЛР 9: сервер не хранит и не обновляет сессии пользователей
const serverAuthOptions = {
  autoRefreshToken: false,
  persistSession: false,
  detectSessionInUrl: false,
}

// ЛР 9: клиент только для проверки токенов (getUser); данные через него не читаются
export function createAuthClient(url: string, publishableKey: string): SupabaseClient {
  return createClient(url, publishableKey, { auth: serverAuthOptions })
}

// ЛР 9: новый клиент на каждый HTTP-запрос с JWT этого пользователя
// accessToken отдаёт уже проверенный токен — PostgreSQL видит роль authenticated и auth.uid()
// Токен не хранится в общем клиенте, поэтому запросы разных пользователей не смешиваются
export function createUserClient(
  url: string,
  publishableKey: string,
  token: string,
): SupabaseClient {
  return createClient(url, publishableKey, {
    accessToken: async () => token,
    auth: serverAuthOptions,
  })
}
