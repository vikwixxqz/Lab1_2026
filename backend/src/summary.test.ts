// ===== ЛР 8: проверки чистой функции сводки и разбора тела (node:test) =====

import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateAssignmentSummary, parseSummaryBody } from './summary.js'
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

// ЛР 8: неверное тело — HttpError 400
test('invalid bodies are rejected with 400', () => {
  const bad: unknown[] = [
    null,
    [],
    'text',
    {},
    { items: 'x' },
    { items: [{ status: 'later', dueDate: null }] },
    { items: [{ status: 'todo', dueDate: '22.09.2026' }] },
    { items: [{ status: 'todo', dueDate: '2026-02-31' }] },
    { items: new Array(501).fill({ status: 'todo', dueDate: null }) },
  ]
  for (const body of bad) {
    assert.throws(
      () => parseSummaryBody(body),
      (error: unknown) => error instanceof HttpError && error.status === 400,
    )
  }
})

// ЛР 8: лишние поля элемента отбрасываются
test('extra fields are dropped', () => {
  assert.deepEqual(
    parseSummaryBody({ items: [{ status: 'done', dueDate: '2026-09-22', title: 'x' }] }),
    [{ status: 'done', dueDate: '2026-09-22' }],
  )
})
