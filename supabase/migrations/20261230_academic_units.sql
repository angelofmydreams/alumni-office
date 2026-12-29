-- Colleges and programs that the Head can manage. A rename also updates existing records.
create table public.academic_units (
  name text primary key,
  programs text[] not null default '{}',
  position int not null
);
alter table public.academic_units enable row level security;
-- The sign-up and survey forms need the list before anyone signs in. Changes go through manage_units only.
create policy units_read on public.academic_units for select using (true);
revoke insert, update, delete on public.academic_units from anon, authenticated;
grant select on public.academic_units to anon, authenticated;

insert into public.academic_units (name, programs, position) values
  ('College of Business and Public Administration (CBPA)', array['Bachelor of Science in Hospitality Management', 'Bachelor of Science in Accountancy', 'Bachelor of Science in Office Administration', 'Bachelor of Science in Entrepreneurship', 'Bachelor of Science in Business Administration Major in Business Economics', 'Bachelor of Science in Business Administration Major in Marketing Management', 'Bachelor of Science in Business Administration Major in Human Resource Management', 'Bachelor of Science in Business Administration Major in Financial Management'], 1),
  ('College of Education (COEd)', array['Bachelor of Secondary Education Major in English', 'Bachelor of Secondary Education Major in Filipino', 'Bachelor of Secondary Education Major in Mathematics', 'Bachelor of Secondary Education Major in Science', 'Bachelor of Secondary Education Major in Social Studies', 'Bachelor of Secondary Education Major in Technology and Livelihood Education', 'Bachelor of Physical Education'], 2),
  ('College of Engineering (COEng)', array['Bachelor of Science in Civil Engineering', 'Bachelor of Science in Electrical Engineering', 'Bachelor of Science in Mechanical Engineering'], 3),
  ('College of Arts and Sciences (CAS)', array['Bachelor of Science in Development Communication', 'Bachelor of Science in Applied Mathematics', 'Bachelor of Science in Psychology', 'Bachelor of Science in Biology', 'Bachelor of Arts in English Language Studies', 'Bachelor of Arts in Sociology'], 4),
  ('College of Agriculture and Natural Resources (CANR)', array['Bachelor of Science in Agriculture Major in Crop Science', 'Bachelor of Science in Agriculture Major in Animal Science', 'Bachelor of Science in Environmental Science', 'Bachelor of Science in Agricultural Biosystems Engineering'], 5),
  ('College of Fisheries, Aquatic Sciences, and Technology (CFAST)', array['Bachelor of Science in Fisheries'], 6),
  ('College of Computing and Multimedia Studies (CCMS)', array['Bachelor of Science in Information Systems', 'Bachelor of Science in Information Technology', 'Master in Information Technology'], 7),
  ('College of Trades and Technology (COTT)', array['Bachelor of Technical-Vocational Teacher Education Major in Garments and Fashion Design', 'Bachelor of Technical-Vocational Teacher Education Major in Food and Service Management', 'Bachelor of Technical-Vocational Teacher Education Major in Automotive Technology', 'Bachelor of Technical-Vocational Teacher Education Major in Electrical Technology', 'Bachelor of Science in Industrial Technology Major in Electrical Technology', 'Bachelor of Science in Industrial Technology Major in Computer Technology', 'Bachelor of Science in Industrial Technology Major in Electronics Technology', 'Bachelor of Secondary Education Major in English', 'Bachelor of Secondary Education Major in Mathematics'], 8),
  ('Entienza Campus (EC)', array['Bachelor of Elementary Education', 'Bachelor of Science in Entrepreneurship'], 9),
  ('Graduate School (GS)', array['Doctor in Business Administration', 'Doctor in Public Administration', 'Doctor of Education', 'Master in Business Administration', 'Master in Public Administration', 'Master in Management Major in Education Planning and Management', 'Master in Management Major in Human Resource Management', 'Master of Arts in Education Major in Educational Leadership and Management', 'Master of Arts in Education Major in Teaching Filipino Language'], 10);

