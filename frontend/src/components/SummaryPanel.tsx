// ===== ЛР 8: экран сводки — расчёт на собственном backend API =====
// Использует уже загруженный список заданий (ЛР 7) и показывает
// три состояния: ещё не рассчитывали / расчёт идёт / результат или ошибка

import { useState } from 'react'
import type { Assignment } from '../types/assignment'
import { getAssignmentSummary } from '../services/summary'
import type { AssignmentSummary } from '../services/summary'

type SummaryState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: AssignmentSummary; source: Assignment[] }
  | { status: 'error'; message: string }

type Props = {
  items: Assignment[] | null // ЛР 8: текущий список (null — ещё не загружен)
  filtered: boolean // ЛР 8: включены ли фильтры ЛР 7
}

export function SummaryPanel({ items, filtered }: Props) {
  const [state, setState] = useState<SummaryState>({ status: 'idle' })

  // ЛР 8: результат устарел, если список изменился после расчёта
  const stale = state.status === 'success' && state.source !== items

  // ЛР 8: «Рассчитать» — отправка списка в API; кнопка заблокирована до ответа
  async function calculate() {
    if (!items || state.status === 'loading') return
    const source = items
    setState({ status: 'loading' })
    try {
      const data = await getAssignmentSummary(source)
      setState({ status: 'success', data, source })
    } catch (error: unknown) {
      setState({
        status: 'error',
        message: error instanceof Error ? error.message : 'Не удалось рассчитать сводку.',
      })
    }
  }

  return (
    <section className="summary-panel" aria-labelledby="summary-title">
      <div className="summary-header">
        <h2 id="summary-title">
          Сводка {filtered ? 'по отфильтрованным заданиям' : 'по всем заданиям'}
        </h2>
        <button
          type="button"
          className="btn btn-small"
          onClick={calculate}
          disabled={!items || state.status === 'loading'}
        >
          {state.status === 'loading' ? 'Считаем…' : 'Рассчитать'}
        </button>
      </div>

      {/* ЛР 8: состояние «ещё не рассчитывали» */}
      {state.status === 'idle' && (
        <p className="placeholder">Нажмите «Рассчитать», чтобы получить сводку от сервера.</p>
      )}

      {/* ЛР 8: состояние «расчёт выполняется» */}
      {state.status === 'loading' && (
        <p className="placeholder" role="status">Сервер считает сводку…</p>
      )}

      {/* ЛР 8: ошибка API — CRUD при этом продолжает работать */}
      {state.status === 'error' && (
        <p className="form-error" role="alert">{state.message}</p>
      )}

      {/* ЛР 8: результат; при изменении списка помечается устаревшим */}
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
          {stale && (
            <p className="summary-stale" role="status">
              Список изменился — результат устарел. Нажмите «Рассчитать» ещё раз.
            </p>
          )}
        </>
      )}
    </section>
  )
}
