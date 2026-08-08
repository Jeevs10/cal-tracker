-- Run this once against your Supabase project's SQL editor after `npm run db:push`
-- has created the tables. Enables Row Level Security scoped to auth.uid() on every
-- user-owned table, plus storage policies for the food-photos bucket.

alter table food_logs enable row level security;
alter table weight_logs enable row level security;
alter table water_logs enable row level security;
alter table exercise_logs enable row level security;
alter table daily_goals enable row level security;
alter table streaks enable row level security;
alter table user_achievements enable row level security;
alter table estimate_requests enable row level security;
alter table user_profile enable row level security;
-- achievement_definitions is static reference data, readable by any authenticated user
alter table achievement_definitions enable row level security;

create policy "own rows only" on food_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own rows only" on weight_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own rows only" on water_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own rows only" on exercise_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own rows only" on daily_goals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own rows only" on streaks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own rows only" on user_achievements
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own rows only" on estimate_requests
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own rows only" on user_profile
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "readable by any authenticated user" on achievement_definitions
  for select using (auth.role() = 'authenticated');

-- Storage: private bucket for food photos, objects at {user_id}/{uuid}.jpg
insert into storage.buckets (id, name, public)
values ('food-photos', 'food-photos', false)
on conflict (id) do nothing;

create policy "own photos only - select" on storage.objects
  for select using (bucket_id = 'food-photos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "own photos only - insert" on storage.objects
  for insert with check (bucket_id = 'food-photos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "own photos only - delete" on storage.objects
  for delete using (bucket_id = 'food-photos' and (storage.foldername(name))[1] = auth.uid()::text);
