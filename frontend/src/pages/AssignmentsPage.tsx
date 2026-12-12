import { useState } from 'react'
import { Link } from 'react-router'
import { AssignmentCard } from '../components/AssignmentCard'
import { AssignmentFiltersForm } from '../components/AssignmentFiltersForm'
import { ListStatus } from '../components/ListStatus'
import { useAssignments } from '../hooks/useAssignments'
import { useCourses } from '../hooks/useCourses'
import {
  emptyAssignmentFilters,
  hasActiveFilters,
} from '../services/assignments'
import type { AssignmentFilters } from '../services/assignments'

type AssignmentsPageProps = {
  userId: string
}

export function AssignmentsPage({ userId }: AssignmentsPageProps) {
  // --- ЛР 7: применённые фильтры — источник истины для запроса ---
  const [appliedFilters, setAppliedFilters] =
    useState<AssignmentFilters>(emptyAssignmentFilters)
  // Ключ формы фильтров: сброс из пустого состояния обновляет и поля формы
  const [formKey, setFormKey] = useState(0)
  const { load, retry } = useAssignments(appliedFilters, userId)
  const { load: coursesLoad } = useCourses()
  const courses = coursesLoad.status === 'success' ? coursesLoad.data : []

  const hasFilters = hasActiveFilters(appliedFilters)
  const pending = load.status === 'loading'

  function resetFilters() {
    setAppliedFilters(emptyAssignmentFilters)
    setFormKey((n) => n + 1)
  }

  return (
    <section>
      <div className="page-header">
        <h1>Мои задания</h1>
        <Link to="/assignments/new" className="btn">
          Добавить задание
        </Link>
      </div>

      <AssignmentFiltersForm
        key={formKey}
        value={appliedFilters}
        courses={courses}
        pending={pending}
        onApply={setAppliedFilters}
      />

      {/* --- ЛР 7: различаем загрузку, ошибку, пустой список и «нет совпадений» (шаг 8) --- */}
      {load.status === 'error' ? (
        <ListStatus load={load} onRetry={retry} />
      ) : load.data === null ? (
        <ListStatus load={load} onRetry={retry} />
      ) : load.data.length === 0 ? (
        pending ? (
          <ListStatus load={load} onRetry={retry} />
        ) : hasFilters ? (
          <div className="empty-state">
            <p className="placeholder">Совпадений нет. Измените условия или сбросьте фильтры.</p>
            <button type="button" className="btn btn-ghost" onClick={resetFilters}>
              Сбросить фильтры
            </button>
          </div>
        ) : (
          <div className="empty-state">
            <p className="placeholder">Заданий пока нет. Создайте первое.</p>
            <Link to="/assignments/new" className="btn">
              Создать задание
            </Link>
          </div>
        )
      ) : (
        <div className={pending ? 'task-list is-pending' : 'task-list'} aria-busy={pending}>
          {load.data.map((assignment) => (
            <AssignmentCard key={assignment.id} assignment={assignment} />
          ))}
        </div>
      )}
    </section>
  )
}
