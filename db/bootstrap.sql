-- Personal 02 — Yangi Neon PostgreSQL bazasi uchun TO'LIQ boshlang'ich sxema
-- 1-marta Neon SQL Editor'da ishga tushiring (idempotent: qayta ishlatish xavfsiz).

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

-- 1. Asosiy hayot/shaxsiy OS jadvallari (oldingi personal-os-bot'dan mustaqil)
create table if not exists sohalar (
  id text primary key,
  nom text not null,
  rang text default '#6366f1',
  ikon text default '📌',
  izoh text default '',
  tartib integer not null default 0,
  arxiv boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists sozlamalar (
  kalit text primary key,
  qiymat jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists brendlar (
  id serial primary key,
  nom text not null,
  tavsif text default '',
  zernio_profile_id text,
  sozlama jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists elementlar (
  id bigserial primary key,
  tur text not null default 'vazifa',
  nom text not null default '',
  matn text not null default '',
  holat text not null default 'ochiq',
  soha_id text references sohalar(id) on delete set null,
  ota_id bigint references elementlar(id) on delete set null,
  brend_id integer references brendlar(id) on delete set null,
  sana date,
  vaqt time,
  summa numeric(14,2),
  valyuta text default 'UZS',
  muhim boolean not null default false,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists elementlar_sana_idx on elementlar(sana);
create index if not exists elementlar_tur_idx on elementlar(tur, holat);

create table if not exists odat_belgi (
  odat_id bigint not null references elementlar(id) on delete cascade,
  sana date not null,
  primary key (odat_id, sana)
);

create table if not exists kundalik (
  sana date primary key,
  kayfiyat integer,
  matn text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists fayllar (
  id bigserial primary key,
  element_id bigint references elementlar(id) on delete cascade,
  tur text not null default 'hujjat',
  nom text not null default '',
  tg_file_id text,
  url text,
  hajm bigint,
  mime text,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 2. Studiya va Agent navbati jadvallari
create table if not exists studio_loyiha (
  id serial primary key,
  nom text not null,
  mavzu text default '',
  holat text not null default 'faol',
  reklama text default '',
  format text default 'shorts',
  brend_id integer references brendlar(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists studio_tugun (
  id serial primary key,
  loyiha_id integer not null references studio_loyiha(id) on delete cascade,
  kalit text not null,
  nom text not null default '',
  holat text not null default 'kutmoqda',
  foiz integer not null default 0,
  bosqich text default '',
  tartib integer not null default 0,
  mazmun jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists studio_kutubxona (
  id serial primary key,
  tur text not null default 'asset',
  nom text not null default '',
  url text,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists agent_vazifalar (
  id bigserial primary key,
  loyiha text not null default 'personal-02',
  tur text not null default 'tahlil',
  bosqich text,
  holat text not null default 'navbatda',
  buyruq text not null default '',
  brend_id integer references brendlar(id) on delete set null,
  kontent_id text,
  rejim text default 'nazorat',
  taxmin_daq integer default 15,
  suhbat_id uuid,
  ota_id bigint,
  joriy text,
  reja jsonb,
  zanjir jsonb,
  natija jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists agent_vazifalar_holat_idx on agent_vazifalar(holat, id);

create table if not exists agent_sozlama (
  kalit text primary key,
  qiymat jsonb not null default '{}'::jsonb
);

-- 3. Platforma jadvallari (db/platforma.sql)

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
