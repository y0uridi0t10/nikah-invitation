create table public.settings (
  id int primary key default 1 check (id = 1),
  groom_name text not null default 'Muhammed Fahad P S',
  bride_name text not null default 'Ayisha Nasrin V M',
  event_date timestamptz not null default '2027-01-30 11:00:00+05:30',
  date_confirmed boolean not null default false,
  venue_name text not null default 'Trinita Casa',
  venue_location text not null default 'Cheranallor',
  maps_url text not null default 'https://maps.app.goo.gl/AuY8T7BPzb26ReRJA',
  invitation_message text not null default 'With the blessings of our families, we joyfully invite you to join us as we celebrate our Nikah and begin a beautiful new chapter of our lives.

Your presence, love, and prayers would make our special day even more meaningful.

We look forward to celebrating this cherished occasion with you.',
  rsvp_open boolean not null default true
);
insert into public.settings default values;

create table public.admins (user_id uuid primary key references auth.users(id) on delete cascade);

create table public.rsvps (
  id uuid primary key default gen_random_uuid(),
  respondent_name text not null check (char_length(btrim(respondent_name)) between 1 and 100),
  attending boolean not null,
  guest_count int not null,
  mobile_number text check (char_length(mobile_number) <= 20),
  mobile_norm text,
  message text check (char_length(message) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint count_matches check ((attending and guest_count between 1 and 1000) or (not attending and guest_count = 0))
);
create unique index rsvps_mobile_unique on public.rsvps (mobile_norm) where mobile_norm is not null;
create index rsvps_created_idx on public.rsvps (created_at desc);

create function public.is_admin() returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

alter table public.settings enable row level security;
alter table public.rsvps enable row level security;
alter table public.admins enable row level security;

create policy "settings readable by all" on public.settings for select using (true);
create policy "settings editable by admin" on public.settings for update using (public.is_admin()) with check (public.is_admin());
create policy "rsvps read by admin" on public.rsvps for select using (public.is_admin());
create policy "rsvps update by admin" on public.rsvps for update using (public.is_admin()) with check (public.is_admin());
create policy "rsvps delete by admin" on public.rsvps for delete using (public.is_admin());
create policy "admins read own row" on public.admins for select using (user_id = auth.uid());
-- No public insert policy: guests can only write through submit_rsvp().

create function public.submit_rsvp(p_name text, p_attending boolean, p_count int, p_mobile text, p_message text)
returns text language plpgsql security definer set search_path = public as $$
declare v_norm text; v_count int; v_existing boolean;
begin
  if not (select rsvp_open from settings where id = 1) then raise exception 'RSVP_CLOSED'; end if;
  if p_name is null or char_length(btrim(p_name)) = 0 or char_length(p_name) > 100 then raise exception 'INVALID_NAME'; end if;
  if p_attending is null then raise exception 'INVALID_ATTENDING'; end if;
  v_count := case when p_attending then p_count else 0 end;
  if p_attending and (v_count is null or v_count < 1 or v_count > 1000) then raise exception 'INVALID_COUNT'; end if;
  if (select count(*) from rsvps where created_at > now() - interval '1 minute') > 30 then raise exception 'RATE_LIMITED'; end if;
  v_norm := nullif(regexp_replace(coalesce(p_mobile, ''), '\D', '', 'g'), '');
  if v_norm is not null and char_length(v_norm) < 7 then raise exception 'INVALID_MOBILE'; end if;
  select exists (select 1 from rsvps where mobile_norm = v_norm) into v_existing;
  insert into rsvps (respondent_name, attending, guest_count, mobile_number, mobile_norm, message)
  values (btrim(p_name), p_attending, v_count, nullif(btrim(p_mobile), ''), v_norm, nullif(btrim(p_message), ''))
  on conflict (mobile_norm) where mobile_norm is not null
  do update set respondent_name = excluded.respondent_name, attending = excluded.attending,
    guest_count = excluded.guest_count, mobile_number = excluded.mobile_number,
    message = excluded.message, updated_at = now();
  return case when v_existing then 'updated' else 'created' end;
end $$;
revoke all on function public.submit_rsvp from public;
grant execute on function public.submit_rsvp to anon, authenticated;
