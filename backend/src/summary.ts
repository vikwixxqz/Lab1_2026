// ===== ЛР 8: чистая функция сводки заданий =====
// Функция не знает об Express: получает данные и опорную дату, легко тестируется
// ЛР 9: проверка JSON от браузера (parseSummaryBody) удалена вместе с POST /api/summary/:kind;
//       добавлены период (from/to), «сегодня» в часовом поясе и загрузка строк из БД

import type { SupabaseClient } from '@supabase/supabase-js'
import { mapSupabaseError, validationError } from './errors.js'
import { isCalendarDate } from './assignments.js'

// ЛР 8: только поля, нужные расчёту (без title, owner_id и т. п.)
export type SummaryAssignment = {
  status: 'todo' | 'in_progress' | 'done'
  dueDate: string | null
}

// ЛР 8: показатели сводки — сервер считает их сам
export type AssignmentSummary = {
  active: number // не выполнено (todo + in_progress)
  completed: number // выполнено (done)
  overdue: number // не выполнено и срок раньше today
}

// ЛР 8: расчёт сводки; today передаётся аргументом, чтобы тест границы был стабильным
// Даты YYYY-MM-DD сравниваются как строки (одинаковый формат)
// ЛР 9: без изменений — теперь получает строки, загруженные сервером из БД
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

// ЛР 9: «сегодня» как календарная дата в часовом поясе приложения (не UTC)
// en-CA форматирует дату как YYYY-MM-DD
export function todayIn(timeZone: string, now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

// ЛР 9: период сводки по сроку сдачи; обе границы включаются (due_date — календарная дата)
export type DateRange = {
  from: string
  to: string
  today: string
}

export const MAX_RANGE_DAYS = 366

// ЛР 9: проверка query ?from=YYYY-MM-DD&to=YYYY-MM-DD
// Нужны обе даты, from ≤ to, период не длиннее 366 дней
export function parseDateRange(query: unknown, today: string): DateRange {
  const q = (query ?? {}) as Record<string, unknown>
  const fields: Record<string, string> = {}
  const from = typeof q.from === 'string' ? q.from : ''
  const to = typeof q.to === 'string' ? q.to : ''
  if (!isCalendarDate(from)) fields.from = 'Дата начала в формате YYYY-MM-DD'
  if (!isCalendarDate(to)) fields.to = 'Дата конца в формате YYYY-MM-DD'
  if (Object.keys(fields).length > 0) {
    throw validationError('Укажите период: from и to', fields)
  }
  if (from > to) {
    throw validationError('Начало периода позже конца', { from: 'Должно быть не позже to' })
  }
  const days = (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000 + 1
  if (days > MAX_RANGE_DAYS) {
    throw validationError(`Период не длиннее ${MAX_RANGE_DAYS} дней`, { to: 'Слишком длинный период' })
  }
  return { from, to, today }
}

// ЛР 9: размер страницы ответа (меньше или равен лимиту API проекта)
export const SUMMARY_PAGE_SIZE = 500

// ЛР 9: загрузка ВСЕХ разрешённых строк периода постранично
// RLS сама оставляет только строки владельца — userId из query не передаётся
// order по id делает страницы стабильными; цикл заканчивается на неполной странице
export async function loadAllAssignmentsForSummary(
  supabase: SupabaseClient,
  range: DateRange,
  pageSize: number = SUMMARY_PAGE_SIZE,
): Promise<SummaryAssignment[]> {
  const result: SummaryAssignment[] = []
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from('assignments')
      .select('id, status, due_date')
      .gte('due_date', range.from)
      .lte('due_date', range.to)
      .order('id')
      .range(from, from + pageSize - 1) // границы range включительные
    if (error) throw mapSupabaseError(error)
    const rows = (data ?? []) as { status: SummaryAssignment['status']; due_date: string | null }[]
    result.push(...rows.map((row) => ({ status: row.status, dueDate: row.due_date })))
    if (rows.length < pageSize) return result
  }
}
