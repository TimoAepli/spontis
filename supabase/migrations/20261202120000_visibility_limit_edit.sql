-- =====================================================================
-- spontis – Rückmeldungen aus den Tests (02.12.2026)
--
-- 1. Sichtbarkeit: «Alle in der Nähe» heisst neu «Öffentlich» (für alle,
--    ohne Umkreis). Neu: «Freunde von Freunden».
-- 2. Geplanter Wechsel: Nach einer gewählten Zeit stellt die Sichtbarkeit
--    auf eine andere um (z. B. zuerst nur Freunde, nach 1 Std. öffentlich).
--    Ohne Zeitplaner: Die Datenbank rechnet die aktuelle Sichtbarkeit bei
--    jeder Abfrage aus (effective_visibility).
-- 3. Personenlimit (max_participants): Ist es erreicht, kann niemand mehr
--    beitreten.
-- 4. Bearbeiten: Ersteller dürfen ihre Aktivität ändern.
-- 5. Liste «Entdecken»: Die View liefert, ob der Ersteller ein Freund ist
--    und welche Freunde mitmachen (für die Gruppen «Von Freunden» und
--    «Mit Freunden»).
-- =====================================================================


-- ---------- Spalten ----------
alter table public.activities drop constraint activities_visibility_check;
update public.activities set visibility = 'public' where visibility = 'nearby';
alter table public.activities
  add constraint activities_visibility_check
    check (visibility in ('friends', 'friends_of_friends', 'public'));

alter table public.activities
  add column max_participants int,
  add column visibility_after text,
  add column visibility_switch_at timestamptz,
  add constraint activities_max_check
    check (max_participants is null or (max_participants between 2 and 50 and max_participants >= min_participants)),
  add constraint activities_visibility_after_check
    check (visibility_after is null or visibility_after in ('friends', 'friends_of_friends', 'public')),
  -- Wechsel nur vollständig: Ziel und Zeitpunkt gehören zusammen
  add constraint activities_switch_pair
    check ((visibility_after is null) = (visibility_switch_at is null));


-- ---------- Hilfsfunktionen ----------

-- Aktuelle Sichtbarkeit (berücksichtigt den geplanten Wechsel)
create or replace function public.effective_visibility(v text, v_after text, switch_at timestamptz)
returns text
language sql
stable
set search_path = ''
as $$
  select case when v_after is not null and switch_at <= now() then v_after else v end
$$;

