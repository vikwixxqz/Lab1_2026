// ===== ЛР 8: чистая функция сводки заданий и проверка входного JSON =====
// Функция не знает об Express: получает данные и опорную дату, легко тестируется

import { HttpError } from './errors.js'

// ЛР 8: только поля, нужные расчёту (без title, owner_id и т. п.)
export type SummaryAssignment = {
  status: 'todo' | 'in_progress' | 'done'
  dueDate: string | null
}

// ЛР 8: показатели сводки — сервер считает их сам, готовые числа от браузера не принимаются
export type AssignmentSummary = {
  active: number // не выполнено (todo + in_progress)
  completed: number // выполнено (done)
  overdue: number // не выполнено и срок раньше today
}

// ЛР 8: расчёт сводки; today передаётся аргументом, чтобы тест границы был стабильным
// Даты YYYY-MM-DD сравниваются как строки (одинаковый формат)
export function calculateAssignmentSummary(
  items: SummaryAssignment[],
  today: string,
): AssignmentSummary {
  return {
    active: items.filter((item) => item.status !== 'done').length,
    completed: items.filter((item) => item.status === 'done').length,
    overdue: items.filter(
      (item) =>
        item.status !== 'done' && item.dueDate !== null && item.dueDate < today,
    ).length,
  }
}

// ЛР 8: ограничения учебного endpoint — не принимаем бесконечное тело
export const MAX_ITEMS = 500
const statuses = new Set(['todo', 'in_progress', 'done'])
const isoDate = /^\d{4}-\d{2}-\d{2}$/

// ЛР 8: календарная дата YYYY-MM-DD, которая реально существует (не 2026-02-31)
function isCalendarDate(value: string): boolean {
  if (!isoDate.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

// ЛР 8: проверка одного элемента во время выполнения (TypeScript этого не делает)
function isSummaryAssignment(value: unknown): value is SummaryAssignment {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false
  }
  const item = value as { status?: unknown; dueDate?: unknown }
  return (
    typeof item.status === 'string' &&
    statuses.has(item.status) &&
    (item.dueDate === null ||
      (typeof item.dueDate === 'string' && isCalendarDate(item.dueDate)))
  )
}

// ЛР 8: разбор тела запроса — типизированный массив или безопасная ошибка 400
export function parseSummaryBody(value: unknown): SummaryAssignment[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Ожидается JSON-объект')
  }
  const items = (value as { items?: unknown }).items
  if (!Array.isArray(items) || items.length > MAX_ITEMS) {
    throw new HttpError(
      400,
      'VALIDATION_ERROR',
      `items должен быть массивом до ${MAX_ITEMS} элементов`,
    )
  }
  if (!items.every(isSummaryAssignment)) {
    throw new HttpError(
      400,
      'VALIDATION_ERROR',
      'Проверьте поля элементов: status — todo, in_progress или done; dueDate — YYYY-MM-DD или null',
    )
  }
  // ЛР 8: копируем только нужные поля — лишние свойства не идут дальше
  return items.map(({ status, dueDate }) => ({ status, dueDate }))
}