-- Replaces every JSON string that is exactly old_value.
create function private.swap(doc jsonb, old_value text, new_value text) returns jsonb
language sql immutable set search_path to '' as $$
  select case jsonb_typeof(doc)
    when 'object' then coalesce((select jsonb_object_agg(key, private.swap(value, old_value, new_value)) from jsonb_each(doc)), '{}'::jsonb)
    when 'array' then coalesce((select jsonb_agg(private.swap(value, old_value, new_value) order by ordinality) from jsonb_array_elements(doc) with ordinality), '[]'::jsonb)
    when 'string' then case when doc #>> '{}' = old_value then to_jsonb(new_value) else doc end
    else doc
  end
$$;

-- Let a rename pass the rule that stops staff from editing an alumnus's details.
create or replace function public.guard_alumni() returns trigger
language plpgsql set search_path to '' as $function$
declare review text[] := array['status','remarks','previous_remarks','reviewed_by','reviewed_at']; own text[] := array['address'];
begin
  if auth.uid() is null or current_setting('app.renaming', true) = 'on' then return new; end if;
  if private.is_head() or private.my_unit() = old.delivery_unit then
    if to_jsonb(new) - review <> to_jsonb(old) - review then raise exception 'Staff can only change the review fields'; end if;
  elsif old.status = 'approved' then
    -- a wrong birth date may be corrected once, into a valid one
    if not public.valid_birth_date(old.birth_date) and public.valid_birth_date(new.birth_date) then own := own || 'birth_date'; end if;
    if to_jsonb(new) - own <> to_jsonb(old) - own then raise exception 'Only the address can be changed'; end if;
  elsif old.status = 'rejected' and new.status = 'pending' then
    new.previous_remarks := old.remarks;
    new.remarks := null; new.reviewed_by := null; new.reviewed_at := null;
    new.user_id := old.user_id; new.email := old.email; new.created_at := old.created_at;
  else
    raise exception 'This registration cannot be changed now';
  end if;
  return new;
end $function$;

create function public.manage_units(action text, unit text, program text default null, new_name text default null) returns void
language plpgsql security definer set search_path to '' as $$
declare
  u text := btrim(unit); p text := btrim(program); n text := btrim(new_name);
  old_short text; new_short text; used boolean;
