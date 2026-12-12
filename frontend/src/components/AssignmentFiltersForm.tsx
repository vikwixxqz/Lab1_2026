// ===== ЛР 7: панель фильтров списка заданий (шаг 7) =====
// Поля меняют только черновик; запрос уходит по кнопке «Применить»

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
  // ЛР 7: черновик фильтров (ещё не применён)
  const [draft, setDraft] = useState<AssignmentFilters>(value)

  // ЛР 7: «Применить» — передаёт черновик странице, она делает запрос
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onApply({ ...draft })
  }

  // ЛР 7: «Сбросить» — очищает поля и сразу загружает все записи
  function reset() {
    setDraft(emptyAssignmentFilters)
    onApply(emptyAssignmentFilters)
  }

  return (
    <form className="filter-panel" onSubmit={submit} aria-label="Фильтры заданий">
      {/* ЛР 7: фильтр по курсу (значения из справочника ЛР 5) */}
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

      {/* ЛР 7: фильтр «Срок до» — задания со сроком не позже даты */}
      <div className="filter-field">
        <label htmlFor="filter-due">Срок до</label>
        <input
          id="filter-due"
          type="date"
          value={draft.dueTo}
          onChange={(e) => setDraft({ ...draft, dueTo: e.target.value })}
        />
      </div>

      {/* ЛР 3: фильтр по статусу; ЛР 7: перенесён в панель и в запрос к БД */}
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

      {/* ЛР 7: сообщение, пока выполняется запрос */}
      {pending && (
        <p className="filter-status" role="status">
          Выполняем запрос…
        </p>
      )}
    </form>
  )
}
