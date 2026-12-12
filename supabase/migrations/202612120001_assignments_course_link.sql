-- ЛР 7: связь задания с курсом и индексы для фильтров
-- Применённые миграции ЛР 5 и ЛР 6 не изменяются.

-- Задание может ссылаться только на существующий курс.
-- Курс, который используется заданиями, удалить нельзя (RESTRICT):
-- справочник общий и не удаляется через интерфейс.
alter table public.assignments
  drop constraint if exists assignments_course_id_fkey;

alter table public.assignments
  add constraint assignments_course_id_fkey
  foreign key (course_id) references public.courses(id)
  on update cascade on delete restrict;

-- Список владельца с фильтром по статусу
create index if not exists assignments_owner_status_idx
  on public.assignments(owner_id, status);

-- Фильтр по курсу и проверка внешнего ключа при удалении курса
create index if not exists assignments_course_id_idx
  on public.assignments(course_id);

-- Фильтр «срок до» внутри записей владельца
create index if not exists assignments_owner_due_date_idx
  on public.assignments(owner_id, due_date);

-- Дочерней личной таблицы в теме нет: courses — публичный справочник,
-- поэтому шаг 3 методички (политики дочерней таблицы) не требуется.
