// ===== ЛР 9: настройки backend из окружения =====
// Обязательные переменные проверяются при старте — сервер не запустится без них

export type AppConfig = {
  port: number
  frontendOrigin: string
  supabaseUrl: string
  supabasePublishableKey: string
  timeZone: string
}

export function loadConfig(env: NodeJS.ProcessEnv): AppConfig {
  // ЛР 9: проверка обязательных переменных
  const missing = ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY'].filter(
    (name) => !env[name]?.trim(),
  )
  if (missing.length > 0) {
    throw new Error(
      `Не заданы переменные окружения: ${missing.join(', ')}. ` +
        'Создайте backend/.env по образцу backend/.env.example.',
    )
  }

  const timeZone = env.APP_TIME_ZONE?.trim() || 'Europe/Chisinau'
  // ЛР 9: проверка, что часовой пояс существует
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone })
  } catch {
    throw new Error(`Неизвестный часовой пояс APP_TIME_ZONE: ${timeZone}`)
  }

  return {
    // ЛР 8: порт и адрес frontend
    port: Number(env.PORT ?? 3000),
    frontendOrigin: env.FRONTEND_ORIGIN ?? 'http://localhost:5173',
    // ЛР 9: проект Supabase (только publishable key, не secret/service_role)
    supabaseUrl: env.SUPABASE_URL!.trim(),
    supabasePublishableKey: env.SUPABASE_PUBLISHABLE_KEY!.trim(),
    timeZone,
  }
}
