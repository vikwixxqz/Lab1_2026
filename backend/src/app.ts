// ===== ЛР 8: Express-приложение — middleware, маршруты, обработчики 404/500 =====
// Создаётся функцией, чтобы HTTP-тесты могли запустить его на свободном порту

import express from 'express'
import type { ErrorRequestHandler } from 'express'
import cors from 'cors'
import { HttpError } from './errors.js'
import { calculateAssignmentSummary, parseSummaryBody } from './summary.js'

export function createApp(frontendOrigin: string) {
  const app = express()

  // ЛР 8: CORS — браузер со страницы frontend может читать ответы API
  // (это не авторизация: curl и другие клиенты не блокируются)
  app.use(cors({
    origin: frontendOrigin,
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type'],
  }))

  // ЛР 8: разбор JSON-тела с ограничением размера
  app.use(express.json({ limit: '100kb' }))

  // ЛР 8: проверка, что API запущен (значения окружения не возвращаются)
  app.get('/api/health', (_request, response) => {
    response.status(200).json({ status: 'ok' })
  })

  // ЛР 8: сводка по присланному набору заданий; поддерживается kind = assignments
  // Данные не сохраняются и Supabase не читается (это появится в ЛР 9)
  app.post('/api/summary/:kind', (request, response) => {
    if (request.params.kind !== 'assignments') {
      throw new HttpError(404, 'NOT_FOUND', 'Вид сводки не найден')
    }

    const items = parseSummaryBody(request.body)
    // ЛР 8: опорная дата — сегодня по UTC (правила часовых поясов — в ЛР 9)
    const today = new Date().toISOString().slice(0, 10)
    const data = calculateAssignmentSummary(items, today)
    response.status(200).json({ data })
  })

  // ЛР 8: 404 для всех неизвестных маршрутов (после известных, до error handler)
  app.use((_request, response) => {
    response.status(404).json({
      error: { code: 'NOT_FOUND', message: 'Маршрут не найден' },
    })
  })

  // ЛР 8: общий обработчик ошибок — единый формат, без stack trace в ответе
  const errorHandler: ErrorRequestHandler = (error: unknown, _request, response, _next) => {
    if (error instanceof HttpError) {
      response.status(error.status).json({
        error: { code: error.code, message: error.message },
      })
      return
    }
    // ЛР 8: ошибки express.json — неверный JSON (400) и слишком большое тело (413)
    if (typeof error === 'object' && error !== null && 'type' in error) {
      if (error.type === 'entity.parse.failed') {
        response.status(400).json({
          error: { code: 'INVALID_JSON', message: 'Тело запроса не является корректным JSON' },
        })
        return
      }
      if (error.type === 'entity.too.large') {
        response.status(413).json({
          error: { code: 'PAYLOAD_TOO_LARGE', message: 'Тело запроса больше 100 КБ' },
        })
        return
      }
    }
    // ЛР 8: непредвиденная ошибка — подробности только в журнал сервера
    console.error(error)
    response.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: 'Ошибка сервера' },
    })
  }
  app.use(errorHandler)

  return app
}
