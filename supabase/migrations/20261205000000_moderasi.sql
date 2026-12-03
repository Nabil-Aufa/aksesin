-- Alur moderasi (#23). Pengguna biasa tidak boleh mengubah reports dan flags secara langsung,
-- jadi perubahan status otomatis dilakukan pemicu dengan hak pemilik fungsi.

-- Menandai laporan memindahkannya ke antrean moderasi.
create function laporan_ditandai() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.reports
  set status_moderasi = 'perlu_tinjau'
  where report_id = new.report_id and status_moderasi in ('aktif', 'disetujui');
  return new;
end;
$$;

create trigger saat_laporan_ditandai
after insert on flags
for each row execute function laporan_ditandai();

-- Keputusan moderator menindaklanjuti semua tanda yang masih terbuka.
create function keputusan_moderator() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.flags
  set status = 'ditindaklanjuti'
  where report_id = new.report_id and status = 'terbuka';
  return new;
end;
$$;

create trigger saat_moderator_memutuskan
after update of status_moderasi on reports
for each row
when (new.status_moderasi in ('disetujui', 'ditolak') and old.status_moderasi is distinct from new.status_moderasi)
execute function keputusan_moderator();

-- Pengguna tidak menandai laporannya sendiri.
drop policy tanda_tambah on flags;
create policy tanda_tambah on flags
for insert to authenticated
with check (
  user_id = auth.uid()
  and status = 'terbuka'
  and not exists (select 1 from reports r where r.report_id = flags.report_id and r.user_id = auth.uid())
);
