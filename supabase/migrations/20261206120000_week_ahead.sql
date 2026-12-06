-- =====================================================================
-- spontis – Aktivitäten bis eine Woche im Voraus (Rückmeldung aus Test)
--
-- Bisher galten Aktivitäten nur für heute. Neu: von heute bis in 7 Tagen
-- (heute + die nächsten 7 Kalendertage, Schweizer Zeit).
-- Alle Stellen mit «nur heute» prüfen jetzt public.in_window(starts_at).
-- =====================================================================


-- ---------- Zeitfenster ----------

-- Liegt der Zeitpunkt zwischen heute 00:00 und dem Ende des 7. Tages danach?
create or replace function public.in_window(ts timestamptz)
returns boolean
language sql
stable
set search_path = ''
as $$
  select ts >= public.today_start() and ts < public.today_start() + interval '8 days'
$$;

grant execute on function public.in_window(timestamptz) to anon, authenticated;


-- ---------- Policies ----------

drop policy activities_select on public.activities;
create policy activities_select on public.activities
  for select to authenticated using (
    public.in_window(starts_at)
    and (
      public.visible_to(
        creator_id,
        public.effective_visibility(visibility, visibility_after, visibility_switch_at),
        auth.uid()
      )
      or public.is_participant(id, auth.uid())
    )
  );

drop policy activities_insert on public.activities;
create policy activities_insert on public.activities
  for insert to authenticated with check (
    creator_id = auth.uid()
    and public.in_window(starts_at)
  );

drop policy activities_update on public.activities;
create policy activities_update on public.activities
  for update to authenticated
  using (creator_id = auth.uid())
  with check (
    creator_id = auth.uid()
    and public.in_window(starts_at)
  );


-- ---------- Beitreten (auch per Link) ----------

create or replace function public.activity_joinable(p_activity uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.activities a
    where a.id = p_activity
      and public.in_window(a.starts_at)
  )
$$;


-- ---------- Link-Ansicht ----------

create or replace function public.activity_by_link(p_id uuid)
returns table (
  id uuid,
  creator_id uuid,
  category text,
  title text,
  starts_at timestamptz,
  lat double precision,
  lng double precision,
  place_name text,
  min_participants int,
  max_participants int,
  visibility text,
  visibility_after text,
  visibility_switch_at timestamptz,
  visibility_now text,
  is_sponsored boolean,
  created_at timestamptz,
  creator_first_name text,
  creator_invite_code text,
  participant_count int,
  is_joined boolean,
  creator_is_friend boolean,
  friend_names text[]
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    a.id, a.creator_id, a.category, a.title, a.starts_at, a.lat, a.lng, a.place_name,
    a.min_participants, a.max_participants, a.visibility, a.visibility_after, a.visibility_switch_at,
    public.effective_visibility(a.visibility, a.visibility_after, a.visibility_switch_at),
    a.is_sponsored, a.created_at,
    p.first_name, p.invite_code,
    (select count(*) from public.participants x where x.activity_id = a.id)::int,
    exists (select 1 from public.participants x where x.activity_id = a.id and x.user_id = auth.uid()),
    coalesce(public.are_friends(a.creator_id, auth.uid()), false),
    coalesce((
      select array_agg(fp.first_name order by x.joined_at)
      from public.participants x
      join public.profiles fp on fp.id = x.user_id
      where x.activity_id = a.id and x.user_id <> coalesce(auth.uid(), '00000000-0000-0000-0000-000000000000')
        and x.user_id <> a.creator_id and public.are_friends(x.user_id, auth.uid())
    ), '{}')
  from public.activities a
  join public.profiles p on p.id = a.creator_id
  where a.id = p_id
    and public.in_window(a.starts_at)
$$;

revoke execute on function public.activity_by_link(uuid) from public;
grant execute on function public.activity_by_link(uuid) to anon, authenticated;
