alter table public.user_profiles add column username text unique, add column avatar_path text;
alter table public.user_profiles add constraint username_format check (username is null or username ~ '^[a-z0-9_]{3,24}$');
create schema if not exists private;
create function private.claim_signup_username() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.raw_user_meta_data->>'username' is not null then
 insert into public.user_profiles(user_id,username,display_name) values(new.id,lower(trim(new.raw_user_meta_data->>'username')),left(new.raw_user_meta_data->>'full_name',80));
 end if;
 return new;
end; $$;
revoke all on function private.claim_signup_username() from public,anon,authenticated;
create trigger claim_signup_username after insert on auth.users for each row execute function private.claim_signup_username();
create table private.username_login_limits(key text primary key, started_at timestamptz not null default now(), attempts int not null default 1);
create function public.allow_username_login(bucket_key text) returns boolean language plpgsql security definer set search_path='' as $$
declare n int;
begin
 delete from private.username_login_limits where started_at < now()-interval '1 day';
 insert into private.username_login_limits as l(key) values(bucket_key)
 on conflict(key) do update set attempts=case when l.started_at < now()-interval '10 minutes' then 1 else l.attempts+1 end, started_at=case when l.started_at < now()-interval '10 minutes' then now() else l.started_at end returning attempts into n;
 return n<=15;
end; $$;
revoke all on function public.allow_username_login(text) from public,anon,authenticated;
grant execute on function public.allow_username_login(text) to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('avatars','avatars',false,5242880,array['image/jpeg','image/png','image/webp']);
create policy avatars_select on storage.objects for select to authenticated using(bucket_id='avatars' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy avatars_insert on storage.objects for insert to authenticated with check(bucket_id='avatars' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy avatars_delete on storage.objects for delete to authenticated using(bucket_id='avatars' and (storage.foldername(name))[1]=(select auth.uid())::text);
