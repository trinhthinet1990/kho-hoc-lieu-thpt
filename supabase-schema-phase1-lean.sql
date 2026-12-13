-- =====================================================================
-- KHO HỌC LIỆU SỐ THPT ĐA MÔN (VẬT LÍ - LỊCH SỬ - TIẾNG ANH - TIN HỌC)
-- Phiên bản: Phase 1 Lean (Tinh gọn phục vụ Sáng kiến kinh nghiệm)
-- Tệp: supabase-schema-phase1-lean.sql
--
-- HƯỚNG DẪN CHẠY:
-- 1. Mở Supabase Dashboard -> SQL Editor -> New query.
-- 2. Dán toàn bộ nội dung tệp này và bấm Run.
-- 3. Đăng nhập Google lần đầu trên web (hoặc tạo user trong Auth),
--    sau đó chạy câu lệnh kích hoạt Admin ở cuối tệp này (Mục 8).
-- =====================================================================

-- 0. Tiện ích sinh UUID & Schema nội bộ (không phơi bày qua Data API)
create extension if not exists "pgcrypto";

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- =====================================================================
-- 1. CÁC BẢNG CỐT LÕI GIAI ĐOẠN 1 (6 BẢNG TINH GỌN)
-- =====================================================================

-- 1.1. Hồ sơ người dùng (liên kết 1-1 với auth.users)
-- Vai trò Giai đoạn 1: 'student', 'admin' (Giai đoạn 2 mở rộng thêm 'teacher')
-- Trạng thái: 'pending' (chờ duyệt), 'active' (được lưu tiến trình), 'suspended' (tạm khóa)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null default '',
  school_name text,
  class_name text,
  role text not null default 'student'
    check (role in ('student', 'admin')),
  account_status text not null default 'pending'
    check (account_status in ('pending', 'active', 'suspended')),
  profile_completed boolean not null default false,
  avatar_url text,
  approved_at timestamptz,
  approved_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 1.2. Môn học (4 môn cốt lõi)
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  theme_color text not null default '#2563EB',
  icon text not null default 'BookOpen',
  order_index int not null default 0,
  created_at timestamptz not null default now()
);

-- 1.3. Chương / Chủ đề theo môn và khối lớp (tập trung lớp 11, sẵn sàng mở rộng 10 & 12)
create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete restrict,
  grade smallint not null check (grade in (10, 11, 12)),
  title text not null,
  order_index int not null default 0,
  is_archived boolean not null default false,
  created_at timestamptz not null default now()
);

-- 1.4. Bài học thuộc chương (slug duy nhất toàn hệ thống)
-- Quy ước slug: <subject-slug>-<grade>-<lesson-code>-<short-title>
-- Ví dụ: tin-hoc-11-bai-05-cau-truc-re-nhanh
create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters(id) on delete restrict,
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text not null,
  summary text,
  order_index int not null default 0,
  is_archived boolean not null default false,
  created_at timestamptz not null default now()
);

-- 1.5. Học liệu số đa định dạng (công khai khi status = 'published')
create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons(id) on delete restrict,
  created_by uuid references public.profiles(id) on delete set null,
  title text not null,
  description text,
  resource_type text not null check (
    resource_type in (
      'html5_game',
      'simulation',
      'learning_app',
      'video',
      'document',
      'assessment'
    )
  ),
  -- Bắt buộc dùng HTTPS (chặn triệt để javascript:, data:, http:// không an toàn)
  embed_url text not null
    check (embed_url ~* '^https://[^[:space:]]+$'),
  thumbnail_url text
    check (thumbnail_url is null or thumbnail_url ~* '^https://[^[:space:]]+$'),
  author_display_name text not null default 'Tổ chuyên môn',
  author_class text,
  -- Gắn nhãn sản phẩm do học sinh ứng dụng AI tạo ra (phục vụ minh chứng Sáng kiến)
  is_student_ai_product boolean not null default false,
  tags text[] not null default '{}',
  estimated_minutes smallint
    check (estimated_minutes is null or (estimated_minutes >= 1 and estimated_minutes <= 180)),
  status text not null default 'draft'
    check (status in ('draft', 'published', 'archived')),
  order_index int not null default 0,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 1.6. Tiến trình học tập cá nhân (chỉ lưu 2 trạng thái thực tế: in_progress, completed)
-- Học liệu chưa có bản ghi tiến trình mặc định được hiểu là "Chưa học".
create table if not exists public.resource_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  resource_id uuid not null references public.resources(id) on delete cascade,
  status text not null default 'in_progress'
    check (status in ('in_progress', 'completed')),
  last_accessed_at timestamptz not null default now(),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, resource_id)
);

