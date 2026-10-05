create type public.verification_status as enum ('unverified','user_reported','graded','authenticated');

create table public.cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  player text not null default '',
  team text,
  year int,
  manufacturer text,
  set_name text,
  card_number text,
  condition text,
  grading_company text,
  grade text,
  category text,
  purchase_price numeric(12,2),
  estimated_value numeric(12,2),
  value_note text,
  verification public.verification_status not null default 'unverified',
  cert_number text,
  notes text,
  front_path text,
  back_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.cards to authenticated;
grant all on public.cards to service_role;
alter table public.cards enable row level security;
create policy "own cards select" on public.cards for select to authenticated using (auth.uid() = user_id);
create policy "own cards insert" on public.cards for insert to authenticated with check (auth.uid() = user_id);
create policy "own cards update" on public.cards for update to authenticated using (auth.uid() = user_id);
create policy "own cards delete" on public.cards for delete to authenticated using (auth.uid() = user_id);

create table public.valuations (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.cards(id) on delete cascade,
  user_id uuid not null default auth.uid(),
  value numeric(12,2) not null,
  source text not null default 'ai_estimate',
  recorded_at timestamptz not null default now()
);
grant select, insert, delete on public.valuations to authenticated;
grant all on public.valuations to service_role;
alter table public.valuations enable row level security;
create policy "own vals select" on public.valuations for select to authenticated using (auth.uid() = user_id);
create policy "own vals insert" on public.valuations for insert to authenticated with check (auth.uid() = user_id);
create policy "own vals delete" on public.valuations for delete to authenticated using (auth.uid() = user_id);

create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;
create trigger cards_touch before update on public.cards for each row execute function public.touch_updated_at();

create policy "own photos read" on storage.objects for select to authenticated using (bucket_id = 'card-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own photos write" on storage.objects for insert to authenticated with check (bucket_id = 'card-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own photos delete" on storage.objects for delete to authenticated using (bucket_id = 'card-photos' and (storage.foldername(name))[1] = auth.uid()::text);