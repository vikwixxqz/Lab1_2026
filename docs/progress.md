# Прогресс

## ЛР 1 — Старт проекта на React и TypeScript

### Результат
Создан каркас приложения «Учебный менеджер» (React + TypeScript + Vite).  
Настроен начальный экран с названием, описанием и заглушкой списка заданий.  
Подготовлены README, .node-version, .gitignore. Проект отправлен в GitHub.

### Проверки 
1. Проект создан через Vite, зависимости установлены.
2. Dev-сервер запускается, экран отображается в браузере.
3. Проверка типов и сборка проходят (`npm run build`).
4. Preview показывает готовую сборку.
5. В корне есть README, .node-version, .gitignore, docs/, frontend/.
6. Изменения закоммичены и отправлены в удалённый репозиторий.

### Коммит ЛР 1
`Lab1: create React TypeScript app`

## ЛР 2 — Страницы и навигация

### Результат
Добавлены главная страница, список заданий (≥5 демонстрационных записей),
карточка по id, экран создания (заглушка), общий layout и React Router.  
Неизвестный адрес и отсутствующая запись обрабатываются отдельно.

### Проверки
1. `/` — главная страница.
2. `/assignments` — список из 5 заданий.
3. Открыты две разные карточки, содержимое различается.
4. Прямое открытие `/assignments/a1` и обновление страницы работают.
5. `/assignments/new` — заглушка и общая навигация.
6. `/*` — «Страница не найдена».
7. `/assignments/*` — «Задание не найдено».
8. `npm run build` проходит без ошибок.

### Коммит ЛР 2
`Lab 2: add pages and navigation`

## ЛР 3 — Формы и локальное состояние

### Результат
Локальный CRUD заданий: создание, редактирование, удаление с подтверждением.
Общий список в состоянии App, переиспользуемая форма, фильтр по статусу,
валидация и пояснение о хранении в памяти.

### Проверки
1. Создание → карточка нового id → список.
2. Редактирование полей и статуса, сохранение.
3. Отмена без сохранения.
4. Ошибки валидации (пустое название, нет срока, «Готово» без описания).
5. Фильтр и сброс; пустые состояния.
6. Удаление: отмена и подтверждение; адрес удалённой записи.
7. После F5 — снова демонстрационные данные.
8. `npm run build` без ошибок.

### Коммит ЛР 3
`Lab 3: add local forms and CRUD`

## ЛР 4 — Загрузка справочника по HTTP

### Результат
Справочник курсов в public/demo/courses.json, сервис getCourses с проверкой
response.ok и структуры, хук useCourses, select в форме создания и редактирования.
Состояния loading / error / empty, повтор без потери черновика.

### Проверки
1. Network: GET /demo/courses.json, выбор курса, создание записи.
2. Медленная сеть — «Загружаем…», поля доступны, Save disabled.
3. Offline → ошибка → Online → «Повторить» — черновик на месте.
4. [] — пустое состояние; неверный JSON — ошибка структуры.
5. CRUD, отмена и фильтр ЛР 3 работают.

## Справочник (ЛР 4)

Курсы загружаются по HTTP из `/demo/courses.json` (папка `public/demo`).
В записи хранится id курса, в форме показывается name.
Пока справочник не загружен или курс не выбран — сохранение недоступно.

### Коммит ЛР 4
`Lab 4: load reference data over HTTP`

## ЛР 5 — Схема данных и справочник в Supabase

### Схема
| Таблица | Назначение | Ключ | Связь | Данные |
|---|---|---|---|---|
| `courses` | справочник курсов (id, name) | `id text` PK | — | публичные (только чтение) |
| `assignments` | задания: поля формы ЛР 3 + owner_id, created_at | `id uuid` PK | `course_id → courses.id` (on update cascade, on delete restrict), `owner_id → auth.users.id` (on delete cascade) | личные (пользователя) |

Ограничения: NOT NULL обязательных полей, UNIQUE имени курса, CHECK непустых id/name курса,
длина названия 3–100, допустимые status и priority, для `done` описание не пустое.
Поле `course` во frontend соответствует `course_id` в БД (преобразование — при переносе заданий в ЛР 6).

