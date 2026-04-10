alter table services add column if not exists master_id bigint;
alter table bookings add column if not exists master_id bigint;
alter table clients add column if not exists master_id bigint;
alter table working_hours add column if not exists master_id bigint;
alter table bookings add column if not exists capacity_group text default 'default';
alter table bookings add column if not exists capacity integer default 1;

create table if not exists masters (
  id bigserial primary key,
  tg_id bigint unique not null,
  name text,
  studio text,
  city text,
  currency text default 'сум',
  accent text default '#D4537E',
  created_at timestamptz default now()
);
alter table masters disable row level security;

create table if not exists service_options (
  id bigserial primary key,
  service_id bigint references services(id) on delete cascade,
  master_id bigint,
  label text not null,
  price integer not null,
  duration_min integer not null,
  capacity_group text not null,
  capacity integer not null default 1,
  is_active boolean default true
);
alter table service_options disable row level security;

insert into masters (tg_id, name, studio, city, currency, accent)
values (5014248109, 'Shine Beauty', 'Shine Beauty', 'Ташкент', 'сум', '#D4537E')
on conflict (tg_id) do nothing;

insert into services
  (name, category, price, duration, image_url, master_id, is_active)
values
  ('Маникюр с покрытием', 'Маникюр', 180000, 150, '/images/manicure.jpg', 5014248109, true),
  ('Маникюр', 'Маникюр', 100000, 60, '/images/manicure.jpg', 5014248109, true),
  ('Педикюр с покрытием', 'Педикюр', 280000, 120, '/images/pedicure.jpg', 5014248109, true),
  ('Классика', 'Ресницы', 250000, 120, '/images/lashes.jpg', 5014248109, true),
  ('1.5D', 'Ресницы', 250000, 120, '/images/lashes.jpg', 5014248109, true),
  ('3D–4D', 'Ресницы', 250000, 150, '/images/lashes.jpg', 5014248109, true),
  ('Мега объём', 'Ресницы', 300000, 180, '/images/lashes.jpg', 5014248109, true),
  ('Коррекция ресниц', 'Ресницы', 200000, 90, '/images/lashes.jpg', 5014248109, true),
  ('Ламинирование ресниц', 'Ресницы', 200000, 60, '/images/lashes.jpg', 5014248109, true),
  ('Архитектура бровей', 'Брови', 100000, 40, '/images/brows.jpg', 5014248109, true),
  ('Ламинирование бровей', 'Брови', 200000, 60, '/images/brows.jpg', 5014248109, true),
  ('Подмышки', 'Депиляция', 50000, 30, '/images/manicure.jpg', 5014248109, true),
  ('Усики', 'Депиляция', 50000, 30, '/images/manicure.jpg', 5014248109, true),
  ('Руки до локтей', 'Депиляция', 70000, 30, '/images/manicure.jpg', 5014248109, true),
  ('Руки полностью', 'Депиляция', 100000, 30, '/images/manicure.jpg', 5014248109, true),
  ('Ноги до колен', 'Депиляция', 100000, 30, '/images/manicure.jpg', 5014248109, true),
  ('Ноги полностью', 'Депиляция', 150000, 30, '/images/manicure.jpg', 5014248109, true),
  ('Бикини классика', 'Депиляция', 100000, 30, '/images/manicure.jpg', 5014248109, true),
  ('Бикини глубокое', 'Депиляция', 150000, 30, '/images/manicure.jpg', 5014248109, true),
  ('Перманент бровей', 'Перманент', 1000000, 60, '/images/brows.jpg', 5014248109, true),
  ('Перманент глаз', 'Перманент', 800000, 60, '/images/lashes.jpg', 5014248109, true),
  ('Перманент губ', 'Перманент', 1000000, 60, '/images/manicure.jpg', 5014248109, true),
  ('Удаление ремувером', 'Перманент', 400000, 60, '/images/manicure.jpg', 5014248109, true),
  ('Медицинский педикюр', 'Подология', 350000, 60, '/images/pedicure.jpg', 5014248109, true),
  ('Установка нити', 'Подология', 200000, 20, '/images/pedicure.jpg', 5014248109, true),
  ('Вросший ноготь', 'Подология', 100000, 15, '/images/pedicure.jpg', 5014248109, true),
  ('Удаление мозолей', 'Подология', 50000, 30, '/images/pedicure.jpg', 5014248109, true),
  ('Протезирование ногтей', 'Подология', 100000, 30, '/images/pedicure.jpg', 5014248109, true),
  ('Прижигание бородавки', 'Подология', 100000, 10, '/images/pedicure.jpg', 5014248109, true),
  ('Силиконовые ортезы', 'Подология', 200000, 30, '/images/pedicure.jpg', 5014248109, true)
