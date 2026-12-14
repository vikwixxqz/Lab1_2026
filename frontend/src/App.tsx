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
  // ЛР 6: id вошедшего пользователя ('' — гость)
  const userId = auth.status === 'authenticated' ? auth.session.user.id : ''
  // ЛР 9: access token текущей сессии для Node API (обновляется вместе с Session при refresh)
  const accessToken = auth.status === 'authenticated' ? auth.session.access_token : ''

  // --- ЛР 7: общий список убран из App — страницы сами загружают данные ---
  // --- ЛР 7: key={userId} — при смене аккаунта страница создаётся заново,
  //     и данные прежнего пользователя не показываются ---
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
            element={<AssignmentsPage key={userId} userId={userId} accessToken={accessToken} />}
          />
          <Route
            path="assignments/new"
            element={<NewAssignmentPage key={userId} accessToken={accessToken} />}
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
