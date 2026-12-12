import type { LoadState } from '../types/assignment'

type ListStatusProps<T> = {
  load: LoadState<T>
  onRetry: () => void
  loadingText?: string
}

// --- ЛР 6: общее отображение загрузки и ошибки ---
// --- ЛР 7: ошибка — отдельное состояние с кнопкой повтора ---
export function ListStatus<T>({ load, onRetry, loadingText }: ListStatusProps<T>) {
  if (load.status === 'loading') {
    return (
      <p className="placeholder" role="status">
        {loadingText ?? 'Загружаем задания…'}
      </p>
    )
  }
  if (load.status === 'error') {
    return (
      <div className="list-error">
        <p className="form-error" role="alert">{load.message}</p>
        <button type="button" className="btn btn-ghost" onClick={onRetry}>
          Повторить
        </button>
      </div>
    )
  }
  return null
}
