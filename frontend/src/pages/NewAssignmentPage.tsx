import { useNavigate } from 'react-router'
import { AssignmentForm } from '../components/AssignmentForm'
import { createAssignment } from '../services/assignments'
import type { AssignmentDraft } from '../types/assignment'


const emptyAssignment: AssignmentDraft = {
  title: '',
  description: '',
  status: 'todo',
  dueDate: '',
  priority: 'medium',
  course: '',
}

export function NewAssignmentPage() {
  const navigate = useNavigate()

  // --- ЛР 6–7: создание в Supabase; переход только после ответа базы,
  // карточка загружает сохранённую строку с названием курса ---
  async function handleSave(draft: AssignmentDraft) {
    const created = await createAssignment(draft)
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