-- =====================================================================
-- 2. INDEX TỐI ƯU TỐC ĐỘ TRUY VẤN
-- =====================================================================
create index if not exists idx_profiles_status_role
  on public.profiles (account_status, role);

create index if not exists idx_chapters_subject_grade
  on public.chapters (subject_id, grade, order_index)
  where is_archived = false;

create index if not exists idx_lessons_chapter
  on public.lessons (chapter_id, order_index)
  where is_archived = false;

create index if not exists idx_resources_lesson_published
  on public.resources (lesson_id, order_index)
  where status = 'published';

create index if not exists idx_resources_type_status
  on public.resources (resource_type, status);

create index if not exists idx_resources_student_ai
  on public.resources (is_student_ai_product)
  where status = 'published' and is_student_ai_product = true;

create index if not exists idx_progress_user_status
  on public.resource_progress (user_id, status, last_accessed_at desc);

create index if not exists idx_progress_resource
  on public.resource_progress (resource_id);

-- =====================================================================
-- 3. HÀM HỖ TRỢ & TRIGGER TRONG SCHEMA PRIVATE (CHUẨN BẢO MẬT SUPABASE)
-- =====================================================================

-- 3.1. Kiểm tra người dùng hiện tại có phải Admin đang hoạt động không
create or replace function private.is_active_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles as p
    where p.id = auth.uid()
      and p.role = 'admin'
      and p.account_status = 'active'
  );
$$;

-- 3.2. Kiểm tra người dùng hiện tại đã được Admin phê duyệt (active) chưa
create or replace function private.is_active_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles as p
    where p.id = auth.uid()
      and p.account_status = 'active'
  );
$$;

-- 3.3. Tự tạo hồ sơ khi người dùng đăng nhập Google lần đầu
-- Luôn gán cứng role = 'student', account_status = 'pending'
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  v_name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(coalesce(new.email, ''), '@', 1)
  );

  insert into public.profiles (
    id,
    email,
    full_name,
    avatar_url,
    role,
    account_status,
    profile_completed
  )
  values (
    new.id,
    new.email,
    left(coalesce(v_name, ''), 120),
    new.raw_user_meta_data ->> 'avatar_url',
    'student',
    'pending',
    false
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure private.handle_new_user();

-- 3.4. Tự cập nhật updated_at
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute procedure private.set_updated_at();

drop trigger if exists trg_resources_updated_at on public.resources;
create trigger trg_resources_updated_at
  before update on public.resources
  for each row execute procedure private.set_updated_at();

-- 3.5. Bảo vệ các cột quản trị trên bảng profiles (chống leo thang đặc quyền qua Data API)
-- Học sinh chỉ được tự sửa full_name, school_name, class_name, avatar_url, profile_completed.
create or replace function private.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Cho phép SQL Editor / Service Role (khi auth.uid() is null) hoặc Admin đang active
  if auth.uid() is not null and not private.is_active_admin() then
    if new.role is distinct from old.role
       or new.account_status is distinct from old.account_status
       or new.email is distinct from old.email
       or new.approved_at is distinct from old.approved_at
       or new.approved_by is distinct from old.approved_by
       or new.created_at is distinct from old.created_at then
      raise exception 'Không có quyền thay đổi thông tin quản trị tài khoản.';
    end if;
  end if;

  -- Tự ghi nhận thời điểm & người phê duyệt khi tài khoản chuyển sang 'active'
  if new.account_status = 'active' and old.account_status is distinct from 'active' then
    new.approved_at = coalesce(new.approved_at, now());
    if auth.uid() is not null then
      new.approved_by = coalesce(new.approved_by, auth.uid());
    end if;
  end if;

  -- Chuẩn hóa khoảng trắng cơ bản cho thông tin khai báo
  new.full_name = left(btrim(coalesce(new.full_name, '')), 120);
  if new.school_name is not null then
    new.school_name = left(btrim(new.school_name), 150);
  end if;
  if new.class_name is not null then
    new.class_name = left(btrim(new.class_name), 50);
  end if;

  return new;
end;
$$;

drop trigger if exists trg_profiles_guard_update on public.profiles;
create trigger trg_profiles_guard_update
  before update on public.profiles
  for each row execute procedure private.guard_profile_update();

-- 3.6. Tự cập nhật published_at trên bảng resources
create or replace function private.handle_resource_publish()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'published' then
    if tg_op = 'INSERT' or old.status is distinct from 'published' then
      new.published_at = coalesce(new.published_at, now());
    end if;
  else
    new.published_at = null;
  end if;

  if tg_op = 'INSERT' and new.created_by is null and auth.uid() is not null then
    new.created_by = auth.uid();
  end if;

  return new;
end;
$$;

drop trigger if exists trg_resources_publish on public.resources;
create trigger trg_resources_publish
  before insert or update on public.resources
  for each row execute procedure private.handle_resource_publish();

-- 3.7. Tự cập nhật dấu thời gian tiến trình học tập (last_accessed_at & completed_at)
create or replace function private.handle_progress_timestamps()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.last_accessed_at = now();
  new.updated_at = now();

  if new.status = 'completed' then
    if tg_op = 'INSERT' or old.status is distinct from 'completed' then
      new.completed_at = now();
    else
      new.completed_at = old.completed_at;
    end if;
  else
    new.completed_at = null;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_progress_timestamps on public.resource_progress;
create trigger trg_progress_timestamps
  before insert or update on public.resource_progress
  for each row execute procedure private.handle_progress_timestamps();

-- Thu hồi quyền thực thi mặc định trên các hàm private và chỉ cấp tối thiểu
revoke all on all functions in schema private from public;
grant execute on function private.is_active_admin() to authenticated;
grant execute on function private.is_active_member() to authenticated;

-- =====================================================================
-- 4. LỚP 1 BẢO VỆ DATA API: PHÂN QUYỀN CẤP BẢNG (REVOKE / GRANT)
-- =====================================================================
revoke all on
  public.profiles,
  public.subjects,
  public.chapters,
  public.lessons,
  public.resources,
  public.resource_progress
from anon, authenticated;

-- Khách chưa đăng nhập (anon): CHỈ được đọc học liệu công khai
grant select on
  public.subjects,
  public.chapters,
  public.lessons,
  public.resources
to anon;

-- Người đã đăng nhập (authenticated): Cấp quyền tối thiểu, kiểm soát chặt bởi RLS
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on
  public.subjects,
  public.chapters,
  public.lessons,
  public.resources,
  public.resource_progress
to authenticated;

-- =====================================================================
-- 5. LỚP 2 BẢO VỆ: ROW LEVEL SECURITY (RLS) TÁCH RIÊNG ANON & AUTHENTICATED
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.chapters enable row level security;
alter table public.lessons enable row level security;
alter table public.resources enable row level security;
alter table public.resource_progress enable row level security;

-- 5.1. PROFILES (anon tuyệt đối không có quyền đọc)
drop policy if exists "profiles_select_self" on public.profiles;
create policy "profiles_select_self"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()));

