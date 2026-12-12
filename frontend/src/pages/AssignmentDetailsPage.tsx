import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ListStatus } from '../components/ListStatus'
import { useAssignment } from '../hooks/useAssignments'
import { deleteAssignment } from '../services/assignments'

type AssignmentDetailsPageProps = {
  userId: string
}

const statusLabel = {
  todo: 'К выполнению',
  in_progress: 'В работе',
  done: 'Готово',
} as const

const priorityLabel = {
  low: 'Низкий',
  medium: 'Средний',
  high: 'Высокий',
} as const

export function AssignmentDetailsPage({
  userId,
}: AssignmentDetailsPageProps) {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  // --- ЛР 6: состояние удаления (идёт запрос / ошибка) ---
  const [pending, setPending] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  // --- ЛР 7: карточка сама загружает запись из БД (работает при прямом открытии ссылки) ---
  const { load, retry } = useAssignment(id, userId)

  // ЛР 7: пока запись грузится или ошибка — показываем статус
  if (load.status !== 'success') {
    return <ListStatus load={load} onRetry={retry} loadingText="Загружаем задание…" />
  }
  const assignment = load.data

  // ЛР 2: записи нет; ЛР 7: в том числе чужая (RLS её скрывает)
  if (!assignment) {
    return (
      <section className="details-empty">
        <div className="empty-icon">🔍</div>
        <h1>Задание не найдено</h1>
        <p className="placeholder">
          Записи с таким адресом нет среди ваших заданий. Возможно, оно было удалено.
        </p>
        <Link to="/assignments" className="btn">
          К списку заданий
        </Link>
      </section>
    )
  }

  return (
    <section className="details">
      <div className="details-hero">
        <div className="details-badges">
          <span className={`badge status-${assignment.status}`}>
            {statusLabel[assignment.status]}
          </span>
          <span className={`badge priority-${assignment.priority}`}>
            {priorityLabel[assignment.priority]}
          </span>
        </div>
        <h1>{assignment.title}</h1>
        {/* ЛР 7: название курса вместо id */}
        <p className="details-course">{assignment.courseName}</p>
      </div>

      <div className="details-body">
        <div className="details-block">
          <h2>Описание</h2>
          <p>{assignment.description || '—'}</p>
        </div>

        <div className="details-grid">
          <div className="details-stat">
            <span className="stat-label">Срок сдачи</span>
            <span className="stat-value">{assignment.dueDate}</span>
          </div>
          <div className="details-stat">
            <span className="stat-label">Приоритет</span>
            <span className="stat-value">
              {priorityLabel[assignment.priority]}
            </span>
          </div>
          <div className="details-stat">
            <span className="stat-label">Статус</span>
            <span className="stat-value">{statusLabel[assignment.status]}</span>
          </div>
          <div className="details-stat">
            <span className="stat-label">Курс</span>
            {/* --- ЛР 7: название курса из связанного запроса --- */}
            <span className="stat-value">{assignment.courseName}</span>
          </div>
        </div>
      </div>

      {deleteError && (
        <p className="form-error" role="alert">
          {deleteError}
        </p>
      )}

      <div className="form-actions">
        <Link to={`/assignments/${assignment.id}/edit`} className="btn">
          Редактировать
        </Link>
        {/* ЛР 3: удаление с подтверждением; ЛР 6: в Supabase, кнопка блокируется на время запроса */}
        <button
          type="button"
          className="btn btn-danger"
          disabled={pending}
          onClick={async () => {
            if (!window.confirm(`Удалить задание «${assignment.title}»?`)) return
            setPending(true)
            setDeleteError('')
            try {
              // ЛР 7: удаление напрямую через сервис
              await deleteAssignment(assignment.id)
              navigate('/assignments', { replace: true })
            } catch (error: unknown) {
              setDeleteError(
                error instanceof Error ? error.message : 'Не удалось удалить запись.',
              )
              setPending(false)
            }
          }}
        >
          {pending ? 'Удаляем…' : 'Удалить'}
        </button>
        <Link to="/assignments" className="btn btn-ghost">
          ← К списку
        </Link>
      </div>
    </section>
  )
}