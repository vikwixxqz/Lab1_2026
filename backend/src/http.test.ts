// ===== ЛР 8: проверки HTTP-входа — 200, 400, 404, CORS =====
// API запускается на свободном порту, запросы отправляются через fetch

import test from 'node:test'
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import { createApp } from './app.js'

const origin = 'http://localhost:5173'
const server = createApp(origin).listen(0)
const base = `http://localhost:${(server.address() as AddressInfo).port}`
test.after(() => server.close())

function post(path: string, body: string) {
  return fetch(base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin },
    body,
  })
}

// ЛР 8: health отвечает только status
test('GET /api/health → 200', async () => {
  const response = await fetch(`${base}/api/health`)
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { status: 'ok' })
})

// ЛР 8: правильное тело → 200 и { data }, есть CORS-заголовок для frontend
test('POST /api/summary/assignments → 200', async () => {
  const response = await post('/api/summary/assignments', JSON.stringify({
    items: [{ status: 'todo', dueDate: '2999-01-01' }, { status: 'done', dueDate: null }],
  }))
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('access-control-allow-origin'), origin)
  assert.deepEqual(await response.json(), {
    data: { active: 1, completed: 1, overdue: 0 },
  })
})

// ЛР 8: неверные поля → 400 VALIDATION_ERROR
test('invalid fields → 400', async () => {
  const response = await post('/api/summary/assignments', '{"items":[{"status":"x"}]}')
  assert.equal(response.status, 400)
  const payload = await response.json() as { error: { code: string } }
  assert.equal(payload.error.code, 'VALIDATION_ERROR')
})

// ЛР 8: неверный JSON → 400 INVALID_JSON (JSON, а не HTML)
test('broken JSON → 400', async () => {
  const response = await post('/api/summary/assignments', '{"items": [')
  assert.equal(response.status, 400)
  const payload = await response.json() as { error: { code: string } }
  assert.equal(payload.error.code, 'INVALID_JSON')
})

// ЛР 8: неизвестный kind и неизвестный маршрут → 404
test('unknown kind and route → 404', async () => {
  const kind = await post('/api/summary/tasks', '{"items":[]}')
  assert.equal(kind.status, 404)
  const route = await fetch(`${base}/api/unknown`)
  assert.equal(route.status, 404)
  assert.deepEqual(await route.json(), {
    error: { code: 'NOT_FOUND', message: 'Маршрут не найден' },
  })
})
