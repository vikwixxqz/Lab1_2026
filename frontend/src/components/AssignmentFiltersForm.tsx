// ===== ЛР 7: панель фильтров (шаг 7) =====
// Черновик фильтров меняется при вводе, запрос — только по кнопке «Применить»

import { useState } from 'react'
import type { FormEvent } from 'react'
import type { Course } from '../types/course'
import { emptyAssignmentFilters } from '../services/assignments'
import type { AssignmentFilters } from '../services/assignments'

type Props = {
  value: AssignmentFilters
  courses: Course[]
  pending: boolean
  onApply: (filters: AssignmentFilters) => void
}

export function AssignmentFiltersForm({ value, courses, pending, onApply }: Props) {
  const [draft, setDraft] = useState<AssignmentFilters>(value)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onApply({ ...draft })
  }

  function reset() {
    setDraft(emptyAssignmentFilters)
    onApply(emptyAssignmentFilters)
  }

  return (
    <form className="filter-panel" onSubmit={submit} aria-label="Фильтры заданий">
      <div className="filter-field">
        <label htmlFor="filter-course">Курс</label>
        <select
          id="filter-course"
          value={draft.courseId}
          onChange={(e) => setDraft({ ...draft, courseId: e.target.value })}
        >
          <option value="all">Все курсы</option>
          {draft.courseId !== 'all' &&
            !courses.some((c) => c.id === draft.courseId) && (
              <option value={draft.courseId}>{draft.courseId}</option>
            )}
          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.name}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-field">
        <label htmlFor="filter-due">Срок до</label>
        <input
          id="filter-due"
          type="date"
          value={draft.dueTo}
          onChange={(e) => setDraft({ ...draft, dueTo: e.target.value })}
        />
      </div>

      <div className="filter-field">
        <label htmlFor="filter-status">Статус</label>
        <select
          id="filter-status"
          value={draft.status}
          onChange={(e) => {
            const status = e.target.value
            if (
              status === 'all' ||
              status === 'todo' ||
              status === 'in_progress' ||
              status === 'done'
            ) {
              setDraft({ ...draft, status })
            }
          }}
        >
          <option value="all">Все</option>
          <option value="todo">К выполнению</option>
          <option value="in_progress">В работе</option>
          <option value="done">Готово</option>
        </select>
      </div>

      <div className="filter-actions">
        <button type="submit" className="btn" disabled={pending}>
          Применить
        </button>
        <button type="button" className="btn btn-ghost" onClick={reset} disabled={pending}>
          Сбросить
        </button>
      </div>

      {pending && (
        <p className="filter-status" role="status">
          Выполняем запрос…
        </p>
      )}
    </form>
  )
}
