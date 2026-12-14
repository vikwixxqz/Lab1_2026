// ===== ЛР 9: проверки runtime-схемы создания и перевода ошибок Supabase =====

import test from 'node:test'
import assert from 'node:assert/strict'
import { parseCreateAssignment } from './assignments.js'
import { HttpError, mapSupabaseError } from './errors.js'

const valid = {
  courseId: ' math ',
  title: '  Контрольная  ',
  description: ' ',
  status: 'todo',
  dueDate: '2026-12-20',
  priority: 'high',
}

function fieldsOf(fn: () => unknown): Record<string, string> {
  try {
    fn()
  } catch (error) {
    assert.ok(error instanceof HttpError)
    assert.equal(error.status, 400)
    return error.fields ?? {}
  }
  assert.fail('ожидалась ошибка 400')
}

// ЛР 9: строки обрезаются, неизвестные поля не копируются
test('valid input is normalized', () => {
  assert.deepEqual(parseCreateAssignment({ ...valid, extra: 'x' }), {
    courseId: 'math',
    title: 'Контрольная',
    description: '',
    status: 'todo',
    dueDate: '2026-12-20',
    priority: 'high',
  })
})

// ЛР 9: owner_id в теле — 400, владелец берётся только из токена
test('owner_id is not accepted', () => {
  const fields = fieldsOf(() => parseCreateAssignment({ ...valid, owner_id: 'someone' }))
  assert.ok('owner_id' in fields)
})

// ЛР 9: каждое неверное поле попадает в fields
test('invalid fields are reported', () => {
  const fields = fieldsOf(() => parseCreateAssignment({
    courseId: '',
    title: 'ab',
    status: 'later',
    dueDate: '2026-02-30',
    priority: 'urgent',
  }))
  assert.deepEqual(Object.keys(fields).sort(), ['courseId', 'dueDate', 'priority', 'status', 'title'])
})

// ЛР 9: правило «Готово» требует описание — как CHECK в БД
test('done requires description', () => {
  const fields = fieldsOf(() => parseCreateAssignment({ ...valid, status: 'done', description: '  ' }))
  assert.ok('description' in fields)
})

// ЛР 9: не объект → 400
test('non-object body is rejected', () => {
  for (const body of [null, [], 'text', 5]) {
    fieldsOf(() => parseCreateAssignment(body))
  }
})

// ЛР 9: ожидаемые ошибки БД → 400/409/401/403, прочее → 500
test('supabase errors are mapped to safe statuses', () => {
  assert.equal(mapSupabaseError({ code: '23503' }).status, 400)
  assert.equal(mapSupabaseError({ code: '23514' }).status, 400)
  assert.equal(mapSupabaseError({ code: '23505' }).status, 409)
  assert.equal(mapSupabaseError({ code: 'PGRST301' }).status, 401)
  assert.equal(mapSupabaseError({ code: '42501' }).status, 403)
  const unknown = mapSupabaseError({ code: 'XX000', message: 'SELECT secret FROM ...' })
  assert.equal(unknown.status, 500)
  assert.ok(!unknown.message.includes('SELECT'))
})
