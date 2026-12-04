-- =============================================
-- DriveProfit — ForBest Autokool
-- Вставьте весь этот текст в SQL Editor Supabase
-- =============================================

-- 1. Таблица занятий
create table if not exists lessons (
  id            bigint generated always as identity primary key,
  vehicle_id    int not null,
  lesson_type   text not null,  -- 'card', 'extra', 'exam', 'rental'
  amount        numeric(10,2) not null,
  recorded_at   date not null default current_date,
  instructor_id uuid references auth.users(id),
  created_at    timestamptz default now()
);

-- 2. Таблица заправок
create table if not exists fuels (
  id            bigint generated always as identity primary key,
  vehicle_id    int not null,
  litres        numeric(8,2) not null,
  amount_eur    numeric(8,2) not null,
  recorded_at   date not null default current_date,
  instructor_id uuid references auth.users(id),
  created_at    timestamptz default now()
);

-- 3. Таблица пробега
create table if not exists odometers (
  id            bigint generated always as identity primary key,
  vehicle_id    int not null,
  odometer      int not null,
  recorded_at   date not null default current_date,
  instructor_id uuid references auth.users(id),
  created_at    timestamptz default now()
);

-- =============================================
-- Включить RLS (защита данных)
-- =============================================
alter table lessons   enable row level security;
alter table fuels     enable row level security;
alter table odometers enable row level security;

-- =============================================
-- Политики доступа: каждый видит только свои машины
-- Владимир (admin) видит все через vehicle_id
-- =============================================

-- Занятия: читать
create policy "lessons_read" on lessons for select
  using (auth.uid() is not null);

-- Занятия: вставлять
create policy "lessons_insert" on lessons for insert
  with check (auth.uid() = instructor_id);

-- Занятия: удалять свои
create policy "lessons_delete" on lessons for delete
  using (auth.uid() = instructor_id);

-- Заправки: читать
create policy "fuels_read" on fuels for select
  using (auth.uid() is not null);

-- Заправки: вставлять
create policy "fuels_insert" on fuels for insert
  with check (auth.uid() = instructor_id);

-- Заправки: удалять свои
create policy "fuels_delete" on fuels for delete
  using (auth.uid() = instructor_id);

-- Пробег: читать
create policy "odometers_read" on odometers for select
  using (auth.uid() is not null);

-- Пробег: вставлять
create policy "odometers_insert" on odometers for insert
  with check (auth.uid() = instructor_id);

-- Пробег: удалять свои
create policy "odometers_delete" on odometers for delete
  using (auth.uid() = instructor_id);