begin
  if not coalesce(private.is_head(), false) then raise exception 'Only the Head can change colleges and programs'; end if;
  if coalesce(u, '') = '' or length(u) > 150 or length(coalesce(p, '')) > 150 or length(coalesce(n, '')) > 150
     or position('|||' in coalesce(u, '') || coalesce(p, '') || coalesce(n, '')) > 0 then
    raise exception 'Check the name';
  end if;

  if action = 'add_unit' then
    if exists (select 1 from public.academic_units a where lower(a.name) = lower(u)) then raise exception 'That college already exists'; end if;
    insert into public.academic_units (name, position) select u, coalesce(max(a.position), 0) + 1 from public.academic_units a;
  else
    if not exists (select 1 from public.academic_units a where a.name = u) then raise exception 'College not found. Refresh the page.'; end if;
    if action in ('rename_program', 'remove_program')
       and not exists (select 1 from public.academic_units a where a.name = u and p = any(a.programs)) then
      raise exception 'Program not found. Refresh the page.';
    end if;

    if action = 'add_program' then
      if coalesce(p, '') = '' then raise exception 'Enter the program name'; end if;
      if exists (select 1 from public.academic_units a, unnest(a.programs) x where a.name = u and lower(x) = lower(p)) then
        raise exception 'That program already exists';
      end if;
      update public.academic_units a set programs = a.programs || p where a.name = u;

    elsif action = 'rename_program' then
      if coalesce(n, '') = '' then raise exception 'Enter the new name'; end if;
      if exists (select 1 from public.academic_units a, unnest(a.programs) x where a.name = u and x <> p and lower(x) = lower(n)) then
        raise exception 'That program already exists';
      end if;
      perform set_config('app.renaming', 'on', true);
      update public.academic_units a set programs = array_replace(a.programs, p, n) where a.name = u;
      update public.alumni a set program = n where a.delivery_unit = u and a.program = p;
      update public.employability_reports r set program = n, answers = private.swap(r.answers, p, n) where r.delivery_unit = u and r.program = p;
      update public.employability_history h set answers = private.swap(h.answers, p, n) where h.delivery_unit = u;
      update public.office_records o set data = private.swap(o.data, p, n),
        id = case when o.kind = 'graduates' then replace(o.id, u || '|||' || p || '|||', u || '|||' || n || '|||') else o.id end
        where o.delivery_unit = u;
      update public.documents d set data = private.swap(d.data, p, n) where d.delivery_unit = u;
      update public.engagement_reports e set data = private.swap(e.data, p, n) where e.delivery_unit = u;

    elsif action = 'rename_unit' then
      if coalesce(n, '') = '' then raise exception 'Enter the new name'; end if;
      if exists (select 1 from public.academic_units a where a.name <> u and lower(a.name) = lower(n)) then raise exception 'That college already exists'; end if;
      old_short := regexp_replace(u, '\s*\([^)]*\)\s*$', '');
      new_short := regexp_replace(n, '\s*\([^)]*\)\s*$', '');
      perform set_config('app.renaming', 'on', true);
      update public.academic_units a set name = n where a.name = u;
      update public.profiles x set delivery_unit = n where x.delivery_unit = u;
      update public.alumni a set delivery_unit = n where a.delivery_unit = u;
      update public.employability_reports r set delivery_unit = n, answers = private.swap(r.answers, u, n) where r.delivery_unit = u;
      update public.employability_history h set delivery_unit = n, answers = private.swap(h.answers, u, n) where h.delivery_unit = u;
      update public.office_records o set
        delivery_unit = case when o.delivery_unit = u then n else o.delivery_unit end,
        data = private.swap(o.data, u, n),
        id = case when o.kind = 'graduates' and starts_with(o.id, u || '|||') then n || substr(o.id, length(u) + 1) else o.id end
        where o.delivery_unit = u or strpos(o.data::text, u) > 0;
      update public.documents d set delivery_unit = n, data = private.swap(d.data, u, n) where d.delivery_unit = u;
      update public.engagement_reports e set delivery_unit = n, data = private.swap(e.data, u, n) where e.delivery_unit = u;
      update public.announcements m set delivery_unit = n where m.delivery_unit = u;
      update public.survey_responses s set answers = private.swap(private.swap(s.answers, u, n), old_short, new_short)
        where strpos(s.answers::text, old_short) > 0;

    elsif action = 'remove_program' then
      used := exists (select 1 from public.alumni a where a.delivery_unit = u and a.program = p)
        or exists (select 1 from public.employability_reports r where r.delivery_unit = u and r.program = p)
        or exists (select 1 from public.office_records o where o.delivery_unit = u and (strpos(o.data::text, to_jsonb(p)::text) > 0 or strpos(o.id, '|||' || p || '|||') > 0))
        or exists (select 1 from public.engagement_reports e where e.delivery_unit = u and strpos(e.data::text, to_jsonb(p)::text) > 0);
      if used then raise exception 'This program already has records. Rename it instead.'; end if;
      update public.academic_units a set programs = array_remove(a.programs, p) where a.name = u;

    elsif action = 'remove_unit' then
      used := exists (select 1 from public.alumni a where a.delivery_unit = u)
        or exists (select 1 from public.profiles x where x.delivery_unit = u)
        or exists (select 1 from public.office_records o where o.delivery_unit = u)
        or exists (select 1 from public.documents d where d.delivery_unit = u)
        or exists (select 1 from public.engagement_reports e where e.delivery_unit = u)
        or exists (select 1 from public.announcements m where m.delivery_unit = u);
      if used then raise exception 'This college already has records or a coordinator. Rename it instead.'; end if;
      delete from public.academic_units a where a.name = u;

    else
      raise exception 'Unknown action';
    end if;
  end if;

  insert into public.activity_logs (actor_name, action, details)
  select coalesce(x.full_name, 'Head'), 'Colleges and programs: ' || replace(action, '_', ' '),
    u || coalesce(' / ' || p, '') || coalesce(' -> ' || n, '')
  from public.profiles x where x.id = auth.uid();
end $$;

revoke all on function public.manage_units(text, text, text, text) from public, anon;
grant execute on function public.manage_units(text, text, text, text) to authenticated;
