# API «Учебного менеджера»

Backend: Node.js + TypeScript + Express, папка `backend/`.
Базовый адрес локально: `http://localhost:3000` (порт — переменная `PORT`).

- ЛР 8: API появился (health и временная сводка по присланному набору).
- ЛР 9: API проверяет пользователя через Supabase Auth и работает с БД от его имени.
  **Временный `POST /api/summary/:kind` из ЛР 8 удалён** — браузер больше не присылает
  массив для расчёта; сервер сам загружает строки (`GET /api/summary`).

## Авторизация (ЛР 9)

Защищённые маршруты требуют заголовок с access token текущей сессии Supabase:

```
Authorization: Bearer <access_token>
```

1. Сервер проверяет форму заголовка, затем вызывает `supabase.auth.getUser(token)` —
   сетевую проверку подписи и срока (простое base64-декодирование JWT не используется).
2. `user.id` берётся только из ответа `getUser`; `owner_id` из тела или query не принимается.
3. Для каждого HTTP-запроса создаётся **отдельный** Supabase-клиент с опцией `accessToken`
   и publishable key — PostgreSQL видит роль `authenticated` и `auth.uid()`, действуют политики RLS ЛР 6–7.
4. Secret key и `service_role` не используются. Сервер не хранит и не обновляет сессии.

Отсутствующий, неверный, истёкший токен или удалённый пользователь — одинаковый безопасный `401`.

## Формат ошибок

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Проверьте поля задания", "fields": { "title": "..." } } }
```

`fields` — необязательно, только для ошибок отдельных полей. Stack trace, SQL и внутренние
объекты в ответ не попадают.

| Код | code | Когда |
|---|---|---|
| 400 | `VALIDATION_ERROR` | неверные поля тела / параметры периода; `owner_id` в теле; курс не существует (FK) |
| 400 | `INVALID_JSON` | тело не является корректным JSON |
| 401 | `UNAUTHORIZED` | нет `Authorization: Bearer …`, токен неверный или истёк |
| 403 | `FORBIDDEN` | база отклонила операцию политикой RLS |
| 404 | `NOT_FOUND` | неизвестный маршрут |
| 409 | `CONFLICT` | нарушение UNIQUE (в текущей схеме уникальных правил для заданий нет — 409 не создаётся искусственно) |
| 413 | `PAYLOAD_TOO_LARGE` | тело больше 100 КБ |
| 500 | `INTERNAL_ERROR` | непредвиденная ошибка, Supabase недоступен |

## GET /api/health

Публичный, без токена. Ничего не изменяет.

```
GET /api/health
200 { "status": "ok" }
```

## POST /api/assignments (ЛР 9)

Создание задания: React → Node → Supabase. Требуется Bearer token.

**Вход** — `Content-Type: application/json`, только редактируемые поля:

```json
{
  "courseId": "math",
  "title": "Контрольная",
  "description": "",
  "status": "todo",
  "dueDate": "2026-12-20",
  "priority": "high"
}
```

- `courseId` — id курса из справочника (строка до 64 символов);
- `title` — 3–100 символов (пробелы по краям обрезаются);
- `description` — строка до 2000 символов, необязательна; для `status = done` обязательна;
- `status` — `todo` | `in_progress` | `done`;
- `dueDate` — календарная дата `YYYY-MM-DD`;
- `priority` — `low` | `medium` | `high`;
- `owner_id`, `id`, `created_at` передавать нельзя → `400`; прочие неизвестные поля игнорируются.

**Успех** — `201`, сохранённая строка БД вместе с курсом:

```json
{
  "data": {
    "id": "6f1c…",
    "owner_id": "a1b2…",
    "course_id": "math",
    "title": "Контрольная",
    "description": "",
    "status": "todo",
    "due_date": "2026-12-20",
    "priority": "high",
    "created_at": "2026-12-14T10:00:00+00:00",
    "courses": { "id": "math", "name": "Математика" }
  }
}
```

**Ошибки:** `400` (поля, `owner_id`, несуществующий курс), `401`, `403`, `500`.

```
400 { "error": { "code": "VALIDATION_ERROR", "message": "Проверьте поля задания",
                 "fields": { "title": "Название — от 3 до 100 символов" } } }
401 { "error": { "code": "UNAUTHORIZED", "message": "Требуется вход" } }
```

## GET /api/summary?from=YYYY-MM-DD&to=YYYY-MM-DD (ЛР 9)

Личная сводка по заданиям пользователя со сроком сдачи в периоде. Требуется Bearer token.

- `from`, `to` — обязательны, календарные даты; **обе границы включаются** (`due_date` — тип `date`);
- `from ≤ to`, период не длиннее 366 дней;
- сервер загружает строки сам (RLS оставляет только строки владельца) **постранично по 500**,
  поэтому учитывается весь набор, а не только первая страница ответа;
- «сегодня» — календарная дата в часовом поясе `APP_TIME_ZONE` (по умолчанию `Europe/Chisinau`);
- расчёт — та же чистая функция ЛР 8: `active` (не `done`), `completed` (`done`),
  `overdue` (не `done` и срок раньше «сегодня»; срок «сегодня» не просрочен).

```
GET /api/summary?from=2026-12-01&to=2026-12-31
Authorization: Bearer <access_token>

200 { "data": { "active": 2, "completed": 1, "overdue": 1, "total": 3,
                "from": "2026-12-01", "to": "2026-12-31", "today": "2026-12-14" } }
400 { "error": { "code": "VALIDATION_ERROR", "message": "Начало периода позже конца", "fields": { "from": "..." } } }
401 { "error": { "code": "UNAUTHORIZED", "message": "Сессия недействительна" } }
```

## Удалённый маршрут ЛР 8

`POST /api/summary/:kind` (сводка по присланному браузером массиву) существовал только в ЛР 8.
Теперь он отвечает `404` как неизвестный маршрут.

## Любой другой маршрут

```
GET /api/unknown
404 { "error": { "code": "NOT_FOUND", "message": "Маршрут не найден" } }
```

## CORS

Ответы разрешено читать только странице `FRONTEND_ORIGIN` (по умолчанию `http://localhost:5173`),
методы `GET`, `POST`, заголовки `Content-Type`, `Authorization`.
CORS не является авторизацией: проверку пользователя выполняют `getUser` и RLS.

## Остальной CRUD

Чтение списка и записи, изменение и удаление заданий пока идут из frontend напрямую в Supabase
под RLS (ЛР 6–7). Это осознанная граница обязательного объёма ЛР 9.

## Проверка вручную (curl)

```bash
curl http://localhost:3000/api/health
curl -i "http://localhost:3000/api/summary?from=2026-12-01&to=2026-12-31"
curl -i "http://localhost:3000/api/summary?from=2026-12-01&to=2026-12-31" -H "Authorization: Bearer random-string"
curl -i -X POST http://localhost:3000/api/summary/assignments -H "Content-Type: application/json" -d "{\"items\":[]}"
```

Запросы с настоящим токеном удобнее проверять из интерфейса (вкладка Network).
Токены не копируйте в чат, отчёт и репозиторий.
