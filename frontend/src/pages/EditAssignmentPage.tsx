import { Link, useNavigate, useParams } from 'react-router'
import { AssignmentForm } from '../components/AssignmentForm'
import { ListStatus } from '../components/ListStatus'
import { useAssignment } from '../hooks/useAssignments'
import { updateAssignment } from '../services/assignments'
import type { AssignmentDraft } from '../types/assignment'

type EditAssignmentPageProps = {
  userId: string
}

export function EditAssignmentPage({ userId }: EditAssignmentPageProps) {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  // --- ЛР 7: запись загружается из Supabase по id ---
  const { load, retry } = useAssignment(id, userId)

  if (load.status !== 'success') {
    return <ListStatus load={load} onRetry={retry} loadingText="Загружаем задание…" />
  }
  const assignment = load.data

  if (!assignment) {
    return (
      <section className="details-empty">
        <h1>Задание не найдено</h1>
        <p className="placeholder">Записи с таким адресом нет среди ваших заданий.</p>
        <Link to="/assignments" className="btn">
          К списку заданий
        </Link>
      </section>
    )
  }

  const initialValues: AssignmentDraft = {
    title: assignment.title,
    description: assignment.description,
    status: assignment.status,
    dueDate: assignment.dueDate,
    priority: assignment.priority,
    course: assignment.course,
  }

  return (
    <section>
      <h1>Редактирование задания</h1>
      <AssignmentForm
        key={assignment.id}
        initialValues={initialValues}
        // --- ЛР 6–7: изменение в Supabase; карточка затем заново
        // загружает сохранённую строку тем же select (шаг 9) ---
        onSave={async (draft) => {
          const saved = await updateAssignment(assignment.id, draft)
          navigate(`/assignments/${saved.id}`)
        }}
        onCancel={() => navigate(`/assignments/${assignment.id}`)}
      />
    </section>
  )
}