-- Freunde oder Freunde von Freunden?
create or replace function public.are_friends_of_friends(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  with friends_of_a as (
    select case when f.user_id = a then f.friend_id else f.user_id end as c
    from public.friendships f
    where f.status = 'accepted' and a in (f.user_id, f.friend_id)
  )
  select public.are_friends(a, b) or exists (
    select 1 from friends_of_a fa
    join public.friendships f2
      on f2.status = 'accepted'
     and ((f2.user_id = fa.c and f2.friend_id = b) or (f2.friend_id = fa.c and f2.user_id = b))
  )
$$;

-- Darf viewer eine Aktivität mit dieser (aktuellen) Sichtbarkeit sehen?
create or replace function public.visible_to(creator uuid, vis text, viewer uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select creator = viewer
      or vis = 'public'
      or (vis = 'friends' and public.are_friends(creator, viewer))
      or (vis = 'friends_of_friends' and public.are_friends_of_friends(creator, viewer))
$$;

-- Hat die Aktivität noch Platz (Personenlimit)?
create or replace function public.activity_has_space(p_activity uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select a.max_participants is null
        or (select count(*) from public.participants x where x.activity_id = a.id) < a.max_participants
    from public.activities a where a.id = p_activity
  ), false)
$$;

revoke execute on function public.are_friends_of_friends(uuid, uuid) from public, anon;
revoke execute on function public.visible_to(uuid, text, uuid) from public, anon;
revoke execute on function public.activity_has_space(uuid) from public, anon;
grant execute on function public.are_friends_of_friends(uuid, uuid) to authenticated;
grant execute on function public.visible_to(uuid, text, uuid) to authenticated;
grant execute on function public.activity_has_space(uuid) to authenticated;
grant execute on function public.effective_visibility(text, text, timestamptz) to anon, authenticated;


-- ---------- Policies ----------

drop policy activities_select on public.activities;
create policy activities_select on public.activities
  for select to authenticated using (
    starts_at >= public.today_start()
    and starts_at < public.today_start() + interval '1 day'
    and (
      public.visible_to(
        creator_id,
        public.effective_visibility(visibility, visibility_after, visibility_switch_at),
        auth.uid()
      )
      or public.is_participant(id, auth.uid())
    )
  );

-- Bearbeiten: nur Ersteller, und es bleibt eine Aktivität von heute
create policy activities_update on public.activities
  for update to authenticated
  using (creator_id = auth.uid())
  with check (
    creator_id = auth.uid()
    and starts_at >= public.today_start()
    and starts_at < public.today_start() + interval '1 day'
  );

-- Beitreten: zusätzlich nur, solange das Limit nicht erreicht ist
drop policy participants_insert on public.participants;
create policy participants_insert on public.participants
  for insert to authenticated with check (
    user_id = auth.uid()
    and public.activity_joinable(activity_id)
    and public.activity_has_space(activity_id)
  );

-- Limit nicht unter die Zahl der bereits Zugesagten senken
create or replace function public.check_max_not_below_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.max_participants is not null and new.max_participants <
     (select count(*) from public.participants x where x.activity_id = new.id) then
    raise exception 'max_below_count' using errcode = '23514';
  end if;
  return new;
end
$$;

create trigger activities_check_max
  before update of max_participants on public.activities
  for each row execute function public.check_max_not_below_count();


-- ---------- Rechte (Spalten) ----------
grant insert (max_participants, visibility_after, visibility_switch_at) on public.activities to authenticated;
grant update (category, title, starts_at, lat, lng, place_name, min_participants, max_participants,
              visibility, visibility_after, visibility_switch_at)
  on public.activities to authenticated;


-- ---------- View für Liste, Karte und Detail ----------
drop view public.activity_feed;
create view public.activity_feed
with (security_invoker = true)
as
select
  a.id,
  a.creator_id,
  a.category,
  a.title,
  a.starts_at,
  a.lat,
  a.lng,
  a.place_name,
  a.min_participants,
  a.max_participants,
  a.visibility,
  a.visibility_after,
  a.visibility_switch_at,
  public.effective_visibility(a.visibility, a.visibility_after, a.visibility_switch_at) as visibility_now,
  a.is_sponsored,
  a.created_at,
  p.first_name  as creator_first_name,
  p.invite_code as creator_invite_code,
  (select count(*) from public.participants x where x.activity_id = a.id)::int as participant_count,
  exists (
    select 1 from public.participants x
    where x.activity_id = a.id and x.user_id = auth.uid()
  ) as is_joined,
  public.are_friends(a.creator_id, auth.uid()) as creator_is_friend,
  -- Anzeigenamen der Freunde, die mitmachen (ohne mich und ohne Ersteller)
  coalesce((
    select array_agg(fp.first_name order by x.joined_at)
    from public.participants x
    join public.profiles fp on fp.id = x.user_id
    where x.activity_id = a.id
      and x.user_id <> auth.uid()
      and x.user_id <> a.creator_id
      and public.are_friends(x.user_id, auth.uid())
  ), '{}') as friend_names
from public.activities a
join public.profiles p on p.id = a.creator_id;

revoke all on public.activity_feed from anon, authenticated;
grant select on public.activity_feed to authenticated;


-- ---------- Link-Ansicht mit den neuen Feldern ----------
drop function public.activity_by_link(uuid);
create function public.activity_by_link(p_id uuid)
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
    and a.starts_at >= public.today_start()
    and a.starts_at < public.today_start() + interval '1 day'
$$;

revoke execute on function public.activity_by_link(uuid) from public;
grant execute on function public.activity_by_link(uuid) to anon, authenticated;
