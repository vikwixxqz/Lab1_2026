import { useState } from 'react'
import { Link } from 'react-router'
import { AssignmentCard } from '../components/AssignmentCard'
import { AssignmentFiltersForm } from '../components/AssignmentFiltersForm'
import { ListStatus } from '../components/ListStatus'
import { SummaryPanel } from '../components/SummaryPanel'
import { useAssignments } from '../hooks/useAssignments'
import { useCourses } from '../hooks/useCourses'
import {
  emptyAssignmentFilters,
  hasActiveFilters,
} from '../services/assignments'
import type { AssignmentFilters } from '../services/assignments'

type AssignmentsPageProps = {
  userId: string
  // ЛР 9: access token для сводки через Node API
  accessToken: string
}

export function AssignmentsPage({ userId, accessToken }: AssignmentsPageProps) {
  // --- ЛР 7: применённые фильтры — по ним строится запрос к БД ---
  const [appliedFilters, setAppliedFilters] =
    useState<AssignmentFilters>(emptyAssignmentFilters)
  // ЛР 7: ключ формы фильтров — при сбросе из пустого состояния поля тоже очищаются
  const [formKey, setFormKey] = useState(0)
  // ЛР 7: список загружается из Supabase с учётом фильтров
  const { load, retry } = useAssignments(appliedFilters, userId)
  // ЛР 7: курсы из справочника для фильтра «Курс»
  const { load: coursesLoad } = useCourses()
  const courses = coursesLoad.status === 'success' ? coursesLoad.data : []

  const hasFilters = hasActiveFilters(appliedFilters)
  const pending = load.status === 'loading'

  // ЛР 7: сброс фильтров из сообщения «Совпадений нет»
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

      {/* ЛР 7: панель фильтров (заменила фильтр статуса из ЛР 3) */}
      <AssignmentFiltersForm
        key={formKey}
        value={appliedFilters}
        courses={courses}
        pending={pending}
        onApply={setAppliedFilters}
      />

      {/* --- ЛР 8: сводка, расчёт на backend API --- */}
      {/* --- ЛР 9: сервер сам читает задания пользователя из БД за период --- */}
      <SummaryPanel
        items={load.status === 'success' ? load.data : null}
        accessToken={accessToken}
      />

      {/* --- ЛР 6: загрузка и ошибка с «Повторить» --- */}
      {/* --- ЛР 7: отдельно «Совпадений нет» (есть фильтр) и «Заданий пока нет» (шаг 8) --- */}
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
        // ЛР 7: при повторном запросе список приглушается
        <div className={pending ? 'task-list is-pending' : 'task-list'} aria-busy={pending}>
          {load.data.map((assignment) => (
            <AssignmentCard key={assignment.id} assignment={assignment} />
          ))}
        </div>
      )}
    </section>
  )
}