drop policy if exists "profiles_select_admin" on public.profiles;
create policy "profiles_select_admin"
  on public.profiles for select
  to authenticated
  using ((select private.is_active_admin()));

-- Học sinh tự cập nhật họ tên/trường/lớp (không bị khóa tài khoản); cột nhạy cảm đã khóa ở trigger
drop policy if exists "profiles_update_self" on public.profiles;
create policy "profiles_update_self"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()) and account_status <> 'suspended')
  with check (id = (select auth.uid()) and account_status <> 'suspended');

drop policy if exists "profiles_update_admin" on public.profiles;
create policy "profiles_update_admin"
  on public.profiles for update
  to authenticated
  using ((select private.is_active_admin()))
  with check ((select private.is_active_admin()));

-- 5.2. SUBJECTS (Công khai đọc; chỉ Admin thêm/sửa/xóa)
drop policy if exists "subjects_select_public" on public.subjects;
create policy "subjects_select_public"
  on public.subjects for select
  to anon, authenticated
  using (true);

drop policy if exists "subjects_admin_insert" on public.subjects;
create policy "subjects_admin_insert"
  on public.subjects for insert
  to authenticated
  with check ((select private.is_active_admin()));

drop policy if exists "subjects_admin_update" on public.subjects;
create policy "subjects_admin_update"
  on public.subjects for update
  to authenticated
  using ((select private.is_active_admin()))
  with check ((select private.is_active_admin()));

drop policy if exists "subjects_admin_delete" on public.subjects;
create policy "subjects_admin_delete"
  on public.subjects for delete
  to authenticated
  using ((select private.is_active_admin()));

-- 5.3. CHAPTERS (Tách riêng anon để tuyệt đối không gọi hàm trong schema private)
drop policy if exists "chapters_select_anon" on public.chapters;
create policy "chapters_select_anon"
  on public.chapters for select
  to anon
  using (is_archived = false);

drop policy if exists "chapters_select_authenticated" on public.chapters;
create policy "chapters_select_authenticated"
  on public.chapters for select
  to authenticated
  using (
    is_archived = false
    or (select private.is_active_admin())
  );

