-- Provision the dedicated photo bucket in the intended project before enabling upload. Production provisioned separately.
-- No changes to public.products, auth, orders, inventory or existing images.
begin;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('amoli-product-photos', 'amoli-product-photos', true, 3145728, array['image/webp','image/jpeg'])
on conflict (id) do nothing;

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
