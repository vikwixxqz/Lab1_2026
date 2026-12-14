// ===== ЛР 8: ошибка с HTTP-кодом для единого формата ответа =====
// { error: { code, message } } — code для программы, message для человека
// ЛР 9: + необязательный fields — ошибки отдельных полей формы

export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields?: Record<string, string>, // ЛР 9: ошибки по полям
  ) {
    super(message)
  }
}

// ЛР 9: ошибка проверки входных данных (400)
export function validationError(
  message: string,
  fields?: Record<string, string>,
): HttpError {
  return new HttpError(400, 'VALIDATION_ERROR', message, fields)
}

// ЛР 9: перевод ошибок Supabase/PostgreSQL в безопасные ответы API
// SQL и внутренние детали базы клиенту не отправляются
export function mapSupabaseError(error: { code?: string; message?: string }): HttpError {
  switch (error.code) {
    case '23503': // нарушен внешний ключ — курса нет в справочнике
      return validationError('Выбранного курса нет в справочнике', {
        courseId: 'Курс не найден',
      })
    case '23514': // нарушено ограничение CHECK
    case '23502': // NOT NULL
    case '22P02': // неверный формат значения
    case '22007': // неверная дата
    case '22008':
      return validationError('Данные не прошли проверку базы данных')
    case '23505': // нарушение UNIQUE — реальный конфликт
      return new HttpError(409, 'CONFLICT', 'Такая запись уже существует')
    case '42501': // RLS / нет прав
      return new HttpError(403, 'FORBIDDEN', 'Нет доступа к этой операции')
    case 'PGRST301': // токен отклонён базой (истёк или неверный)
    case 'PGRST303':
      return new HttpError(401, 'UNAUTHORIZED', 'Сессия недействительна')
    default:
      // ЛР 9: недоступность сервиса и прочее — 500; в журнал пишем только код
      console.error('Supabase error code:', error.code ?? 'unknown')
      return new HttpError(500, 'INTERNAL_ERROR', 'Ошибка сервера')
  }
}
