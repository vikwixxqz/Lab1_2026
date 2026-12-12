import { Route, Routes } from 'react-router'
import { AppLayout } from './app/AppLayout'
import { RequireAuth } from './app/RequireAuth'
import { useAuth } from './hooks/useAuth'
import { HomePage } from './pages/HomePage'
import { AuthPage } from './pages/AuthPage'
import { AssignmentsPage } from './pages/AssignmentsPage'
import { AssignmentDetailsPage } from './pages/AssignmentDetailsPage'
import { NewAssignmentPage } from './pages/NewAssignmentPage'
import { EditAssignmentPage } from './pages/EditAssignmentPage'
import { NotFoundPage } from './pages/NotFoundPage'
import './App.css'

export default function App() {
  // --- ЛР 6: состояние авторизации (один вызов useAuth) ---
  const auth = useAuth()
  const userId = auth.status === 'authenticated' ? auth.session.user.id : ''

  // --- ЛР 7: страницы сами загружают данные из Supabase (список с фильтрами,
  // одна запись по id). userId в key: при смене аккаунта страница монтируется
  // заново и не показывает данные прежнего пользователя ---
  return (
    <Routes>
      <Route element={<AppLayout auth={auth} />}>
        <Route index element={<HomePage />} />
        {/* --- ЛР 6: публичная страница входа --- */}
        <Route path="auth" element={<AuthPage auth={auth} />} />

        {/* --- ЛР 6: личные страницы только после входа --- */}
        <Route element={<RequireAuth auth={auth} />}>
          <Route
            path="assignments"
            element={<AssignmentsPage key={userId} userId={userId} />}
          />
          <Route
            path="assignments/new"
            element={<NewAssignmentPage key={userId} />}
          />
          <Route
            path="assignments/:id"
            element={<AssignmentDetailsPage key={userId} userId={userId} />}
          />
          <Route
            path="assignments/:id/edit"
            element={<EditAssignmentPage key={userId} userId={userId} />}
          />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
