import { useState } from 'react'
import type { FormEvent } from 'react'
import type { AssignmentDraft } from '../types/assignment'
import { useCourses } from '../hooks/useCourses'
import { ApiError } from '../services/api'

type AssignmentFormProps = {
  initialValues: AssignmentDraft
  onSave: (draft: AssignmentDraft) => Promise<void>
  onCancel: () => void
}

// ЛР 9: подписи полей для ошибок, которые вернул API
const fieldLabels: Record<string, string> = {
  courseId: 'Курс',
  title: 'Название',
  description: 'Описание',
  status: 'Статус',
  dueDate: 'Срок',
  priority: 'Приоритет',
}

export function AssignmentForm(props: AssignmentFormProps) {
  // --- ЛР 3: черновик ---
  const [draft, setDraft] = useState(() => ({ ...props.initialValues }))
  const [error, setError] = useState('')

  // --- ЛР 6: асинхронное сохранение в Supabase (шаг 9) ---
  const [pending, setPending] = useState(false)
  const [submitError, setSubmitError] = useState('')
  // --- ЛР 9: ошибки полей от API (400) и признак истёкшей сессии (401) ---
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [sessionExpired, setSessionExpired] = useState(false)

  // --- ЛР 4: справочник (как useTags в методичке) ---
  const { load, retry } = useCourses()
  const courses = load.status === 'success' ? load.data : []
  const selectedCourseExists = courses.some((c) => c.id === draft.course)

  const canSave =
    load.status === 'success' &&
    courses.length > 0 &&
    selectedCourseExists

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    // --- ЛР 4: методичка, шаг 9 ---
    if (!canSave) {
      setError('Дождитесь справочника и выберите доступный курс.')
      return
    }

    // --- ЛР 3: проверки ---
    const title = draft.title.trim()
    const description = draft.description.trim()

    if (title.length < 3 || title.length > 100) {
      setError('Название должно содержать от 3 до 100 символов.')
      return
    }
    if (!draft.dueDate) {
      setError('Укажите срок сдачи.')
      return
    }
    if (draft.status === 'done' && description.length === 0) {
      setError('Для статуса «Готово» нужно заполнить описание результата.')
      return
    }

    setError('')

    // --- ЛР 6: сетевой запрос после локальных проверок ---
    try {
      setPending(true)
      setSubmitError('')
      setFieldErrors({})
      setSessionExpired(false)
      await props.onSave({ ...draft, title, description })
    } catch (error: unknown) {
      // ЛР 6: при любой ошибке черновик остаётся в форме
      setSubmitError(error instanceof Error
        ? error.message : 'Не удалось сохранить запись.')
      // ЛР 9: 400 — ошибки полей; 401 — предложение войти снова
      if (error instanceof ApiError) {
        setFieldErrors(error.fields)
        setSessionExpired(error.status === 401)
      }
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="entity-form" onSubmit={handleSubmit} noValidate>
      <label htmlFor="assignment-title">Название</label>
      <input
        id="assignment-title"
        value={draft.title}
        required
        onChange={(e) => setDraft({ ...draft, title: e.target.value })}
      />

      <label htmlFor="assignment-description">Описание</label>
      <textarea
        id="assignment-description"
        rows={4}
        value={draft.description}
        onChange={(e) => setDraft({ ...draft, description: e.target.value })}
      />

      <label htmlFor="assignment-date">Срок</label>
      <input
        id="assignment-date"
        type="date"
        value={draft.dueDate}
        required
        onChange={(e) => setDraft({ ...draft, dueDate: e.target.value })}
      />

      <label htmlFor="assignment-status">Статус</label>
      <select
        id="assignment-status"
        value={draft.status}
        onChange={(e) => {
          const status = e.target.value
          if (status === 'todo' || status === 'in_progress' || status === 'done') {
            setDraft({ ...draft, status })
          }
        }}
      >
        <option value="todo">К выполнению</option>
        <option value="in_progress">В работе</option>
        <option value="done">Готово</option>
      </select>

      <label htmlFor="assignment-priority">Приоритет</label>
      <select
        id="assignment-priority"
        value={draft.priority}
        onChange={(e) => {
          const priority = e.target.value
          if (priority === 'low' || priority === 'medium' || priority === 'high') {
            setDraft({ ...draft, priority })
          }
        }}
      >
        <option value="low">Низкий</option>
        <option value="medium">Средний</option>
        <option value="high">Высокий</option>
      </select>

      {/* --- ЛР 4: select курса (как task-tag в методичке) --- */}
      <label htmlFor="assignment-course">Курс</label>
      <select
        id="assignment-course"
        value={draft.course}
        required
        disabled={load.status !== 'success' || courses.length === 0}
        onChange={(e) => setDraft({ ...draft, course: e.target.value })}
      >
        <option value="">Выберите курс</option>
        {draft.course !== '' && !selectedCourseExists && (
          <option value={draft.course} disabled>
            Текущий код: {draft.course} — выберите доступный курс
          </option>
        )}
        {courses.map((course) => (
          <option key={course.id} value={course.id}>
            {course.name}
          </option>
        ))}
      </select>

      {/* --- ЛР 4: состояния загрузки (шаг 8) --- */}
      {load.status === 'loading' && <p role="status">Загружаем курсы…</p>}

      {load.status === 'error' && (
        <div>
          <p role="alert">{load.message}</p>
          <button type="button" onClick={retry}>
            Повторить
          </button>
        </div>
      )}

      {load.status === 'success' && courses.length === 0 && (
        <div>
          <p role="status">Курсов пока нет. Сохранение недоступно.</p>
          <button type="button" onClick={retry}>
            Повторить
          </button>
        </div>
      )}

      {/* --- ЛР 5: обновление справочника из Supabase без отправки формы --- */}
      {(load.status === 'loading' ||
        (load.status === 'success' && courses.length > 0)) && (
        <button
          type="button"
          className="btn btn-ghost btn-refresh"
          onClick={retry}
          disabled={load.status === 'loading'}
        >
          <span
            className={load.status === 'loading' ? 'refresh-icon spinning' : 'refresh-icon'}
            aria-hidden="true"
          >
            ↻
          </span>
          Обновить справочник
        </button>
      )}

      {load.status === 'success' &&
        courses.length > 0 &&
        draft.course !== '' &&
        !selectedCourseExists && (
          <p role="status">Выберите курс из загруженного справочника.</p>
        )}

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {/* --- ЛР 6: ошибка сохранения в Supabase --- */}
      {submitError && (
        <div className="form-error" role="alert">
          <p>{submitError}</p>
          {/* --- ЛР 9: ошибки отдельных полей от API --- */}
          {Object.keys(fieldErrors).length > 0 && (
            <ul className="field-errors">
              {Object.entries(fieldErrors).map(([field, message]) => (
                <li key={field}>
                  {fieldLabels[field] ?? field}: {message}
                </li>
              ))}
            </ul>
          )}
          {/* --- ЛР 9: сессия истекла — вход в новой вкладке, черновик здесь сохраняется --- */}
          {sessionExpired && (
            <p>
              <a href="/auth" target="_blank" rel="noreferrer">Войти снова</a>
              {' '}в новой вкладке, затем нажмите «Сохранить» ещё раз.
            </p>
          )}
        </div>
      )}

      <div className="form-actions">
        {/* --- ЛР 6: повторная отправка заблокирована на время запроса --- */}
        <button type="submit" className="btn" disabled={!canSave || pending}>
          {pending ? 'Сохраняем…' : 'Сохранить'}
        </button>
        <button type="button" className="btn btn-ghost" onClick={props.onCancel}
          disabled={pending}>
          Отмена
        </button>
      </div>
    </form>
  )
}