-- Seattle Through Time: requests pinned to the map by visitors (a new animation, a correction, ...).
-- Lives in the the-blacks-ai Supabase project. The public site may INSERT and nothing else;
-- reading is for the service role and the dashboard (Table editor > seattle_requests).
create table if not exists public.seattle_requests (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  lon double precision not null check (lon between -125 and -119),
  lat double precision not null check (lat between 45.5 and 49.5),
  year double precision check (year between 1700 and 2100),           -- the year the request is about
  view_year double precision check (view_year between 1700 and 2100), -- where the timeline stood
  zoom real check (zoom between 0 and 24),
  kind text not null check (kind in ('building','land','event','transport','correction','other')),
  body text not null check (char_length(body) between 8 and 2000),
  source text check (char_length(source) <= 500),
  name text check (char_length(name) <= 80),
  contact text check (char_length(contact) <= 160),
  status text not null default 'new' check (status in ('new','planned','done','declined','spam')),
  note text
);
create index if not exists idx_seattle_requests_created on public.seattle_requests (created_at desc);

alter table public.seattle_requests enable row level security;
revoke all on public.seattle_requests from anon, authenticated;
grant insert (lon, lat, year, view_year, zoom, kind, body, source, name, contact) on public.seattle_requests to anon, authenticated;
drop policy if exists seattle_requests_insert on public.seattle_requests;
create policy seattle_requests_insert on public.seattle_requests for insert to anon, authenticated with check (status = 'new' and note is null);

-- a ceiling on abuse: no more than 150 requests in any 24 hours, whoever sends them
create or replace function public.seattle_requests_cap() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.seattle_requests where created_at > now() - interval '24 hours') >= 150 then
    raise exception 'too many requests today' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke all on function public.seattle_requests_cap() from public, anon, authenticated;
drop trigger if exists seattle_requests_cap on public.seattle_requests;
create trigger seattle_requests_cap before insert on public.seattle_requests for each row execute function public.seattle_requests_cap();