### Доступ
- RLS включён на обеих таблицах, все права anon/authenticated отозваны.
- `courses`: `grant select` + политика `courses are publicly readable` (for select, using true).
- `assignments`: прав и политик для клиентских ролей нет — закрыта до ЛР 6.

### Порядок применения
1. SQL Editor → `supabase/migrations/202611210001_initial_schema.sql` (полностью, один раз).
2. SQL Editor → `supabase/seed.sql` (UPSERT, повторный запуск не создаёт новых id).
3. `frontend/.env.local` по образцу `.env.example`, перезапуск Vite.

### Результат
- Установлен `@supabase/supabase-js`, единый клиент `frontend/src/lib/supabase.ts`.
- `getCourses` читает `courses` из Supabase (`select('id, name').order('name')`, AbortSignal),
  проверяет `error` и структуру через `parseCourses`.
- `public/demo/courses.json` удалён, скрытого fallback нет.
- В форме добавлена кнопка «Обновить справочник» (retry без отправки формы и без потери черновика).
- Без `.env.local` на странице показывается ошибка настройки.

### Проверки
1. Чтение: в Network запрос `…/rest/v1/courses?select=id,name&order=name.asc`, в select — курсы из БД;
   в записи сохраняется id, показывается name.
2. Ошибка: неверное имя таблицы в сервисе → сообщение об ошибке и «Повторить»; черновик сохраняется.
3. Пустой результат: `delete from public.courses;` → «Курсов пока нет»; повторный seed → «Повторить» / «Обновить справочник».
4. Изменение name через SQL (`update public.courses set name = 'Веб-разработка (React)' where id = 'web-dev';`)
   → «Обновить справочник» показывает новое имя при прежнем id; затем name возвращён seed.
5. Ограничения: пустой id, пустое name, повтор id отклоняются; вставка задания с несуществующим
   owner_id / course_id отклоняется по FK. Таблица assignments пуста.
6. Запрет записи: insert/update/delete в `courses` и select из `assignments` от anon/authenticated →
   `permission denied` (42501).
7. CRUD, отмена, фильтр и маршруты ЛР 2–3 работают; задания по-прежнему локальные.
8. `npm run build` проходит с проверкой TypeScript.

### Коммит ЛР 5
`Lab 5: add Supabase schema and reference data`


## ЛР 6 — Авторизация и сохранение личных записей

### Настройка Auth
- Вход по email и паролю: включён (Authentication → Sign In / Providers → Email).
- Подтверждение email: включено (настройка Supabase по умолчанию, не отключалось).
- Локальный URL: `http://localhost:5173` — добавлен в Site URL / Redirect URLs (URL Configuration).

### Миграция
`supabase/migrations/202611210002_assignments_owner_policies.sql` (миграция ЛР 5 не изменялась):
- `owner_id` по умолчанию `auth.uid()`;
- `revoke all` у anon и authenticated, затем `grant select, insert, update, delete` только authenticated;
- четыре отдельные политики: `assignments select own`, `insert own`, `update own` (USING + WITH CHECK), `delete own`.

Порядок применения в SQL Editor: миграция ЛР 5 → seed.sql → миграция ЛР 6.

### Модель доступа
- `courses` читают все; изменять клиенты не могут.
- `assignments` читает и изменяет только владелец (`auth.uid() = owner_id`); anon прав нет.

### Результат
- `hooks/useAuth.ts` — состояния checking / guest / authenticated, getSession + onAuthStateChange, отписка при размонтировании.
- `pages/AuthPage.tsx` — режимы «Вход» и «Регистрация», pending, ошибка, сообщение о подтверждении email.
- `app/RequireAuth.tsx` — защита списка, создания, карточки и редактирования; `/auth` публичный.
- В шапке — email пользователя и кнопка «Выйти» (`signOut({ scope: 'local' })`).
- `services/assignments.ts` — getAssignments, createAssignment, updateAssignment, deleteAssignment;
  преобразование snake_case ↔ camelCase (`course` ↔ `course_id`), owner_id не отправляется.
- App: список пуст до входа, очищается при выходе и смене пользователя, loading / error / «Повторить»;
  после создания, изменения и удаления список загружается заново.
