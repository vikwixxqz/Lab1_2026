// ===== ЛР 8: проверки чистой функции сводки (node:test) =====
// ЛР 9: + «сегодня» в часовом поясе и проверка периода; тесты parseSummaryBody удалены вместе с маршрутом

import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateAssignmentSummary, parseDateRange, todayIn } from './summary.js'
import { HttpError } from './errors.js'

// ЛР 8: пустой набор — все показатели равны нулю
test('empty assignment list', () => {
  assert.deepEqual(calculateAssignmentSummary([], '2026-09-22'), {
    active: 0, completed: 0, overdue: 0,
  })
})

// ЛР 8: граница срока — срок «сегодня» не просрочен, выполненное не считается
test('today is not overdue and completed is excluded', () => {
  const result = calculateAssignmentSummary([
    { status: 'todo', dueDate: '2026-09-22' },
    { status: 'done', dueDate: '2026-09-20' },
    { status: 'in_progress', dueDate: '2026-09-21' },
  ], '2026-09-22')
  assert.deepEqual(result, { active: 2, completed: 1, overdue: 1 })
})

// ЛР 8: задание без срока не бывает просроченным
test('null dueDate is never overdue', () => {
  assert.deepEqual(
    calculateAssignmentSummary([{ status: 'todo', dueDate: null }], '2026-09-22'),
    { active: 1, completed: 0, overdue: 0 },
  )
})

// ЛР 9: «сегодня» зависит от часового пояса — в 23:30 UTC в Кишинёве уже следующий день
test('today is computed in the app time zone', () => {
  const now = new Date('2026-12-14T23:30:00Z')
  assert.equal(todayIn('UTC', now), '2026-12-14')
  assert.equal(todayIn('Europe/Chisinau', now), '2026-12-15')
})

// ЛР 9: корректный период — границы включаются как есть
test('valid date range', () => {
  assert.deepEqual(
    parseDateRange({ from: '2026-09-01', to: '2026-09-30' }, '2026-09-15'),
    { from: '2026-09-01', to: '2026-09-30', today: '2026-09-15' },
  )
  // один день — тоже допустимый период
  assert.equal(parseDateRange({ from: '2026-09-01', to: '2026-09-01' }, 'x').from, '2026-09-01')
})

// ЛР 9: неверные периоды → 400
test('invalid date ranges are rejected with 400', () => {
  const bad: unknown[] = [
    {},
    { from: '2026-09-01' },
    { from: '01.09.2026', to: '2026-09-30' },
    { from: '2026-02-30', to: '2026-03-01' },
    { from: '2026-10-01', to: '2026-09-01' },
    { from: '2026-01-01', to: '2027-01-02' }, // 367 дней
    { from: ['2026-01-01'], to: '2026-01-02' },
  ]
  for (const query of bad) {
    assert.throws(
      () => parseDateRange(query, '2026-09-15'),
      (error: unknown) => error instanceof HttpError && error.status === 400,
    )
  }
})
