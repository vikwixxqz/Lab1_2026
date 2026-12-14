// ===== ЛР 8: проверки HTTP-входа =====
// ЛР 9: API работает с поддельным Supabase (локальный HTTP-сервер в тесте):
//       токены, два пользователя, owner_id, параллельные запросы, пагинация.
//       Настоящие токены и ключи в репозиторий не попадают

import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { randomUUID } from 'node:crypto'
import type { AddressInfo } from 'node:net'
import { createApp } from './app.js'

// ---------- ЛР 9: поддельный Supabase (Auth + таблица assignments под «RLS») ----------
const USERS: Record<string, string> = {
  'token-a': 'aaaaaaaa-0000-0000-0000-000000000001',
  'token-b': 'bbbbbbbb-0000-0000-0000-000000000002',
}
const COURSES: Record<string, string> = { math: 'Математика', 'web-dev': 'Веб-разработка' }
type Row = { id: string; owner_id: string; course_id: string; title: string; description: string; status: string; due_date: string; priority: string; created_at: string }
const rows: Row[] = []

const userOf = (request: http.IncomingMessage) =>
  USERS[(request.headers.authorization ?? '').replace('Bearer ', '')]

const fake = http.createServer((request, response) => {
  let body = ''
  request.on('data', (chunk) => (body += chunk))
  request.on('end', () => {
    // случайная задержка — запросы A и B перемешиваются во времени
    setTimeout(() => {
      const url = new URL(request.url ?? '/', 'http://fake')
      const send = (status: number, data: unknown) => {
        response.writeHead(status, { 'Content-Type': 'application/json' })
        response.end(JSON.stringify(data))
      }
      const userId = userOf(request)

      if (url.pathname === '/auth/v1/user') {
        if (!userId) return send(401, { code: 401, error_code: 'bad_jwt', msg: 'invalid JWT' })
        return send(200, { id: userId, aud: 'authenticated', role: 'authenticated', email: 'x@test.dev', app_metadata: {}, user_metadata: {}, created_at: '' })
      }
      if (url.pathname !== '/rest/v1/assignments') return send(404, { message: 'not found' })
      if (!userId) return send(401, { code: 'PGRST301', message: 'JWT invalid' })

      if (request.method === 'POST') {
        const input = JSON.parse(body) as Row
        // «WITH CHECK»: владелец строки должен совпадать с auth.uid()
        if (input.owner_id !== userId) return send(403, { code: '42501', message: 'new row violates row-level security policy' })
        if (!COURSES[input.course_id]) return send(409, { code: '23503', message: 'violates foreign key constraint' })
        const row = { ...input, id: randomUUID(), created_at: new Date().toISOString() }
        rows.push(row)
        return send(201, { ...row, courses: { id: row.course_id, name: COURSES[row.course_id] } })
      }

      // GET: «RLS» — только строки текущего пользователя; фильтры, order и offset/limit
      const gte = (url.searchParams.get('due_date') ?? '')
      const filters = url.searchParams.getAll('due_date')
      let mine = rows.filter((row) => row.owner_id === userId)
      for (const f of filters.length ? filters : [gte]) {
        if (f.startsWith('gte.')) mine = mine.filter((row) => row.due_date >= f.slice(4))
        if (f.startsWith('lte.')) mine = mine.filter((row) => row.due_date <= f.slice(4))
      }
      mine.sort((a, b) => a.id.localeCompare(b.id))
      const offset = Number(url.searchParams.get('offset') ?? 0)
      const limit = Number(url.searchParams.get('limit') ?? 1000)
      // как у Supabase: сервер не отдаёт больше 1000 строк за раз
      const page = mine.slice(offset, offset + Math.min(limit, 1000))
      return send(200, page.map(({ id, status, due_date }) => ({ id, status, due_date })))
    }, Math.random() * 30)
  })
}).listen(0)

const fakeUrl = `http://localhost:${(fake.address() as AddressInfo).port}`

// ---------- ЛР 8–9: проверяемый API ----------
const origin = 'http://localhost:5173'
const server = createApp({
  frontendOrigin: origin,
  supabaseUrl: fakeUrl,
  supabasePublishableKey: 'sb_publishable_test',
  timeZone: 'Europe/Chisinau',
}).listen(0)
const base = `http://localhost:${(server.address() as AddressInfo).port}`

test.after(() => {
  server.close()
  fake.close()
})

function api(path: string, init: RequestInit & { token?: string } = {}) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', Origin: origin }
  if (init.token) headers.Authorization = `Bearer ${init.token}`
  return fetch(base + path, { ...init, headers })
}

const draft = (title: string, dueDate: string, status = 'todo') =>
  JSON.stringify({ courseId: 'math', title, description: status === 'done' ? 'Сдано' : '', status, dueDate, priority: 'medium' })

// ЛР 8: health отвечает только status (без токена)
test('GET /api/health → 200', async () => {
  const response = await fetch(`${base}/api/health`)
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { status: 'ok' })
})

// ЛР 9: без Authorization — 401 и на POST, и на GET
test('no token → 401', async () => {
  const post = await api('/api/assignments', { method: 'POST', body: draft('Тест', '2026-12-20') })
  assert.equal(post.status, 401)
  const get = await api('/api/summary?from=2026-01-01&to=2026-12-31')
  assert.equal(get.status, 401)
  assert.deepEqual(await get.json(), { error: { code: 'UNAUTHORIZED', message: 'Требуется вход' } })
})