drop policy if exists "chapters_admin_insert" on public.chapters;
create policy "chapters_admin_insert"
  on public.chapters for insert
  to authenticated
  with check ((select private.is_active_admin()));

drop policy if exists "chapters_admin_update" on public.chapters;
create policy "chapters_admin_update"
  on public.chapters for update
  to authenticated
  using ((select private.is_active_admin()))
  with check ((select private.is_active_admin()));

drop policy if exists "chapters_admin_delete" on public.chapters;
create policy "chapters_admin_delete"
  on public.chapters for delete
  to authenticated
  using ((select private.is_active_admin()));

-- 5.4. LESSONS (Tách riêng anon; tự ẩn bài nếu chương cha đã lưu trữ)
drop policy if exists "lessons_select_anon" on public.lessons;
create policy "lessons_select_anon"
  on public.lessons for select
  to anon
  using (
    is_archived = false
    and exists (
      select 1 from public.chapters as c
      where c.id = chapter_id and c.is_archived = false
    )
  );

drop policy if exists "lessons_select_authenticated" on public.lessons;
create policy "lessons_select_authenticated"
  on public.lessons for select
  to authenticated
  using (
    (
      is_archived = false
      and exists (
        select 1 from public.chapters as c
        where c.id = chapter_id and c.is_archived = false
      )
    )
    or (select private.is_active_admin())
  );

drop policy if exists "lessons_admin_insert" on public.lessons;
create policy "lessons_admin_insert"
  on public.lessons for insert
  to authenticated
  with check ((select private.is_active_admin()));

drop policy if exists "lessons_admin_update" on public.lessons;
create policy "lessons_admin_update"
  on public.lessons for update
  to authenticated
  using ((select private.is_active_admin()))
  with check ((select private.is_active_admin()));

drop policy if exists "lessons_admin_delete" on public.lessons;
create policy "lessons_admin_delete"
  on public.lessons for delete
  to authenticated
  using ((select private.is_active_admin()));

-- 5.5. RESOURCES (Công khai chỉ hiện status = 'published' thuộc bài & chương đang mở)
drop policy if exists "resources_select_anon" on public.resources;
create policy "resources_select_anon"
  on public.resources for select
  to anon
  using (
    status = 'published'
    and exists (
      select 1
      from public.lessons as l
      join public.chapters as c on c.id = l.chapter_id
      where l.id = lesson_id
        and l.is_archived = false
        and c.is_archived = false
    )
  );

drop policy if exists "resources_select_authenticated" on public.resources;
create policy "resources_select_authenticated"
  on public.resources for select
  to authenticated
  using (
    (
      status = 'published'
      and exists (
        select 1
        from public.lessons as l
        join public.chapters as c on c.id = l.chapter_id
        where l.id = lesson_id
          and l.is_archived = false
          and c.is_archived = false
      )
    )
    or (select private.is_active_admin())
  );

drop policy if exists "resources_admin_insert" on public.resources;
create policy "resources_admin_insert"
  on public.resources for insert
  to authenticated
  with check ((select private.is_active_admin()));

drop policy if exists "resources_admin_update" on public.resources;
create policy "resources_admin_update"
  on public.resources for update
  to authenticated
  using ((select private.is_active_admin()))
  with check ((select private.is_active_admin()));

drop policy if exists "resources_admin_delete" on public.resources;
create policy "resources_admin_delete"
  on public.resources for delete
  to authenticated
  using ((select private.is_active_admin()));

-- 5.6. RESOURCE_PROGRESS (Chỉ tài khoản đã được Admin duyệt 'active' mới đọc/ghi tiến trình của mình)
drop policy if exists "progress_select_own" on public.resource_progress;
create policy "progress_select_own"
  on public.resource_progress for select
  to authenticated
  using (
    user_id = (select auth.uid())
    and (select private.is_active_member())
  );

drop policy if exists "progress_select_admin" on public.resource_progress;
create policy "progress_select_admin"
  on public.resource_progress for select
  to authenticated
  using ((select private.is_active_admin()));

drop policy if exists "progress_insert_own" on public.resource_progress;
create policy "progress_insert_own"
  on public.resource_progress for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and (select private.is_active_member())
    and exists (
      select 1 from public.resources as r
      where r.id = resource_id and r.status = 'published'
    )
  );

drop policy if exists "progress_update_own" on public.resource_progress;
create policy "progress_update_own"
  on public.resource_progress for update
  to authenticated
  using (
    user_id = (select auth.uid())
    and (select private.is_active_member())
  )
  with check (
    user_id = (select auth.uid())
    and (select private.is_active_member())
    and exists (
      select 1 from public.resources as r
      where r.id = resource_id and r.status = 'published'
    )
  );

