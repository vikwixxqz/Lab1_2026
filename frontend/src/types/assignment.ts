export type AssignmentStatus = 'todo' | 'in_progress' | 'done'

export type Assignment = {
  id: string
  title: string
  description: string
  status: AssignmentStatus
  dueDate: string
  priority: 'low' | 'medium' | 'high'
  course: string // id из справочника курсов (в БД — course_id)
  courseName: string // --- ЛР 7: название курса из связанного запроса ---
}

// Черновик формы: id и название курса задаёт база
export type AssignmentDraft = Omit<Assignment, 'id' | 'courseName'>

// --- ЛР 6–7: состояние загрузки данных из Supabase ---
export type LoadState<T> =
  | { status: 'loading'; data: T | null }
  | { status: 'error'; message: string }
  | { status: 'success'; data: T }