on conflict do nothing;

insert into service_options
  (service_id, master_id, label, price, duration_min, capacity_group, capacity)
select s.id, 5014248109, 'Мастер', 180000, 150, 'master', 1 from services s where s.name = 'Маникюр с покрытием' and s.master_id = 5014248109
union all
select s.id, 5014248109, 'Топ мастер', 230000, 120, 'top_master', 2 from services s where s.name = 'Маникюр с покрытием' and s.master_id = 5014248109
union all
select s.id, 5014248109, 'Экспресс мастер', 280000, 90, 'express', 1 from services s where s.name = 'Маникюр с покрытием' and s.master_id = 5014248109
union all
select s.id, 5014248109, 'Мастер', 100000, 60, 'master', 1 from services s where s.name = 'Маникюр' and s.master_id = 5014248109
union all
select s.id, 5014248109, 'Топ мастер', 130000, 60, 'top_master', 2 from services s where s.name = 'Маникюр' and s.master_id = 5014248109
union all
select s.id, 5014248109, 'Экспресс мастер', 150000, 30, 'express', 1 from services s where s.name = 'Маникюр' and s.master_id = 5014248109
union all
select s.id, 5014248109, 'Топ мастер', 280000, 120, 'top_master', 2 from services s where s.name = 'Педикюр с покрытием' and s.master_id = 5014248109
union all
select s.id, 5014248109, 'Экспресс мастер', 300000, 90, 'express', 1 from services s where s.name = 'Педикюр с покрытием' and s.master_id = 5014248109
union all
select s.id, 5014248109, 'Старший подолог', 350000, 60, 'master', 1 from services s where s.name = 'Медицинский педикюр' and s.master_id = 5014248109
union all
select s.id, 5014248109, 'Подолог', 280000, 90, 'top_master', 2 from services s where s.name = 'Медицинский педикюр' and s.master_id = 5014248109;

insert into working_hours (day_of_week, start_time, end_time, master_id)
values
  (0, '09:00', '20:00', 5014248109),
  (1, '09:00', '20:00', 5014248109),
  (2, '09:00', '20:00', 5014248109),
  (3, '09:00', '20:00', 5014248109),
  (4, '09:00', '20:00', 5014248109),
  (5, '09:00', '20:00', 5014248109),
  (6, '09:00', '20:00', 5014248109)
on conflict do nothing;

insert into services
  (name, category, price, duration, image_url, master_id, is_active)
values
  ('Укладка бровей', 'Брови', 250000, 40, '/images/brows.jpg', 5014248109, true),
  ('Стрижка', 'Волосы', 150000, 60, '/images/manicure.jpg', 5014248109, true),
  ('Покраска в один тон', 'Волосы', 400000, 120, '/images/manicure.jpg', 5014248109, true),
  ('Окрашивание корней', 'Волосы', 250000, 90, '/images/manicure.jpg', 5014248109, true),
  ('Биозавивка', 'Волосы', 500000, 120, '/images/manicure.jpg', 5014248109, true),
  ('Вечерний макияж', 'Волосы', 400000, 60, '/images/manicure.jpg', 5014248109, true)
on conflict do nothing;

insert into services
  (name, category, price, duration, image_url, master_id, is_active)
values
  ('Мужской маникюр', 'Маникюр', 150000, 60, '/images/manicure.jpg', 5014248109, true),
  ('Мужской педикюр', 'Педикюр', 250000, 60, '/images/pedicure.jpg', 5014248109, true),
  ('Педикюр Смарт / с замачиванием', 'Педикюр', 200000, 75, '/images/pedicure.jpg', 5014248109, true),
  ('Вечерний макияж', 'Макияж', 400000, 60, '/images/manicure.jpg', 5014248109, true)
on conflict do nothing;

update services
set category = 'Макияж'
where name = 'Вечерний макияж'
and master_id = 5014248109;
