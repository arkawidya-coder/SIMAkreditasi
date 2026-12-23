-- ============================================================================
-- SIM Akreditasi LAM INFOKOM — Supabase PostgreSQL Initial Schema & RLS
-- ============================================================================
-- Jalankan file ini di Supabase Dashboard -> SQL Editor (atau via Supabase CLI).
-- Mencakup:
--   1. Tabel utama (users, app_users, instruments, criteria, requirements,
--      documents, audit_logs, workspace_meta)
--   2. Indeks performa & integritas relasi
--   3. Fungsi helper RBAC & Row-Level Security (RLS) pada seluruh tabel
--   4. Trigger imutabilitas audit_logs & penguncian dokumen Tervalidasi
--   5. Konfigurasi private bucket Supabase Storage ('akreditasi-docs') + RLS
-- ============================================================================

-- 1. TABEL UTAMA
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.users (
  id SERIAL PRIMARY KEY,
  uid TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  display_name TEXT NOT NULL,
  initials TEXT NOT NULL,
  unit TEXT NOT NULL DEFAULT 'Program Studi Teknik Informatika',
  role TEXT NOT NULL DEFAULT 'Viewer/Pimpinan'
    CHECK (role IN ('Super Admin', 'Admin Prodi', 'Tim Akreditasi', 'Dosen/Staff', 'Viewer/Pimpinan')),
  status TEXT NOT NULL DEFAULT 'Aktif'
    CHECK (status IN ('Aktif', 'Nonaktif')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.app_users (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  unit TEXT NOT NULL,
  role TEXT NOT NULL
    CHECK (role IN ('Super Admin', 'Admin Prodi', 'Tim Akreditasi', 'Dosen/Staff', 'Viewer/Pimpinan')),
  status TEXT NOT NULL DEFAULT 'Aktif'
    CHECK (status IN ('Aktif', 'Nonaktif')),
  owner_uid TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.instruments (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  year TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Aktif'
    CHECK (status IN ('Aktif', 'Arsip')),
  description TEXT NOT NULL,
  owner_uid TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.criteria (
  id TEXT PRIMARY KEY,
  instrument_id TEXT NOT NULL REFERENCES public.instruments(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  order_num INTEGER NOT NULL DEFAULT 1,
  owner_uid TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.requirements (
  id TEXT PRIMARY KEY,
  instrument_id TEXT NOT NULL REFERENCES public.instruments(id) ON DELETE CASCADE,
  criterion_id TEXT NOT NULL REFERENCES public.criteria(id) ON DELETE CASCADE,
  criterion_code TEXT NOT NULL,
  indicator_code TEXT NOT NULL,
  indicator_title TEXT NOT NULL,
  title TEXT NOT NULL,
  mandatory TEXT NOT NULL DEFAULT 'Wajib'
    CHECK (mandatory IN ('Wajib', 'Opsional')),
  period TEXT NOT NULL,
  pic_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Belum Tersedia'
    CHECK (status IN ('Belum Tersedia', 'Menunggu Pemeriksaan', 'Perlu Revisi', 'Lulus Pemeriksaan Awal', 'Tervalidasi')),
  owner_uid TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.documents (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL CHECK (file_type IN ('PDF', 'DOCX', 'XLSX')),
  file_size_kb INTEGER NOT NULL DEFAULT 100,
  storage_bucket TEXT NOT NULL DEFAULT 'akreditasi-docs',
  storage_path TEXT NOT NULL DEFAULT '',
  instrument_id TEXT NOT NULL REFERENCES public.instruments(id) ON DELETE CASCADE,
  criterion_id TEXT NOT NULL REFERENCES public.criteria(id) ON DELETE CASCADE,
  criterion_code TEXT NOT NULL,
  indicator_code TEXT NOT NULL,
  requirement_id TEXT NOT NULL REFERENCES public.requirements(id) ON DELETE RESTRICT,
  period TEXT NOT NULL,
  pic_name TEXT NOT NULL,
  keywords TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Menunggu Pemeriksaan'
    CHECK (status IN ('Belum Tersedia', 'Menunggu Pemeriksaan', 'Perlu Revisi', 'Lulus Pemeriksaan Awal', 'Tervalidasi')),
  is_locked BOOLEAN NOT NULL DEFAULT FALSE,
  initial_reviewer_name TEXT NOT NULL DEFAULT '',
  initial_review_note TEXT NOT NULL DEFAULT '',
  initial_reviewed_at TEXT NOT NULL DEFAULT '',
  final_validator_name TEXT NOT NULL DEFAULT '',
  final_validation_note TEXT NOT NULL DEFAULT '',
  final_validated_at TEXT NOT NULL DEFAULT '',
  uploaded_by_uid TEXT NOT NULL,
  uploaded_by_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id TEXT PRIMARY KEY,
  actor_uid TEXT NOT NULL,
  actor_name TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action_type TEXT NOT NULL,
  target_name TEXT NOT NULL,
  description TEXT NOT NULL,
  date_str TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.workspace_meta (
  key TEXT PRIMARY KEY,
  seeded BOOLEAN NOT NULL DEFAULT FALSE,
  seeded_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. INDEKS
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_criteria_instrument ON public.criteria(instrument_id, order_num);
CREATE INDEX IF NOT EXISTS idx_requirements_criterion ON public.requirements(criterion_id, indicator_code);
CREATE INDEX IF NOT EXISTS idx_requirements_period ON public.requirements(period);
CREATE INDEX IF NOT EXISTS idx_documents_requirement ON public.documents(requirement_id);
CREATE INDEX IF NOT EXISTS idx_documents_status_period ON public.documents(status, period);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);

-- 3. FUNGSI HELPER RBAC (SECURITY DEFINER agar bebas rekursi RLS)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_app_role()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role
  FROM public.users
  WHERE uid = auth.uid()::text
    AND status = 'Aktif'
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_active_app_user()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.users
    WHERE uid = auth.uid()::text
      AND status = 'Aktif'
  );
$$;

CREATE OR REPLACE FUNCTION public.current_app_display_name()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT display_name
  FROM public.users
  WHERE uid = auth.uid()::text
  LIMIT 1;
$$;

-- 4. TRIGGER KEAMANAN & INTEGRITAS DATA
-- ----------------------------------------------------------------------------

-- 4a. Audit trail bersifat append-only (tidak boleh diubah/dihapus)
CREATE OR REPLACE FUNCTION public.prevent_audit_log_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Audit trail bersifat permanen dan tidak dapat diubah atau dihapus.';
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_audit_log_mutation ON public.audit_logs;
CREATE TRIGGER trg_prevent_audit_log_mutation
  BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_audit_log_mutation();

-- 4b. Dokumen yang sudah Tervalidasi/terkunci tidak boleh diubah sembarangan
CREATE OR REPLACE FUNCTION public.enforce_document_lock()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.is_locked = TRUE OR OLD.status = 'Tervalidasi' THEN
    RAISE EXCEPTION 'Dokumen berstatus Tervalidasi sudah terkunci dan tidak dapat dimodifikasi.';
  END IF;
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_document_lock ON public.documents;
CREATE TRIGGER trg_enforce_document_lock
  BEFORE UPDATE ON public.documents
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_document_lock();

-- 5. ROW-LEVEL SECURITY (RLS) & GRANT PERMISSIONS
-- ----------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.users, public.app_users, public.documents, public.workspace_meta TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.instruments, public.criteria, public.requirements TO authenticated;
GRANT SELECT, INSERT ON public.audit_logs TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.instruments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.criteria ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_meta ENABLE ROW LEVEL SECURITY;

-- Policy: users
DROP POLICY IF EXISTS "users_select_own_or_admin" ON public.users;
CREATE POLICY "users_select_own_or_admin" ON public.users
  FOR SELECT TO authenticated
  USING (
    uid = auth.uid()::text
    OR public.current_app_role() IN ('Super Admin', 'Admin Prodi')
  );

DROP POLICY IF EXISTS "users_insert_self" ON public.users;
CREATE POLICY "users_insert_self" ON public.users
  FOR INSERT TO authenticated
  WITH CHECK (uid = auth.uid()::text);

DROP POLICY IF EXISTS "users_update_admin" ON public.users;
CREATE POLICY "users_update_admin" ON public.users
  FOR UPDATE TO authenticated
  USING (public.current_app_role() IN ('Super Admin', 'Admin Prodi'))
  WITH CHECK (public.current_app_role() IN ('Super Admin', 'Admin Prodi'));

-- Policy: app_users
DROP POLICY IF EXISTS "app_users_select_admin" ON public.app_users;
CREATE POLICY "app_users_select_admin" ON public.app_users
  FOR SELECT TO authenticated
  USING (public.current_app_role() IN ('Super Admin', 'Admin Prodi'));

DROP POLICY IF EXISTS "app_users_insert_admin" ON public.app_users;
CREATE POLICY "app_users_insert_admin" ON public.app_users
  FOR INSERT TO authenticated
  WITH CHECK (public.current_app_role() IN ('Super Admin', 'Admin Prodi'));

DROP POLICY IF EXISTS "app_users_update_admin" ON public.app_users;
CREATE POLICY "app_users_update_admin" ON public.app_users
  FOR UPDATE TO authenticated
  USING (public.current_app_role() IN ('Super Admin', 'Admin Prodi'))
  WITH CHECK (public.current_app_role() IN ('Super Admin', 'Admin Prodi'));

-- Policy: instruments
DROP POLICY IF EXISTS "instruments_select_active" ON public.instruments;
CREATE POLICY "instruments_select_active" ON public.instruments
  FOR SELECT TO authenticated
  USING (public.is_active_app_user());

DROP POLICY IF EXISTS "instruments_write_admin" ON public.instruments;
CREATE POLICY "instruments_write_admin" ON public.instruments
  FOR ALL TO authenticated
  USING (public.current_app_role() IN ('Super Admin', 'Admin Prodi'))
  WITH CHECK (public.current_app_role() IN ('Super Admin', 'Admin Prodi'));

-- Policy: criteria
DROP POLICY IF EXISTS "criteria_select_active" ON public.criteria;
CREATE POLICY "criteria_select_active" ON public.criteria
  FOR SELECT TO authenticated
  USING (public.is_active_app_user());

DROP POLICY IF EXISTS "criteria_write_admin" ON public.criteria;
CREATE POLICY "criteria_write_admin" ON public.criteria
  FOR ALL TO authenticated
  USING (public.current_app_role() IN ('Super Admin', 'Admin Prodi'))
  WITH CHECK (public.current_app_role() IN ('Super Admin', 'Admin Prodi'));

-- Policy: requirements
DROP POLICY IF EXISTS "requirements_select_active" ON public.requirements;
CREATE POLICY "requirements_select_active" ON public.requirements
  FOR SELECT TO authenticated
  USING (public.is_active_app_user());

DROP POLICY IF EXISTS "requirements_insert_admin" ON public.requirements;
CREATE POLICY "requirements_insert_admin" ON public.requirements
  FOR INSERT TO authenticated
  WITH CHECK (public.current_app_role() IN ('Super Admin', 'Admin Prodi'));

DROP POLICY IF EXISTS "requirements_update_workflow" ON public.requirements;
CREATE POLICY "requirements_update_workflow" ON public.requirements
  FOR UPDATE TO authenticated
  USING (public.current_app_role() IN ('Super Admin', 'Admin Prodi', 'Tim Akreditasi', 'Dosen/Staff'))
  WITH CHECK (public.current_app_role() IN ('Super Admin', 'Admin Prodi', 'Tim Akreditasi', 'Dosen/Staff'));

-- Policy: documents
DROP POLICY IF EXISTS "documents_select_active" ON public.documents;
CREATE POLICY "documents_select_active" ON public.documents
  FOR SELECT TO authenticated
  USING (public.is_active_app_user());

DROP POLICY IF EXISTS "documents_insert_contributors" ON public.documents;
CREATE POLICY "documents_insert_contributors" ON public.documents
  FOR INSERT TO authenticated
  WITH CHECK (
    public.current_app_role() IN ('Super Admin', 'Admin Prodi', 'Tim Akreditasi', 'Dosen/Staff')
    AND uploaded_by_uid = auth.uid()::text
    AND status = 'Menunggu Pemeriksaan'
    AND is_locked = FALSE
  );

DROP POLICY IF EXISTS "documents_update_rbac" ON public.documents;
CREATE POLICY "documents_update_rbac" ON public.documents
  FOR UPDATE TO authenticated
  USING (
    is_locked = FALSE
    AND (
      public.current_app_role() IN ('Super Admin', 'Admin Prodi', 'Tim Akreditasi')
      OR (
        public.current_app_role() = 'Dosen/Staff'
        AND (
          uploaded_by_uid = auth.uid()::text
          OR LOWER(pic_name) = LOWER(COALESCE(public.current_app_display_name(), ''))
        )
      )
    )
  )
  WITH CHECK (
    (
      status IN ('Menunggu Pemeriksaan', 'Perlu Revisi')
      AND public.current_app_role() IN ('Super Admin', 'Admin Prodi', 'Tim Akreditasi', 'Dosen/Staff')
    )
    OR (
      status = 'Lulus Pemeriksaan Awal'
      AND public.current_app_role() IN ('Super Admin', 'Admin Prodi', 'Tim Akreditasi')
    )
    OR (
      status = 'Tervalidasi'
      AND public.current_app_role() IN ('Super Admin', 'Admin Prodi')
    )
  );

-- Policy: audit_logs (hanya baca & tambah, tidak boleh ubah/hapus)
DROP POLICY IF EXISTS "audit_logs_select_active" ON public.audit_logs;
CREATE POLICY "audit_logs_select_active" ON public.audit_logs
  FOR SELECT TO authenticated
  USING (public.is_active_app_user());

DROP POLICY IF EXISTS "audit_logs_insert_active" ON public.audit_logs;
CREATE POLICY "audit_logs_insert_active" ON public.audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_active_app_user()
    AND actor_uid = auth.uid()::text
  );

-- Policy: workspace_meta
DROP POLICY IF EXISTS "workspace_meta_select_active" ON public.workspace_meta;
CREATE POLICY "workspace_meta_select_active" ON public.workspace_meta
  FOR SELECT TO authenticated
  USING (public.is_active_app_user());

DROP POLICY IF EXISTS "workspace_meta_write_admin" ON public.workspace_meta;
CREATE POLICY "workspace_meta_write_admin" ON public.workspace_meta
  FOR ALL TO authenticated
  USING (public.current_app_role() IN ('Super Admin', 'Admin Prodi'))
  WITH CHECK (public.current_app_role() IN ('Super Admin', 'Admin Prodi'));

-- 6. SUPABASE STORAGE BUCKET (PRIVATE) & RLS
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'akreditasi-docs',
  'akreditasi-docs',
  FALSE,
  10485760, -- 10 MB
  ARRAY[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ]
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "akreditasi_docs_select_active" ON storage.objects;
CREATE POLICY "akreditasi_docs_select_active" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'akreditasi-docs'
    AND public.is_active_app_user()
  );

DROP POLICY IF EXISTS "akreditasi_docs_insert_contributors" ON storage.objects;
CREATE POLICY "akreditasi_docs_insert_contributors" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'akreditasi-docs'
    AND public.current_app_role() IN ('Super Admin', 'Admin Prodi', 'Tim Akreditasi', 'Dosen/Staff')
  );
