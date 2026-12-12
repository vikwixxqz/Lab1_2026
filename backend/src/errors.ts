// ===== ЛР 8: ошибка с HTTP-кодом для единого формата ответа =====
// { error: { code, message } } — code для программы, message для человека

export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message)
  }
}
