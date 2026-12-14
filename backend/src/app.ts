// ===== ЛР 8: Express-приложение — middleware, маршруты, обработчики 404/500 =====
// Создаётся функцией, чтобы HTTP-тесты могли запустить его на свободном порту
// ЛР 9: + проверка пользователя (requireUser), POST /api/assignments, GET /api/summary;
//       временный POST /api/summary/:kind из ЛР 8 удалён

import express from 'express'
import type { ErrorRequestHandler } from 'express'
import cors from 'cors'
import { HttpError } from './errors.js'
import type { AppConfig } from './config.js'
import { createAuthClient, createUserClient } from './supabase.js'
import { createRequireUser, getAuth } from './auth.js'
import { insertAssignment, parseCreateAssignment } from './assignments.js'
import {
  calculateAssignmentSummary,
  loadAllAssignmentsForSummary,
  parseDateRange,
  todayIn,
} from './summary.js'

// ЛР 9: приложение получает настройки целиком (раньше — только frontendOrigin)
export function createApp(config: Omit<AppConfig, 'port'>) {
  const app = express()

  // ЛР 9: один клиент для проверки токенов; данные через него не читаются
  const authClient = createAuthClient(config.supabaseUrl, config.supabasePublishableKey)
  const requireUser = createRequireUser(authClient)
  // ЛР 9: клиент Supabase для конкретного запроса с JWT пользователя
  const userClient = (token: string) =>
    createUserClient(config.supabaseUrl, config.supabasePublishableKey, token)

  // ЛР 8: CORS — браузер со страницы frontend может читать ответы API
  // (это не авторизация: curl и другие клиенты не блокируются)
  // ЛР 9: разрешён заголовок Authorization для Bearer token
  app.use(cors({
    origin: config.frontendOrigin,
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }))

  // ЛР 8: разбор JSON-тела с ограничением размера
  app.use(express.json({ limit: '100kb' }))

  // ЛР 8: проверка, что API запущен (публичный, без токена)
  app.get('/api/health', (_request, response) => {
    response.status(200).json({ status: 'ok' })
  })

  // ЛР 9: создание задания React → Node → Supabase
  // проверка входа → клиент запроса → вставка с owner_id из проверенного токена → 201
  app.post('/api/assignments', requireUser, async (request, response) => {
    const input = parseCreateAssignment(request.body)
    const { token, userId } = getAuth(response)
    const supabase = userClient(token)
    const data = await insertAssignment(supabase, userId, input)
    response.status(201).json({ data })
  })

  // ЛР 9: личная сводка по БД за период ?from=YYYY-MM-DD&to=YYYY-MM-DD
  // сервер сам загружает строки (под RLS) и вызывает чистую функцию ЛР 8
  app.get('/api/summary', requireUser, async (request, response) => {
    const range = parseDateRange(request.query, todayIn(config.timeZone))
    const { token } = getAuth(response)
    const supabase = userClient(token)
    const items = await loadAllAssignmentsForSummary(supabase, range)
    const summary = calculateAssignmentSummary(items, range.today)
    response.status(200).json({
      data: { ...summary, total: items.length, from: range.from, to: range.to, today: range.today },
    })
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
        error: {
          code: error.code,
          message: error.message,
          // ЛР 9: ошибки отдельных полей, если есть
          ...(error.fields ? { fields: error.fields } : {}),
        },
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
