# API «Учебного менеджера» (ЛР 8)

Backend: Node.js + TypeScript + Express, папка `backend/`.
Базовый адрес локально: `http://localhost:3000` (порт — переменная `PORT`).

Все ошибки возвращаются в едином формате:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Понятное описание" } }
```

Stack trace, пути файлов и внутренние объекты в ответ не попадают.

## GET /api/health

Проверка, что API запущен. Ничего не изменяет.

- Вход: нет.
- Успех: `200`

```
GET /api/health
200 { "status": "ok" }
```

## POST /api/summary/:kind

Сводка по присланному набору заданий. Поддерживается один вид: `kind = assignments`.
API не читает Supabase, не получает access token и не сохраняет присланные данные.

> Маршрут существует только в ЛР 8. В ЛР 9 он будет заменён серверной сводкой по БД
> (авторизованный путь React → Node → Supabase).

**Вход** — заголовок `Content-Type: application/json`, тело до 100 КБ:

```json
{ "items": [ { "status": "todo", "dueDate": "2026-09-30" } ] }
```

- `items` — массив, не больше 500 элементов;
- `status` — `todo`, `in_progress` или `done`;
- `dueDate` — календарная дата `YYYY-MM-DD` или `null`;
- лишние поля элементов отбрасываются.

**Расчёт** (сервер считает сам, готовые числа от клиента не принимаются):

- `active` — задания со статусом не `done`;
- `completed` — задания со статусом `done`;
- `overdue` — не `done` и `dueDate` раньше сегодняшней даты (UTC). Срок «сегодня» не просрочен.

**Ответы:**

```
POST /api/summary/assignments
Body: { "items": [{ "status": "todo", "dueDate": "2026-09-30" }] }
200  { "data": { "active": 1, "completed": 0, "overdue": 0 } }
400  { "error": { "code": "VALIDATION_ERROR", "message": "..." } }
```

| Код | code | Когда |
|---|---|---|
| 200 | — | корректное тело, `{ "data": { active, completed, overdue } }` |
| 400 | `VALIDATION_ERROR` | тело не объект, `items` не массив или больше 500, неверный `status`/`dueDate` |
| 400 | `INVALID_JSON` | тело не является корректным JSON |
| 404 | `NOT_FOUND` | неизвестный `kind` (например `/api/summary/tasks`) |
| 413 | `PAYLOAD_TOO_LARGE` | тело больше 100 КБ |
| 500 | `INTERNAL_ERROR` | непредвиденная ошибка сервера |

## Любой другой маршрут

```
GET /api/unknown
404 { "error": { "code": "NOT_FOUND", "message": "Маршрут не найден" } }
```

## CORS

Ответы разрешено читать только странице с адресом `FRONTEND_ORIGIN`
(по умолчанию `http://localhost:5173`), методы `GET` и `POST`, заголовок `Content-Type`.
CORS не является авторизацией: он не блокирует curl и другие клиенты.

## Проверка вручную (curl)

```bash
curl http://localhost:3000/api/health
curl -X POST http://localhost:3000/api/summary/assignments -H "Content-Type: application/json" -d "{\"items\":[{\"status\":\"todo\",\"dueDate\":\"2026-09-30\"}]}"
curl -X POST http://localhost:3000/api/summary/assignments -H "Content-Type: application/json" -d "{\"items\":"
curl http://localhost:3000/api/unknown
```
