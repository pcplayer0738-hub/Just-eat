-- Realtime (Supabase applies RLS to realtime events)
alter publication supabase_realtime add table public.orders, public.delivery_assignments,
  public.notifications, public.payments, public.delivery_partners;

-- Storage buckets
insert into storage.buckets (id, name, public) values ('food-images', 'food-images', true), ('partner-documents', 'partner-documents', false)
on conflict do nothing;
-- Files live in a folder named after the uploader's user id: <uid>/<file>
create policy "food images are public" on storage.objects for select using (bucket_id = 'food-images');
create policy "own food images" on storage.objects for all
  using (bucket_id = 'food-images' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'food-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own partner documents" on storage.objects for all
  using (bucket_id = 'partner-documents' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'partner-documents' and (storage.foldername(name))[1] = auth.uid()::text);
