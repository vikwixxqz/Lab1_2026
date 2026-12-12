// ===== ЛР 7: хуки загрузки заданий из Supabase =====
// Раньше (ЛР 6) список грузился в App; теперь каждая страница загружает свои данные

import { useEffect, useState } from 'react'
import type { Assignment, LoadState } from '../types/assignment'
import {
  getAssignment,
  getAssignments,
} from '../services/assignments'
import type { AssignmentFilters } from '../services/assignments'

// ЛР 7: текст ошибки для показа пользователю
function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback
}

// --- ЛР 7: список заданий; перезагружается при смене фильтров, аккаунта или «Повторить» ---
export function useAssignments(filters: AssignmentFilters, userId: string) {
  const [load, setLoad] = useState<LoadState<Assignment[]>>({
    status: 'loading',
    data: null,
  })
  const [attempt, setAttempt] = useState(0)
  const [loadedFor, setLoadedFor] = useState(userId)

  // ЛР 7 (как в ЛР 6): при смене аккаунта прежний список сразу очищается
  if (loadedFor !== userId) {
    setLoadedFor(userId)
    setLoad({ status: 'loading', data: null })
  }

  useEffect(() => {
    let active = true
    // ЛР 7: при повторном запросе старый список остаётся на экране приглушённым
    setLoad((current) => ({
      status: 'loading',
      data: current.status === 'success' ? current.data : null,
    }))
    getAssignments(filters)
      .then((data) => {
        if (active) setLoad({ status: 'success', data })
      })
      .catch((error: unknown) => {
        if (active) {
          setLoad({ status: 'error', message: messageOf(error, 'Не удалось загрузить задания.') })
        }
      })
    return () => {
      active = false
    }
  }, [filters, userId, attempt])

  return { load, retry: () => setAttempt((n) => n + 1) }
}

// --- ЛР 7: одна запись по id для карточки и редактирования ---
export function useAssignment(id: string, userId: string) {
  const [load, setLoad] = useState<LoadState<Assignment | null>>({
    status: 'loading',
    data: null,
  })
  const [attempt, setAttempt] = useState(0)
  const [loadedFor, setLoadedFor] = useState(`${userId}:${id}`)

  // ЛР 7: другой id или аккаунт — старая запись сразу убирается
  if (loadedFor !== `${userId}:${id}`) {
    setLoadedFor(`${userId}:${id}`)
    setLoad({ status: 'loading', data: null })
  }

  useEffect(() => {
    let active = true
    getAssignment(id)
      .then((data) => {
        if (active) setLoad({ status: 'success', data })
      })
      .catch((error: unknown) => {
        if (active) {
          setLoad({ status: 'error', message: messageOf(error, 'Не удалось загрузить задание.') })
        }
      })
    return () => {
      active = false
    }
  }, [id, userId, attempt])

  return {
    load,
    retry: () => {
      setLoad({ status: 'loading', data: null })
      setAttempt((n) => n + 1)
    },
  }
}
