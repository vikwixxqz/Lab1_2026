// ===== ЛР 6: сервис личных заданий в Supabase =====
// ===== ЛР 7: связанный запрос с курсом, фильтры, полный CRUD =====
// Доступ к строкам ограничивает RLS (owner_id = auth.uid())

import { supabase } from '../lib/supabase'
import type {
  Assignment,
  AssignmentDraft,
  AssignmentStatus,
} from '../types/assignment'

// --- ЛР 7: фильтры описаны одним типом (шаг 4) ---
// 'all' и пустая строка — состояния интерфейса, в БД не отправляются
export type AssignmentFilters = {
  courseId: 'all' | string // курс
  dueTo: string // срок сдачи «до» (YYYY-MM-DD) или ''
  status: 'all' | AssignmentStatus // статус (первый фильтр ЛР 3)
}

export const emptyAssignmentFilters: AssignmentFilters = {
  courseId: 'all',
  dueTo: '',
  status: 'all',
}

export function hasActiveFilters(filters: AssignmentFilters): boolean {
  return (
    filters.courseId !== 'all' ||
    filters.dueTo !== '' ||
    filters.status !== 'all'
  )
}

// --- ЛР 6–7: строка БД со вложенным курсом (шаг 5) ---
type AssignmentRow = {
  id: string
  owner_id: string
  course_id: string
  title: string
  description: string
  status: Assignment['status']
  due_date: string
  priority: Assignment['priority']
  created_at: string
  courses: { id: string; name: string } | null
}

// Курс приходит в том же запросе — без отдельного запроса на каждую карточку
const assignmentColumns = `
  id, owner_id, course_id, title, description,
  status, due_date, priority, created_at,
  courses(id, name)
`

function fromRow(row: AssignmentRow): Assignment {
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

// owner_id, id и created_at задаёт база (owner_id = auth.uid())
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

// --- ЛР 7: понятные сообщения для ошибок связи ---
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

// --- ЛР 7: запрос списка с активными фильтрами (шаг 6) ---
export async function getAssignments(
  filters: AssignmentFilters,
): Promise<Assignment[]> {
  let request = supabase
    .from('assignments')
    .select(assignmentColumns)
    .order('due_date', { ascending: true })
    .order('created_at', { ascending: false })

  if (filters.courseId !== 'all') {
    request = request.eq('course_id', filters.courseId)
  }
  if (filters.dueTo !== '') {
    request = request.lte('due_date', filters.dueTo)
  }
  if (filters.status !== 'all') {
    request = request.eq('status', filters.status)
  }

  const { data, error } = await request
    .overrideTypes<AssignmentRow[], { merge: false }>()
  if (error) throw describeError('Не удалось загрузить задания', error)
  return data.map(fromRow)
}

// --- ЛР 7: одна запись тем же select (карточка и редактирование) ---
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

// --- ЛР 6–7: создание, изменение, удаление ---
export async function createAssignment(draft: AssignmentDraft): Promise<Assignment> {
  const { data, error } = await supabase
    .from('assignments')
    .insert(toWrite(draft))
    .select(assignmentColumns)
    .single()
    .overrideTypes<AssignmentRow, { merge: false }>()

  if (error) throw describeError('Не удалось создать задание', error)
  return fromRow(data)
}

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

export async function deleteAssignment(id: string): Promise<void> {
  const { error } = await supabase.from('assignments').delete().eq('id', id)
  if (error) throw describeError('Не удалось удалить задание', error)
}