drop policy if exists "progress_delete_own" on public.resource_progress;
create policy "progress_delete_own"
  on public.resource_progress for delete
  to authenticated
  using (
    user_id = (select auth.uid())
    and (select private.is_active_member())
  );

-- =====================================================================
-- 6. SUPABASE STORAGE: ẢNH BÌA HỌC LIỆU (CHỈ ADMIN TẢI LÊN)
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'resource-thumbnails',
  'resource-thumbnails',
  true,
  2097152, -- Tối đa 2 MB / ảnh
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "thumbnails_public_read" on storage.objects;
create policy "thumbnails_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'resource-thumbnails');

drop policy if exists "thumbnails_admin_insert" on storage.objects;
create policy "thumbnails_admin_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'resource-thumbnails'
    and (select private.is_active_admin())
  );

drop policy if exists "thumbnails_admin_update" on storage.objects;
create policy "thumbnails_admin_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'resource-thumbnails'
    and (select private.is_active_admin())
  )
  with check (
    bucket_id = 'resource-thumbnails'
    and (select private.is_active_admin())
  );

drop policy if exists "thumbnails_admin_delete" on storage.objects;
create policy "thumbnails_admin_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'resource-thumbnails'
    and (select private.is_active_admin())
  );

-- =====================================================================
-- 7. DỮ LIỆU KHỞI TẠO 4 MÔN HỌC CỐT LÕI
-- =====================================================================
insert into public.subjects (slug, name, description, theme_color, icon, order_index)
values
  ('vat-li', 'Vật lí', 'Mô phỏng thí nghiệm, bài giảng video và trò chơi ôn tập Vật lí THPT.', '#2563EB', 'Atom', 1),
  ('lich-su', 'Lịch sử', 'Truyện tranh lịch sử, phim ngắn AI, dòng thời gian và trò chơi tương tác.', '#D97706', 'Landmark', 2),
  ('tieng-anh', 'Tiếng Anh', 'Ứng dụng luyện từ vựng, ngữ pháp, đọc hiểu và trò chơi giao tiếp.', '#E11D48', 'Languages', 3),
  ('tin-hoc', 'Tin học', 'Mô phỏng thuật toán, game lập trình Python/C++ và bài tập thực hành.', '#059669', 'Cpu', 4)
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  theme_color = excluded.theme_color,
  icon = excluded.icon,
  order_index = excluded.order_index;

-- =====================================================================
-- 8. KÍCH HOẠT TÀI KHOẢN ADMIN ĐẦU TIÊN (CHẠY RIÊNG SAU KHI ĐĂNG NHẬP GOOGLE LẦN ĐẦU)
-- =====================================================================
-- Bỏ dấu "--" ở 5 dòng dưới, thay email thật của bạn rồi bấm Run trong SQL Editor:
--
-- update public.profiles
-- set role = 'admin',
--     account_status = 'active',
--     profile_completed = true
-- where email = 'thay-bang-email-cua-ban@gmail.com';

-- =====================================================================
-- 9. CHECKLIST KIỂM THỬ BẢO MẬT NHANH TRÊN SUPABASE (SAU KHI CHẠY SQL)
-- =====================================================================
-- 1. Khách (anon):
--    - Đọc subjects, chapters, lessons, resources (status = 'published') -> THÀNH CÔNG.
--    - Đọc profiles hoặc resource_progress -> BỊ CHẶN (permission denied).
-- 2. Học sinh mới đăng nhập (account_status = 'pending'):
--    - Tự cập nhật full_name, school_name, class_name, profile_completed = true -> THÀNH CÔNG.
--    - Tự chạy UPDATE profiles SET role = 'admin' hoặc account_status = 'active' -> BỊ CHẶN (trigger báo lỗi).
--    - Ghi vào resource_progress -> BỊ CHẶN (chưa active).
-- 3. Học sinh đã được duyệt (account_status = 'active'):
--    - Xem học liệu -> ghi được in_progress và chuyển sang completed cho chính mình -> THÀNH CÔNG.
--    - Ghi tiến trình với user_id của bạn khác -> BỊ CHẶN.
--    - Thêm/sửa resources -> BỊ CHẶN.
-- 4. Admin (role = 'admin', account_status = 'active'):
--    - Xem toàn bộ danh sách profiles, duyệt pending -> active, tạo chương/bài/học liệu -> THÀNH CÔNG.
--    - Nhập embed_url = 'javascript:alert(1)' -> BỊ CHẶN bởi ràng buộc CHECK HTTPS.
