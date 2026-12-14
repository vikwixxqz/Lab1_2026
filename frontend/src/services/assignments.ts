// ===== ЛР 6: сервис личных заданий в Supabase (CRUD) =====
// ===== ЛР 7: добавлены связь с курсом, фильтры и загрузка одной записи =====
// ===== ЛР 9: создание идёт через Node API (React → Node → Supabase) =====
// Чужие строки скрывает RLS в базе (owner_id = auth.uid())

import { supabase } from '../lib/supabase'
import { apiFetch } from './api'
import type {
  Assignment,
  AssignmentDraft,
  AssignmentStatus,
} from '../types/assignment'

// --- ЛР 7: все фильтры списка в одном типе (шаг 4) ---
// 'all' и '' значат «фильтр не задан» и в БД не отправляются
export type AssignmentFilters = {
  courseId: 'all' | string // курс
  dueTo: string // срок сдачи «до» (YYYY-MM-DD) или ''
  status: 'all' | AssignmentStatus // статус (первый фильтр ЛР 3)
}

// --- ЛР 7: начальные (пустые) фильтры — используются при сбросе ---
export const emptyAssignmentFilters: AssignmentFilters = {
  courseId: 'all',
  dueTo: '',
  status: 'all',
}

// --- ЛР 7: есть ли активный фильтр — отличает «нет совпадений» от «нет записей» ---
export function hasActiveFilters(filters: AssignmentFilters): boolean {
  return (
    filters.courseId !== 'all' ||
    filters.dueTo !== '' ||
    filters.status !== 'all'
  )
}

// --- ЛР 6: строка таблицы assignments (имена столбцов БД) ---
// --- ЛР 9: экспортируется — такую же строку возвращает POST /api/assignments ---
export type AssignmentRow = {
  id: string
  owner_id: string
  course_id: string
  title: string
  description: string
  status: Assignment['status']
  due_date: string
  priority: Assignment['priority']
  created_at: string
  courses: { id: string; name: string } | null // ЛР 7: вложенный курс
}

// --- ЛР 6: список столбцов для select ---
// --- ЛР 7: + courses(id, name) — курс приходит в том же запросе (шаг 5) ---
const assignmentColumns = `
  id, owner_id, course_id, title, description,
  status, due_date, priority, created_at,
  courses(id, name)
`

// --- ЛР 6: строка БД (snake_case) → объект интерфейса (camelCase) ---
// --- ЛР 7: + название курса; отсутствие курса — явная ошибка ---
// --- ЛР 9: экспортируется для ответа API ---
export function fromRow(row: AssignmentRow): Assignment {
  // Связь обязательна: null означает несогласованные данные или неверный select
  if (!row.courses) {
    throw new Error(`Не найден курс «${row.course_id}» для задания «${row.title}».`)
  }
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    dueDate: row.due_date,
    priority: row.priority,
    course: row.course_id,
    courseName: row.courses.name,
  }
}

// --- ЛР 6: черновик формы → объект для записи в БД ---
// owner_id, id и created_at не отправляются: их задаёт база
function toWrite(draft: AssignmentDraft) {
  return {
    course_id: draft.course,
    title: draft.title.trim(),
    description: draft.description.trim(),
    status: draft.status,
    due_date: draft.dueDate,
    priority: draft.priority,
  }
}

// --- ЛР 7: переводит коды ошибок БД в понятные сообщения ---
// 23503 — нарушен внешний ключ (курса нет), PGRST116 — запись не найдена
function describeError(action: string, error: { code?: string; message: string }): Error {
  if (error.code === '23503') {
    return new Error(
      `${action}: выбранного курса нет в справочнике. Нажмите «Обновить справочник» и выберите курс заново.`,
    )
  }
  if (error.code === 'PGRST116') {
    return new Error(`${action}: задание не найдено.`)
  }
  return new Error(`${action}: ${error.message}`)
}

// --- ЛР 6: загрузка списка заданий пользователя ---
// --- ЛР 7: + фильтры в запросе к БД: условие добавляется только для активного фильтра (шаг 6) ---
export async function getAssignments(
  filters: AssignmentFilters,
): Promise<Assignment[]> {
  let request = supabase
    .from('assignments')
    .select(assignmentColumns)
    .order('due_date', { ascending: true })
    .order('created_at', { ascending: false })

  // ЛР 7: фильтр «Курс»
  if (filters.courseId !== 'all') {
    request = request.eq('course_id', filters.courseId)
  }
  // ЛР 7: фильтр «Срок до»
  if (filters.dueTo !== '') {
    request = request.lte('due_date', filters.dueTo)
  }
  // ЛР 7: фильтр «Статус» (был в ЛР 3, теперь в запросе к БД)
  if (filters.status !== 'all') {
    request = request.eq('status', filters.status)
  }

  const { data, error } = await request
    .overrideTypes<AssignmentRow[], { merge: false }>()
  if (error) throw describeError('Не удалось загрузить задания', error)
  return data.map(fromRow)
}

// --- ЛР 7: загрузка одной записи по id для карточки и редактирования ---
// null — записи нет или она чужая (RLS скрывает чужие строки)
export async function getAssignment(id: string): Promise<Assignment | null> {
  const { data, error } = await supabase
    .from('assignments')
    .select(assignmentColumns)
    .eq('id', id)
    .maybeSingle()
    .overrideTypes<AssignmentRow | null, { merge: false }>()

  if (error) {
    // Некорректный uuid в адресе — тоже «не найдено»
    if (error.code === '22P02') return null
    throw describeError('Не удалось загрузить задание', error)
  }
  return data ? fromRow(data) : null
}

// --- ЛР 6: создание задания напрямую в Supabase (ЛР 6–8) ---
// --- ЛР 9: заменено на POST /api/assignments через собственный API ---
// Тело — только редактируемые поля; owner_id сервер берёт из проверенного токена
export async function createAssignmentViaApi(
  draft: AssignmentDraft,
  accessToken: string,
): Promise<Assignment> {
  const row = await apiFetch<AssignmentRow>('/api/assignments', accessToken, {
    method: 'POST',
    body: JSON.stringify({
      courseId: draft.course,
      title: draft.title.trim(),
      description: draft.description.trim(),
      status: draft.status,
      dueDate: draft.dueDate,
      priority: draft.priority,
    }),
  })
  return fromRow(row)
}

// ЛР 9: чтение, изменение и удаление пока идут напрямую в Supabase под RLS
// --- ЛР 6: изменение задания по id ---
// --- ЛР 7: возвращает сохранённую строку вместе с курсом (шаг 9) ---
export async function updateAssignment(
  id: string, draft: AssignmentDraft,
): Promise<Assignment> {
  const { data, error } = await supabase
    .from('assignments')
    .update(toWrite(draft))
    .eq('id', id)
    .select(assignmentColumns)
    .single()
    .overrideTypes<AssignmentRow, { merge: false }>()

  if (error) throw describeError('Не удалось изменить задание', error)
  return fromRow(data)
}

// --- ЛР 6: удаление задания по id ---
export async function deleteAssignment(id: string): Promise<void> {
  const { error } = await supabase.from('assignments').delete().eq('id', id)
  if (error) throw describeError('Не удалось удалить задание', error)
}