// ЛР 9: случайная строка вместо токена — 401 без stack trace
test('random token → 401', async () => {
  const response = await api('/api/summary?from=2026-01-01&to=2026-12-31', { token: 'random-string' })
  assert.equal(response.status, 401)
  const text = await response.text()
  assert.ok(!text.includes('at '))
  assert.equal(JSON.parse(text).error.code, 'UNAUTHORIZED')
})

// ЛР 9: CORS-preflight разрешает заголовок Authorization
test('CORS allows Authorization header', async () => {
  const response = await fetch(`${base}/api/assignments`, {
    method: 'OPTIONS',
    headers: { Origin: origin, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization,content-type' },
  })
  assert.match(response.headers.get('access-control-allow-headers') ?? '', /Authorization/i)
})

// ЛР 9: создание A → 201, owner_id — из токена, курс в ответе
test('POST /api/assignments → 201 for user A', async () => {
  const response = await api('/api/assignments', { method: 'POST', token: 'token-a', body: draft('  Контрольная A ', '2026-12-20') })
  assert.equal(response.status, 201)
  const { data } = await response.json() as { data: Row & { courses: { name: string } } }
  assert.equal(data.owner_id, USERS['token-a'])
  assert.equal(data.title, 'Контрольная A')
  assert.equal(data.courses.name, 'Математика')
})

// ЛР 9: неверные поля → 400 с fields; owner_id в теле → 400; несуществующий курс → 400
test('POST validation and owner_id → 400', async () => {
  const bad = await api('/api/assignments', { method: 'POST', token: 'token-a', body: '{"title":"ab"}' })
  assert.equal(bad.status, 400)
  const badPayload = await bad.json() as { error: { fields: Record<string, string> } }
  assert.ok('title' in badPayload.error.fields)

  const owner = await api('/api/assignments', {
    method: 'POST', token: 'token-b',
    body: JSON.stringify({ ...JSON.parse(draft('Подмена', '2026-12-20')), owner_id: USERS['token-a'] }),
  })
  assert.equal(owner.status, 400)

  const course = await api('/api/assignments', {
    method: 'POST', token: 'token-a',
    body: JSON.stringify({ ...JSON.parse(draft('Нет курса', '2026-12-20')), courseId: 'nope' }),
  })
  assert.equal(course.status, 400)
  assert.equal(((await course.json()) as { error: { code: string } }).error.code, 'VALIDATION_ERROR')
})

// ЛР 9: неверный период → 400
test('GET /api/summary invalid range → 400', async () => {
  const response = await api('/api/summary?from=2026-12-31&to=2026-01-01', { token: 'token-a' })
  assert.equal(response.status, 400)
})

// ЛР 9: A и B одновременно — контексты не смешиваются, сводки разные
test('parallel requests of A and B do not mix', async () => {
  const requests = []
  for (let i = 0; i < 10; i++) {
    requests.push(api('/api/assignments', { method: 'POST', token: 'token-b', body: draft(`B-задание ${i}`, '2026-11-01') }))
    requests.push(api('/api/assignments', { method: 'POST', token: 'token-a', body: draft(`A-задание ${i}`, '2026-11-02', 'done') }))
  }
  const results = await Promise.all(requests)
  for (const [i, response] of results.entries()) {
    const payload = await response.json() as { data: Row }
    assert.equal(response.status, 201, JSON.stringify(payload))
    const { data } = payload
    const expected = i % 2 === 0 ? USERS['token-b'] : USERS['token-a']
    assert.equal(data.owner_id, expected)
    assert.equal(data.title.startsWith(i % 2 === 0 ? 'B' : 'A'), true)
  }

  const [a, b] = await Promise.all([
    api('/api/summary?from=2026-01-01&to=2026-12-31', { token: 'token-a' }),
    api('/api/summary?from=2026-01-01&to=2026-12-31', { token: 'token-b' }),
  ])
  const sa = (await a.json() as { data: Record<string, number> }).data
  const sb = (await b.json() as { data: Record<string, number> }).data
  // A: 1 активное (Контрольная A) + 10 выполненных; B: 10 активных просроченных (срок 2026-11-01)
  assert.equal(sa.total, 11)
  assert.equal(sa.completed, 10)
  assert.equal(sb.total, 10)
  assert.equal(sb.active, 10)
})

// ЛР 9: больше одной страницы (500) — сводка учитывает все строки
test('summary reads all pages', async () => {
  const owner = USERS['token-b']
  for (let i = 0; i < 1203; i++) {
    rows.push({ id: randomUUID(), owner_id: owner, course_id: 'math', title: `P${i}`, description: '', status: 'todo', due_date: '2025-03-15', priority: 'low', created_at: '' })
  }
  const response = await api('/api/summary?from=2025-03-01&to=2025-03-31', { token: 'token-b' })
  const { data } = await response.json() as { data: Record<string, number> }
  assert.equal(data.total, 1203)
  assert.equal(data.active, 1203)
  assert.equal(data.overdue, 1203)
})

// ЛР 8–9: временный маршрут ЛР 8 удалён, неизвестный путь → 404
test('removed Lab 8 route and unknown route → 404', async () => {
  const old = await api('/api/summary/assignments', { method: 'POST', token: 'token-a', body: '{"items":[]}' })
  assert.equal(old.status, 404)
  const route = await fetch(`${base}/api/unknown`)
  assert.equal(route.status, 404)
})
