-- Working tables for the scheduled agent team (lead hunting, outreach, reports).
-- Private schema: never exposed through the Data API; only the service role and
-- the database owner (used by the agents through the Supabase connector) can read it.
create schema if not exists ops;
revoke all on schema ops from public, anon, authenticated;

create table ops.leads (
  id bigint generated always as identity primary key,
  business_name text not null check (length(business_name) between 2 and 200),
  segment text not null check (segment in (
    'bakery_sweets','restaurant_food','online_brand','garment_exporter','pharma_cosmetics',
    'car_showroom','corporate_office','school','clinic_lab','design_agency','printer_trade','retail_shop','other')),
  area text,
  website text,
  email text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text,
  source_url text,
  fit_score smallint not null default 5 check (fit_score between 1 and 10),
  reason text,
  status text not null default 'new' check (status in (
    'new','contacted','followed_up','replied','interested','won','lost','do_not_contact')),
  first_contacted_at timestamptz,
  followed_up_at timestamptz,
  last_reply_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index leads_email_key on ops.leads (lower(email)) where email is not null;
create unique index leads_name_area_key on ops.leads (lower(business_name), lower(coalesce(area, '')));
create index leads_status_idx on ops.leads (status, fit_score desc);

create table ops.outreach (
  id bigint generated always as identity primary key,
  lead_id bigint not null references ops.leads (id) on delete cascade,
  channel text not null check (channel in ('email','whatsapp_draft')),
  kind text not null check (kind in ('first','followup')),
  subject text,
  body text not null check (length(body) <= 5000),
  gmail_message_id text,
  sent_at timestamptz not null default now()
);
create index outreach_lead_idx on ops.outreach (lead_id, sent_at desc);

-- Addresses that must never be emailed again (asked to stop, bounced, or personal).
create table ops.suppression (
  email text primary key check (email = lower(email)),
  reason text not null,
  created_at timestamptz not null default now()
);

create table ops.agent_runs (
  id bigint generated always as identity primary key,
  agent text not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  status text not null default 'running' check (status in ('running','ok','partial','failed')),
  summary text,
  details jsonb not null default '{}'::jsonb
);
create index agent_runs_agent_idx on ops.agent_runs (agent, started_at desc);

-- Research findings and ideas the agents share with each other and with the owner.
create table ops.insights (
  id bigint generated always as identity primary key,
  agent text not null,
  kind text not null check (kind in ('market','competitor','content_idea','growth_idea','seo','ads')),
  title text not null,
  body text not null,
  used boolean not null default false,
  created_at timestamptz not null default now()
);
create index insights_kind_idx on ops.insights (kind, created_at desc);

create trigger leads_set_updated_at before update on ops.leads
  for each row execute function public._set_updated_at();

alter table ops.leads enable row level security;
alter table ops.outreach enable row level security;
alter table ops.suppression enable row level security;
alter table ops.agent_runs enable row level security;
alter table ops.insights enable row level security;

revoke all on all tables in schema ops from public, anon, authenticated;
revoke all on all sequences in schema ops from public, anon, authenticated;
