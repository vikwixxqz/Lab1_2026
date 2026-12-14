import { useNavigate } from 'react-router'
import { AssignmentForm } from '../components/AssignmentForm'
import { createAssignmentViaApi } from '../services/assignments'
import type { AssignmentDraft } from '../types/assignment'


const emptyAssignment: AssignmentDraft = {
  title: '',
  description: '',
  status: 'todo',
  dueDate: '',
  priority: 'medium',
  course: '',
}

type NewAssignmentPageProps = {
  // ЛР 9: access token текущей сессии для запроса к Node API
  accessToken: string
}

export function NewAssignmentPage({ accessToken }: NewAssignmentPageProps) {
  const navigate = useNavigate()

  // ЛР 6: создание задания в Supabase
  // ЛР 7: переход на карточку только после ответа базы
  // ЛР 9: создание идёт через Node API: React → Node → Supabase (201)
  async function handleSave(draft: AssignmentDraft) {
    const created = await createAssignmentViaApi(draft, accessToken)
    navigate(`/assignments/${created.id}`)
  }

  return (
    <section>
      <h1>Создание задания</h1>
      <AssignmentForm
        initialValues={emptyAssignment}
        onSave={handleSave}
        onCancel={() => navigate('/assignments')}
      />
    </section>
  )
}