- Форма: асинхронное сохранение, pending, блокировка повторной отправки, ошибка без потери черновика.
- Демонстрационные записи ЛР 2 удалены из приложения (`src/data/assignments.ts`).

### Сценарий двух аккаунтов
1. A: создать две записи, обновить страницу, изменить одну, записать её id.
2. Выйти: список очищается, `/assignments/<id>` перенаправляет на `/auth`. Войти как A — изменения на месте.
3. B: список A не виден, `/assignments/<id A>` — «Задание не найдено». Создать запись B, обновить страницу.
4. B: select с `owner_id` пользователя A — пустой результат.
5. B: update / delete по id A — затронуто 0 строк, запись A не изменилась.
6. B: insert с `owner_id` пользователя A — `new row violates row-level security policy`.
7. Снова A: записи A без изменений, запись B не видна.
8. Создание, редактирование, отмена, удаление, фильтр и справочник работают.

### Проверки ошибок
1. Неверный пароль — ошибка у формы, email сохраняется.
2. Регистрация при включённом подтверждении — сообщение «Проверьте почту…», вход не выполняется.
3. Личный URL без входа и во время checking — данные не видны («Проверяем сессию…» → `/auth`).
4. Offline при загрузке и сохранении — видна ошибка, черновик не потерян, есть «Повторить».
5. Двойное нажатие «Сохранить» — кнопка заблокирована («Сохраняем…»).
6. `npm run build` и `npm run preview` проходят.

### Коммит ЛР 6
`Lab 6: add auth and persistent personal records`


## ЛР 7 — Полный CRUD, связи и поиск

### Сценарий темы
- Основная таблица: `assignments`; связанная: `courses` (публичный справочник).
- Параметры отбора: **курс** и **срок до** (плюс статус из ЛР 3).
- Удаление родителя: курс, на который ссылаются задания, удалить нельзя — `ON DELETE RESTRICT`.
  Справочник не удаляется через интерфейс. Личной дочерней таблицы в теме нет, поэтому
  шаг 3 (политики дочерней таблицы) не требуется.

### Миграция
`supabase/migrations/202612120001_assignments_course_link.sql` (миграции ЛР 5–6 не изменялись):
- FK `assignments.course_id → courses.id` пересоздан явно: `on update cascade on delete restrict`;
- индексы: `(owner_id, status)` — список с фильтром статуса; `(course_id)` — фильтр по курсу и проверка FK;
  `(owner_id, due_date)` — фильтр «срок до».

Порядок применения в SQL Editor: миграция ЛР 5 → seed.sql → миграция ЛР 6 → миграция ЛР 7.

### Результат
- `services/assignments.ts`: тип `AssignmentFilters` и `emptyAssignmentFilters`; связанный select
  `courses(id, name)`; `getAssignments(filters)` добавляет условия только для активных фильтров;
  `getAssignment(id)`; create/update возвращают сохранённую строку тем же select;
  понятные сообщения для ошибки внешнего ключа (23503).
- `components/AssignmentFiltersForm.tsx`: черновик фильтров, «Применить», «Сбросить», «Выполняем запрос…».
- `hooks/useAssignments.ts`: загрузка списка с фильтрами и одной записи; очистка при смене аккаунта.
- Список различает загрузку, ошибку с повтором, «Заданий пока нет» и «Совпадений нет».
- Карточка и редактирование сами загружают запись по id (работают при прямом открытии URL).
- После создания и изменения переход на карточку выполняется только после ответа базы;
  карточка показывает сохранённые значения и название курса.

### Проверки
1. Созданы задания с разными курсами, статусами и сроками; в списке и карточке — название курса.
2. Фильтр «Курс», затем «Срок до», затем их сочетание; изменение поля без «Применить» не меняет список.
3. Сочетание без совпадений → «Совпадений нет» → «Сбросить фильтры» → весь список, поля фильтра сброшены.
4. Изменение задания (в т.ч. курса) → карточка показывает новое значение, сохраняется после F5.
5. Offline во время сохранения → ошибка, текст формы остаётся, «Сохранить» снова доступна.
6. Двойной клик по «Сохранить» → создаётся одна строка.
7. SQL Editor: `delete from public.courses where id = 'math';` при наличии заданий по математике →
   ошибка `violates foreign key constraint "assignments_course_id_fkey"`; вставка задания с несуществующим
   `course_id` → ошибка внешнего ключа.
