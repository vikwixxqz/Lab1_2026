// ===== ЛР 8: экран сводки — расчёт на собственном backend API =====
// Три состояния: ещё не рассчитывали / расчёт идёт / результат или ошибка
// ЛР 9: сводка по БД за период — сервер сам читает строки пользователя (GET /api/summary)

import { useState } from 'react'
import type { Assignment } from '../types/assignment'
import { getAssignmentSummary } from '../services/summary'
import type { AssignmentSummary, SummaryRange } from '../services/summary'
import { ApiError } from '../services/api'

type SummaryState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: AssignmentSummary; listVersion: Assignment[] | null; range: SummaryRange }
  | { status: 'error'; message: string; sessionExpired: boolean }

type Props = {
  // ЛР 8: текущий список; ЛР 9: нужен только чтобы заметить изменения и пометить результат устаревшим
  items: Assignment[] | null
  // ЛР 9: access token текущей сессии (из useAuth, обновляется при refresh)
  accessToken: string
}

// ЛР 9: период по умолчанию — текущий месяц (YYYY-MM-01 … последний день)
function currentMonth(): SummaryRange {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  const y = now.getFullYear()
  const m = now.getMonth() + 1
  const last = new Date(y, m, 0).getDate()
  return { from: `${y}-${pad(m)}-01`, to: `${y}-${pad(m)}-${pad(last)}` }
}

export function SummaryPanel({ items, accessToken }: Props) {
  const [state, setState] = useState<SummaryState>({ status: 'idle' })
  // ЛР 9: поля периода
  const [range, setRange] = useState<SummaryRange>(currentMonth)

  // ЛР 8: результат устарел, если список изменился после расчёта
  // ЛР 9: … или изменили период
  const stale =
    state.status === 'success' &&
    (state.listVersion !== items ||
      state.range.from !== range.from ||
      state.range.to !== range.to)

  // ЛР 8: «Рассчитать» — кнопка заблокирована до ответа
  // ЛР 9: запрос GET /api/summary с периодом и токеном
  async function calculate() {
    if (state.status === 'loading') return
    if (!range.from || !range.to) {
      setState({ status: 'error', message: 'Укажите обе даты периода.', sessionExpired: false })
      return
    }
    const requested = { ...range }
    const listVersion = items
    setState({ status: 'loading' })
    try {
      const data = await getAssignmentSummary(requested, accessToken)
      setState({ status: 'success', data, listVersion, range: requested })
    } catch (error: unknown) {
      setState({
        status: 'error',
        message: error instanceof Error ? error.message : 'Не удалось рассчитать сводку.',
        // ЛР 9: 401 — предлагаем войти снова
        sessionExpired: error instanceof ApiError && error.status === 401,
      })
    }
  }

  return (
    <section className="summary-panel" aria-labelledby="summary-title">
      <div className="summary-header">
        <h2 id="summary-title">Сводка по сроку сдачи</h2>
      </div>

      {/* ЛР 9: период сводки (обе даты включаются) */}
      <div className="summary-range">
        <div className="filter-field">
          <label htmlFor="summary-from">С</label>
          <input
            id="summary-from"
            type="date"
            value={range.from}
            onChange={(e) => setRange({ ...range, from: e.target.value })}
          />
        </div>
        <div className="filter-field">
          <label htmlFor="summary-to">По</label>
          <input
            id="summary-to"
            type="date"
            value={range.to}
            onChange={(e) => setRange({ ...range, to: e.target.value })}
          />
        </div>
        <button
          type="button"
          className="btn btn-small"
          onClick={calculate}
          disabled={state.status === 'loading'}
        >
          {state.status === 'loading' ? 'Считаем…' : 'Рассчитать'}
        </button>
      </div>

      {/* ЛР 8: состояние «ещё не рассчитывали» */}
      {state.status === 'idle' && (
        <p className="placeholder">
          Выберите период и нажмите «Рассчитать» — сервер посчитает ваши задания из базы.
        </p>
      )}

      {/* ЛР 8: состояние «расчёт выполняется» */}
      {state.status === 'loading' && (
        <p className="placeholder" role="status">Сервер считает сводку…</p>
      )}

      {/* ЛР 8: ошибка API — CRUD при этом продолжает работать */}
      {state.status === 'error' && (
        <div>
          <p className="form-error" role="alert">{state.message}</p>
          {/* ЛР 9: при 401 — повторный вход в новой вкладке, страница и данные остаются */}
          {state.sessionExpired && (
            <a href="/auth" target="_blank" rel="noreferrer" className="btn btn-ghost btn-small">
              Войти снова
            </a>
          )}
        </div>
      )}

      {/* ЛР 8: результат; при изменении данных помечается устаревшим */}
      {state.status === 'success' && (
        <>
          <div className={stale ? 'summary-stats is-stale' : 'summary-stats'}>
            <div className="summary-stat">
              <span className="stat-value">{state.data.active}</span>
              <span className="stat-label">Активные</span>
            </div>
            <div className="summary-stat">
              <span className="stat-value">{state.data.completed}</span>
              <span className="stat-label">Выполнены</span>
            </div>
            <div className="summary-stat summary-overdue">
              <span className="stat-value">{state.data.overdue}</span>
              <span className="stat-label">Просрочены</span>
            </div>
          </div>
          {/* ЛР 9: какой период и на какую дату посчитал сервер */}
          <p className="summary-meta">
            Заданий в периоде {state.data.from} — {state.data.to}: {state.data.total}.
            Просрочка считается на {state.data.today}.
          </p>
          {stale && (
            <p className="summary-stale" role="status">
              Данные или период изменились — результат устарел. Нажмите «Рассчитать» ещё раз.
            </p>
          )}
        </>
      )}
    </section>
  )
}
