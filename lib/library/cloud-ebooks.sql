-- Run once in your own Supabase project's SQL editor. No keys belong in this file.
create table if not exists public.stoic_ebooks (id uuid primary key, revision integer not null default 0, data jsonb not null, updated_at timestamptz not null default now());
create table if not exists public.stoic_reading_sessions (book_id uuid not null, session_id uuid not null, started_at timestamptz not null default now(), last_seen_at timestamptz not null default now(), pages integer[] not null default '{}', media uuid[] not null default '{}', primary key(book_id,session_id));
alter table public.stoic_ebooks enable row level security;
alter table public.stoic_reading_sessions enable row level security;
revoke all on public.stoic_ebooks,public.stoic_reading_sessions from anon,authenticated;
grant all on public.stoic_ebooks,public.stoic_reading_sessions to service_role;
create or replace function public.stoic_save_ebook(p_id uuid,p_expected integer,p_data jsonb) returns integer language plpgsql security definer set search_path=public as $$
declare result integer;
begin
  if p_expected=0 then
    insert into stoic_ebooks(id,revision,data) values(p_id,1,p_data) on conflict do nothing returning revision into result;
  else
    update stoic_ebooks set revision=revision+1,data=p_data,updated_at=now() where id=p_id and revision=p_expected returning revision into result;
  end if;
  return result;
end;$$;
create or replace function public.stoic_record_reading(p_book uuid,p_session uuid,p_kind text,p_page integer default null,p_element uuid default null) returns boolean language plpgsql security definer set search_path=public as $$
begin
  if p_kind not in ('open','page','media') then return false; end if;
  insert into stoic_reading_sessions(book_id,session_id) values(p_book,p_session) on conflict do nothing;
  update stoic_reading_sessions set last_seen_at=now(),
    pages=case when p_kind='page' and p_page between 1 and 300 and not(p_page=any(pages)) then array_append(pages,p_page) else pages end,
    media=case when p_kind='media' and p_element is not null and not(p_element=any(media)) and cardinality(media)<500 then array_append(media,p_element) else media end
    where book_id=p_book and session_id=p_session;
  return true;
end;$$;
create or replace function public.stoic_ebook_stats(p_book uuid) returns jsonb language sql security definer set search_path=public as $$
select jsonb_build_object(
  'sessions',(select count(*) from stoic_reading_sessions where book_id=p_book),
  'pageReads',(select coalesce(sum(cardinality(pages)),0) from stoic_reading_sessions where book_id=p_book),
  'mediaLoads',(select coalesce(sum(cardinality(media)),0) from stoic_reading_sessions where book_id=p_book),
  'byDay',coalesce((select jsonb_agg(jsonb_build_object('date',day,'count',n) order by day) from (select (started_at at time zone 'UTC')::date day,count(*) n from stoic_reading_sessions where book_id=p_book group by day order by day desc limit 30) t),'[]'::jsonb),
  'byPage',coalesce((select jsonb_agg(jsonb_build_object('page',page,'count',n) order by page) from (select page,count(*) n from stoic_reading_sessions,unnest(pages) page where book_id=p_book group by page) t),'[]'::jsonb),
  'byMedia',coalesce((select jsonb_agg(jsonb_build_object('id',element,'count',n)) from (select element,count(*) n from stoic_reading_sessions,unnest(media) element where book_id=p_book group by element) t),'[]'::jsonb)
);$$;
revoke all on function public.stoic_save_ebook(uuid,integer,jsonb),public.stoic_record_reading(uuid,uuid,text,integer,uuid),public.stoic_ebook_stats(uuid) from public,anon,authenticated;
grant execute on function public.stoic_save_ebook(uuid,integer,jsonb),public.stoic_record_reading(uuid,uuid,text,integer,uuid),public.stoic_ebook_stats(uuid) to service_role;
insert into storage.buckets(id,name,public,file_size_limit) values('stoic-ebooks','stoic-ebooks',false,20971520) on conflict(id) do nothing;