8. Аккаунт B: карточка и редактирование задания A по прямому URL → «Задание не найдено»;
   фильтр по курсу не показывает записи A.
9. Вход, выход, справочник, маршруты ЛР 5–6 работают; `npm run build` проходит.

### Коммит ЛР 7
`Lab 7: complete database workflow and filters`


## ЛР 8 — Node API и экран сводки

### Результат
- Отдельный пакет `backend/` (Express + TypeScript, ESM, сборка в `dist`), свой `package.json` и `package-lock.json`.
  Версии согласованы с frontend: TypeScript ~6.0, типы Node 22.
- `GET /api/health` → `{ "status": "ok" }`.
- `POST /api/summary/assignments` — сводка по присланному набору: active, completed, overdue.
  Расчёт в чистой функции `calculateAssignmentSummary(items, today)` (`backend/src/summary.ts`).
- Проверка JSON во время выполнения (`parseSummaryBody`): объект, `items` — массив до 500 элементов,
  допустимые `status` и `dueDate` (`YYYY-MM-DD` или `null`); иначе 400.
- CORS только для `FRONTEND_ORIGIN`, `express.json` с лимитом 100 КБ.
- Неверный JSON → 400 `INVALID_JSON`; неизвестный kind/маршрут → 404; прочие ошибки → 500 без stack trace.
- Frontend: `VITE_API_BASE_URL`, сервис `services/summary.ts`, панель `components/SummaryPanel.tsx`
  на странице списка: «ещё не рассчитывали» / «считаем…» / результат или ошибка; устаревший результат помечается.
- Контракт API — `docs/api.md`. API не читает Supabase и ничего не сохраняет (путь через БД — ЛР 9).

### Порты и переменные
| Процесс | Команда | Порт | Переменные |
|---|---|---|---|
| backend | `cd backend && npm run dev` | 3000 | `PORT`, `FRONTEND_ORIGIN` (`backend/.env`, необязательно) |
| frontend | `cd frontend && npm run dev` | 5173 | `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_API_BASE_URL` (`frontend/.env.local`) |

### Автоматические проверки (`cd backend && npm test`)
- пустой набор → `{ active: 0, completed: 0, overdue: 0 }`;
- срок «сегодня» не просрочен, выполненное не считается просроченным;
- задание без срока не просрочено;
- неверные тела (не объект, нет items, неверный status/дата, 501 элемент) → HttpError 400;
- HTTP: health 200, сводка 200 + CORS-заголовок, неверные поля 400, сломанный JSON 400, неизвестный kind и маршрут 404.

### Сценарий проверки вручную
1. Запустить backend и frontend в разных терминалах.
2. Открыть http://localhost:3000/api/health → `{"status":"ok"}`.
3. «Мои задания» → «Рассчитать»; в Network — `POST http://localhost:3000/api/summary/assignments`, ответ `{ data: ... }`.
4. Изменить задание (статус или срок) → вернуться к списку → «Рассчитать» → числа изменились.
   Применить фильтр → старый результат помечен «устарел».
5. Пустой список → все нули; задание со сроком на сегодня не считается просроченным.
6. curl с неверным JSON и неверными полями → 400 (команды — в `docs/api.md`).
7. http://localhost:3000/api/unknown → 404.
8. Остановить backend (Ctrl+C) → «API сводки недоступен…»; создание и редактирование заданий работают.
9. `backend`: `npm run typecheck`, `npm test`, `npm run build`; `frontend`: `npm run build`.

### Коммит ЛР 8
`Lab 8: add summary API`


## ЛР 9 — React, Node и Supabase в одном сценарии

### Результат
- Backend: `@supabase/supabase-js` (той же версии, что во frontend), `backend/.env.example` с именами переменных;
  проверка `SUPABASE_URL` и `SUPABASE_PUBLISHABLE_KEY` при старте (`src/config.ts`).
