-- Run once in Supabase > SQL Editor
create table public.user_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'
);
alter table public.user_data enable row level security;   -- each user sees only their own row
grant select, insert, update on public.user_data to authenticated;
create policy "read own" on public.user_data for select to authenticated using ((select auth.uid()) = user_id);
create policy "add own" on public.user_data for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "edit own" on public.user_data for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
