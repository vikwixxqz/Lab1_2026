// ===== ЛР 9: создание задания через Node API =====
// runtime-схема входа, нормализация и запись в Supabase от имени пользователя

import type { SupabaseClient } from '@supabase/supabase-js'
import { mapSupabaseError, validationError } from './errors.js'

// ЛР 9: вход POST /api/assignments — только редактируемые поля
// owner_id, id и created_at во входном типе отсутствуют
export type CreateAssignmentInput = {
  courseId: string
  title: string
  description: string
  status: 'todo' | 'in_progress' | 'done'
  dueDate: string
  priority: 'low' | 'medium' | 'high'
}

const statuses = ['todo', 'in_progress', 'done'] as const
const priorities = ['low', 'medium', 'high'] as const
const forbiddenFields = ['owner_id', 'ownerId', 'id', 'created_at', 'createdAt']

// ЛР 9: календарная дата YYYY-MM-DD, которая реально существует
export function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[]): value is T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
}

// ЛР 9: проверка тела запроса создания; возвращает нормализованный объект
// Неизвестные свойства не копируются; owner_id и другие служебные поля → 400
export function parseCreateAssignment(value: unknown): CreateAssignmentInput {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw validationError('Ожидается JSON-объект')
  }
  const body = value as Record<string, unknown>

  // ЛР 9: контракт не принимает владельца — он берётся из проверенного токена
  const forbidden = forbiddenFields.filter((name) => name in body)
  if (forbidden.length > 0) {
    throw validationError(
      `Поля ${forbidden.join(', ')} задаёт сервер — их нельзя передавать`,
      Object.fromEntries(forbidden.map((name) => [name, 'Поле не принимается'])),
    )
  }

  const fields: Record<string, string> = {}

  // ЛР 9: строки обрезаются, длина ограничивается
  const courseId = typeof body.courseId === 'string' ? body.courseId.trim() : ''
  if (!courseId || courseId.length > 64) fields.courseId = 'Выберите курс'

  const title = typeof body.title === 'string' ? body.title.trim() : ''
  if (title.length < 3 || title.length > 100) {
    fields.title = 'Название — от 3 до 100 символов'
  }

  const description =
    body.description === undefined
      ? ''
      : typeof body.description === 'string'
        ? body.description.trim()
        : null
  if (description === null || description.length > 2000) {
    fields.description = 'Описание — строка до 2000 символов'
  }

  // ЛР 9: enum-поля
  if (!oneOf(body.status, statuses)) fields.status = 'Статус: todo, in_progress или done'
  if (!oneOf(body.priority, priorities)) fields.priority = 'Приоритет: low, medium или high'

  // ЛР 9: дата срока
  const dueDate = typeof body.dueDate === 'string' ? body.dueDate : ''
  if (!isCalendarDate(dueDate)) fields.dueDate = 'Срок — дата в формате YYYY-MM-DD'

  // ЛР 9: то же правило, что CHECK в БД и проверка формы ЛР 3
  if (body.status === 'done' && description === '') {
    fields.description = 'Для статуса «Готово» нужно описание результата'
  }

  if (Object.keys(fields).length > 0) {
    throw validationError('Проверьте поля задания', fields)
  }

  return {
    courseId,
    title,
    description: description ?? '',
    status: body.status as CreateAssignmentInput['status'],
    dueDate,
    priority: body.priority as CreateAssignmentInput['priority'],
  }
}

// ЛР 9: те же столбцы и связь с курсом, что во frontend (ЛР 7)
export const assignmentColumns = `
  id, owner_id, course_id, title, description,
  status, due_date, priority, created_at,
  courses(id, name)
`

// ЛР 9: вставка от имени пользователя; owner_id — из getUser, WITH CHECK (ЛР 6) подтверждает
export async function insertAssignment(
  supabase: SupabaseClient,
  userId: string,
  input: CreateAssignmentInput,
): Promise<unknown> {
  const { data, error } = await supabase
    .from('assignments')
    .insert({
      owner_id: userId,
      course_id: input.courseId,
      title: input.title,
      description: input.description,
      status: input.status,
      due_date: input.dueDate,
      priority: input.priority,
    })
    .select(assignmentColumns)
    .single()

  if (error) throw mapSupabaseError(error)
  return data
}