- `src/auth.ts` — middleware `requireUser`: форма заголовка `Bearer`, `getUser(token)`, `{ token, userId }` в `res.locals`;
  клиенту всегда безопасный 401.
- `src/supabase.ts` — клиент проверки токенов и фабрика `createUserClient(token)`: новый клиент на каждый
  запрос с опцией `accessToken`, без хранения сессии. Только publishable key.
- `src/assignments.ts` — runtime-схема `parseCreateAssignment` (обрезка строк, длины, enum, дата, «Готово» требует
  описание; `owner_id` → 400) и вставка с `owner_id` из проверенного `user.id`.
- `POST /api/assignments` → 201 со строкой и курсом; `GET /api/summary?from&to` → сводка по БД
  (постранично по 500, та же чистая функция ЛР 8, «сегодня» в `APP_TIME_ZONE`).
- `mapSupabaseError`: FK/CHECK → 400, UNIQUE → 409, RLS → 403, отклонённый JWT → 401, прочее → 500 без SQL.
- `POST /api/summary/:kind` ЛР 8 удалён (теперь 404).
- Frontend: `services/api.ts` (`apiFetch` с Bearer token, `ApiError`), создание — `createAssignmentViaApi`,
  сводка — `GET /api/summary` с периодом «С — По»; ошибки полей от API и сообщение «Сессия истекла» с
  предложением войти снова; черновик сохраняется. Чтение, изменение и удаление — напрямую в Supabase под RLS.
- Новых миграций нет: доступ обеспечивают политики ЛР 6 и связь ЛР 7.

### Запуск
1. `backend/.env` по образцу `backend/.env.example`: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` —
   те же значения, что `VITE_SUPABASE_URL` и `VITE_SUPABASE_PUBLISHABLE_KEY` во `frontend/.env.local`.
2. Терминал 1: `cd backend && npm run dev` (порт 3000). Терминал 2: `cd frontend && npm run dev` (порт 5173).

### Автоматические проверки (`cd backend && npm test`, 22 проверки)
- сводка: пустой набор, граница срока, задание без срока; «сегодня» по часовому поясу; корректный и неверные периоды;
- создание: нормализация, `owner_id` → 400, ошибки полей, «Готово» без описания, не объект;
- перевод ошибок Supabase в 400/401/403/409/500 без SQL в сообщении;
- HTTP с поддельным Supabase: health 200; без токена POST и GET → 401; случайный токен → 401 без stack trace;
  CORS разрешает Authorization; создание A → 201 с `owner_id` A; неверные поля / `owner_id` / нет курса → 400;
  неверный период → 400; 20 параллельных запросов A и B — владельцы не перепутаны, сводки разные;
  1203 строки → сводка учитывает все страницы; удалённый маршрут ЛР 8 и неизвестный путь → 404.

### Сценарий двух аккаунтов (вручную)
1. Без Authorization: `curl -i "http://localhost:3000/api/summary?from=2026-12-01&to=2026-12-31"` → 401;
   то же с `-H "Authorization: Bearer random-string"` → 401 без stack trace.
2. Войти как A, создать задание → в Network `POST http://localhost:3000/api/assignments`, ответ 201.
3. Обновить страницу — задание на месте; в Supabase → Table Editor → `assignments` строка с `owner_id` A.
4. «Рассчитать» сводку A за период → числа совпадают со списком; изменить срок/статус → «устарел» → пересчёт.
5. Выйти, войти как B: список A не виден; создать задание B; сводка B отдельная.
6. Подмена владельца: тело с `owner_id` A от имени B → 400 (проверено автоматическим тестом;
   вручную — DevTools → Network → «Copy as fetch» запроса создания, добавить `"owner_id"` в body).
7. Параллельные контексты: проверено тестом (20 одновременных запросов A и B).
8. Остановить backend → создание и сводка сообщают «API недоступен»; просмотр, изменение и удаление работают.
9. `backend`: `npm run typecheck`, `npm test`, `npm run build`, `npm start` + health;
   `frontend`: `npm run build`.

### Коммит ЛР 9
`Lab 9: connect Node API to Supabase`
