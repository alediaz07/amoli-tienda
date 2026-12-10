-- Run ONLY in the isolated development Supabase project before enabling the feature.
-- No changes to public.products, auth, orders, inventory or existing images.
begin;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('amoli-product-photos', 'amoli-product-photos', true, 36700160, array['image/webp','image/jpeg','image/png'])
on conflict (id) do update set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "amoli photo insert own" on storage.objects;
create policy "amoli photo insert own" on storage.objects for insert to authenticated
with check (
  bucket_id = 'amoli-product-photos'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
  and coalesce((select (auth.jwt()->>'is_anonymous')::boolean), false) = false
);
drop policy if exists "amoli photo select own" on storage.objects;
create policy "amoli photo select own" on storage.objects for select to authenticated
using (bucket_id = 'amoli-product-photos' and (storage.foldername(name))[1] = (select auth.uid()::text)
  and coalesce((select (auth.jwt()->>'is_anonymous')::boolean), false) = false);
drop policy if exists "amoli photo delete own" on storage.objects;
create policy "amoli photo delete own" on storage.objects for delete to authenticated
using (bucket_id = 'amoli-product-photos' and (storage.foldername(name))[1] = (select auth.uid()::text)
  and coalesce((select (auth.jwt()->>'is_anonymous')::boolean), false) = false);
commit;
