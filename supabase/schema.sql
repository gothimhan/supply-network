-- Supply Network · esquema de base de datos (Supabase / Postgres)
-- Se ejecuta una sola vez en: Supabase > SQL Editor > New query > pegar > Run.
-- Todas las tablas tienen RLS activado y SIN políticas públicas:
-- solo el servidor de la app (con la service_role key) puede leer/escribir.

create extension if not exists pgcrypto;

create table if not exists companies (
  wallet      text primary key,
  name        text not null,
  role        text not null check (role in ('buyer','supplier','arbiter')),
  created_at  timestamptz not null default now()
);

create table if not exists requests (
  id                 uuid primary key default gen_random_uuid(),
  buyer_wallet       text not null references companies(wallet),
  product            text not null,
  quantity           numeric not null check (quantity > 0),
  unit               text not null default 'unidades',
  quality_spec       text not null default '',
  pnct_max_pct       numeric not null check (pnct_max_pct >= 0 and pnct_max_pct <= 100),
  delivery_terms     text not null default '',
  delivery_deadline  date,
  max_unit_price     numeric,
  status             text not null default 'open' check (status in ('open','awarded','closed')),
  created_at         timestamptz not null default now()
);

create table if not exists offers (
  id               uuid primary key default gen_random_uuid(),
  request_id       uuid not null references requests(id) on delete cascade,
  supplier_wallet  text not null references companies(wallet),
  unit_price       numeric not null check (unit_price > 0),
  total_price      numeric not null check (total_price > 0),
  lead_time_days   integer not null check (lead_time_days >= 0),
  terms            text not null default '',
  status           text not null default 'submitted' check (status in ('submitted','accepted','rejected')),
  created_at       timestamptz not null default now(),
  unique (request_id, supplier_wallet)
);

create table if not exists agreements (
  id                    uuid primary key default gen_random_uuid(),
  request_id            uuid not null references requests(id),
  offer_id              uuid not null unique references offers(id),
  buyer_wallet          text not null references companies(wallet),
  supplier_wallet       text not null references companies(wallet),
  arbiter_wallet        text references companies(wallet),
  product               text not null,
  quantity              numeric not null,
  unit                  text not null,
  unit_price            numeric not null,
  total_amount          numeric not null,
  pnct_max_pct          numeric not null,
  quality_spec          text not null default '',
  delivery_terms        text not null default '',
  delivery_deadline     date,
  terms_json            jsonb not null,
  terms_hash            text not null,
  supplier_accepted_at  timestamptz not null,
  buyer_accepted_at     timestamptz not null default now(),
  escrow_contract_id    text,
  status                text not null default 'accepted' check (status in
                         ('accepted','escrow_created','funded','delivered','approved','released','disputed','resolved')),
  created_at            timestamptz not null default now()
);

create table if not exists inspections (
  id                 uuid primary key default gen_random_uuid(),
  agreement_id       uuid not null references agreements(id) on delete cascade,
  received_qty       numeric not null check (received_qty >= 0),
  nonconforming_qty  numeric not null check (nonconforming_qty >= 0),
  nonconforming_pct  numeric not null,
  within_pnct        boolean not null,
  notes              text not null default '',
  created_at         timestamptz not null default now()
);

create table if not exists lots (
  id               uuid primary key default gen_random_uuid(),
  public_code      text not null unique,
  agreement_id     uuid not null unique references agreements(id),
  buyer_wallet     text not null references companies(wallet),
  supplier_wallet  text not null references companies(wallet),
  product          text not null,
  unit             text not null,
  accepted_qty     numeric not null,
  current_qty      numeric not null,
  status           text not null default 'active' check (status in ('active','closed')),
  seal_hash        text,
  seal_tx          text,
  created_at       timestamptz not null default now()
);

create table if not exists lot_movements (
  id          uuid primary key default gen_random_uuid(),
  lot_id      uuid not null references lots(id) on delete cascade,
  type        text not null check (type in ('in','out','shrinkage','loss','close')),
  qty         numeric not null check (qty >= 0),
  reason      text not null default '',
  created_at  timestamptz not null default now()
);

create table if not exists onchain_txs (
  id            uuid primary key default gen_random_uuid(),
  agreement_id  uuid references agreements(id) on delete cascade,
  lot_id        uuid references lots(id) on delete cascade,
  kind          text not null,
  tx_hash       text not null,
  signer        text,
  created_at    timestamptz not null default now()
);

alter table companies     enable row level security;
alter table requests      enable row level security;
alter table offers        enable row level security;
alter table agreements    enable row level security;
alter table inspections   enable row level security;
alter table lots          enable row level security;
alter table lot_movements enable row level security;
alter table onchain_txs   enable row level security;

-- Permisos para el servidor de la app y recarga del catálogo de la API de Supabase.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
notify pgrst, 'reload schema';
