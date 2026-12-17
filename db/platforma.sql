-- Studiya OS: yangi jadvallar. Mavjud jadvallarga (elementlar, sohalar, studio_*, agent_*) tegmaydi.

create table if not exists sahifalar (
  id uuid primary key default gen_random_uuid(),
  ota_id uuid references sahifalar(id) on delete cascade,
  nom text not null default 'Nomsiz',
  ikon text,
  muqova text,
  kontent jsonb not null default '{"type":"doc","content":[]}'::jsonb,
  matn text not null default '',
  soha_id text references sohalar(id) on delete set null,
  tartib double precision not null default 0,
  sevimli boolean not null default false,
  arxiv boolean not null default false,
  manba text,
  notion_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists sahifalar_ota on sahifalar(ota_id, tartib);
create index if not exists sahifalar_nom on sahifalar using gin (nom gin_trgm_ops);
create index if not exists sahifalar_matn on sahifalar using gin (matn gin_trgm_ops);

create table if not exists chat_suhbat (
  id uuid primary key default gen_random_uuid(),
  nom text not null default 'Yangi suhbat',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists chat_xabar (
  id bigserial primary key,
  suhbat_id uuid not null references chat_suhbat(id) on delete cascade,
  rol text not null check (rol in ('user','model','asbob')),
  matn text not null default '',
  amallar jsonb,
  created_at timestamptz not null default now()
);
create index if not exists chat_xabar_s on chat_xabar(suhbat_id, id);

-- Kontent rejasi: kalendardagi har bir chiqish (post, video, karusel)
create table if not exists kontent_reja (
  id uuid primary key default gen_random_uuid(),
  nom text not null,
  turi text not null default 'video',              -- video | karusel | rasm | matn | story
  holat text not null default 'goya'
    check (holat in ('goya','ssenariy','ishlab_chiqarish','tayyor','rejalashtirildi','chiqdi','bekor')),
  sana date,
  vaqt time,
  platformalar text[] not null default '{instagram}',
  studio_loyiha_id integer references studio_loyiha(id) on delete set null,
  sahifa_id uuid references sahifalar(id) on delete set null,
  zernio_post_id text,
  caption text,
  havola text,
  media_url text,
  izoh text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists kontent_reja_sana on kontent_reja(sana);

-- Montaj loyihalari (brauzer video muharriri)
create table if not exists montaj_loyiha (
  id uuid primary key default gen_random_uuid(),
  nom text not null default 'Yangi montaj',
  olcham text not null default '1080x1920',
  timeline jsonb not null default '{"klipler":[],"matnlar":[]}'::jsonb,
  natija_url text,
  kontent_id uuid references kontent_reja(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Brauzerda kirish uchun bir martalik kodlar
create table if not exists kirish_kod (
  id bigserial primary key,
  kod_hash text not null,
  muddat timestamptz not null,
  urinish integer not null default 0,
  ishlatildi boolean not null default false,
  created_at timestamptz not null default now()
);
alter table chat_xabar add column if not exists meta jsonb;
alter table sahifalar add column if not exists baza jsonb;
