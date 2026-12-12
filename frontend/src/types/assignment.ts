export type AssignmentStatus = 'todo' | 'in_progress' | 'done'

export type Assignment = {
  id: string
  title: string
  description: string
  status: AssignmentStatus
  dueDate: string
  priority: 'low' | 'medium' | 'high'
  course: string // ЛР 4: id курса из справочника (в БД — course_id)
  courseName: string // ЛР 7: название курса, приходит из связанного запроса
}

// ЛР 3: черновик формы (без id)
// ЛР 7: courseName исключён — его задаёт база, а не форма
export type AssignmentDraft = Omit<Assignment, 'id' | 'courseName'>

// --- ЛР 6: состояние загрузки данных из Supabase (загрузка / ошибка / успех) ---
// --- ЛР 7: обобщённый тип с data — подходит и для списка, и для одной записи ---
export type LoadState<T> =
  | { status: 'loading'; data: T | null }
  | { status: 'error'; message: string }
  | { status: 'success'; data: T }
