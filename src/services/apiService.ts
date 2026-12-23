import {
  LAM_INFOKOM_21_CRITERIA,
  LAM_INFOKOM_21_INSTRUMENT,
  LAM_INFOKOM_21_REQUIREMENTS,
} from '../data/lamInfokom21';
import {
  getLocalSessionUser,
  isLocalSessionActive,
  localCreateCriterion,
  localCreateInstrument,
  localCreateRequirement,
  localCreateStaff,
  localFinalValidation,
  localGetWorkspace,
  localInitialReview,
  localResubmitDocument,
  localSeedWorkspace,
  localUpdateDocumentMetadata,
  localUpdateInstrument,
  localUpdateRequirement,
  localUpdateStaff,
  localUploadDocument,
} from '../lib/localStore';
import {
  getSignedDocumentUrl,
  requireSupabase,
  STORAGE_BUCKET,
  uploadFileToStorage,
} from '../lib/supabase';
import type {
  AccountStatus,
  AccreditationDocument,
  AccreditationInstrument,
  AuditActionType,
  AuditLog,
  Criterion,
  DocumentRequirement,
  FileType,
  InstrumentStatus,
  ManagedStaffUser,
  MandatoryType,
  UserProfile,
  UserRole,
} from '../types';

export interface WorkspaceResponse {
  isSeeded: boolean;
  instruments: AccreditationInstrument[];
  criteria: Criterion[];
  requirements: DocumentRequirement[];
  documents: AccreditationDocument[];
  auditLogs: AuditLog[];
  staffUsers: ManagedStaffUser[];
}

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`;
}

function getTodayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatWibNow(): string {
  const now = new Date();
  const datePart = now.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timePart = now.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `${datePart} · ${timePart} WIB`;
}

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'US';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function mapUserRow(row: Record<string, unknown>): UserProfile {
  return {
    id: Number(row.id ?? 0),
    uid: String(row.uid ?? ''),
    email: String(row.email ?? ''),
    displayName: String(row.display_name ?? ''),
    initials: String(row.initials ?? 'US'),
    unit: String(row.unit ?? 'Program Studi Teknik Informatika'),
    role: row.role as UserRole,
    status: (row.status as AccountStatus) ?? 'Aktif',
    createdAt: row.created_at as string | undefined,
    updatedAt: row.updated_at as string | undefined,
  };
}

function mapStaffRow(row: Record<string, unknown>): ManagedStaffUser {
  return {
    id: String(row.id ?? ''),
    fullName: String(row.full_name ?? ''),
    email: String(row.email ?? ''),
    unit: String(row.unit ?? ''),
    role: row.role as UserRole,
    status: (row.status as AccountStatus) ?? 'Aktif',
    ownerUid: String(row.owner_uid ?? ''),
    createdAt: row.created_at as string | undefined,
    updatedAt: row.updated_at as string | undefined,
  };
}

function mapInstrumentRow(row: Record<string, unknown>): AccreditationInstrument {
  return {
    id: String(row.id ?? ''),
    code: String(row.code ?? ''),
    name: String(row.name ?? ''),
    year: String(row.year ?? ''),
    status: (row.status as InstrumentStatus) ?? 'Aktif',
    description: String(row.description ?? ''),
    ownerUid: String(row.owner_uid ?? ''),
    createdAt: row.created_at as string | undefined,
    updatedAt: row.updated_at as string | undefined,
  };
}

function mapCriterionRow(row: Record<string, unknown>): Criterion {
  return {
    id: String(row.id ?? ''),
    instrumentId: String(row.instrument_id ?? ''),
    code: String(row.code ?? ''),
    name: String(row.name ?? ''),
    order: Number(row.order_num ?? 1),
    ownerUid: String(row.owner_uid ?? ''),
    createdAt: row.created_at as string | undefined,
    updatedAt: row.updated_at as string | undefined,
  };
}

function mapRequirementRow(row: Record<string, unknown>): DocumentRequirement {
  return {
    id: String(row.id ?? ''),
    instrumentId: String(row.instrument_id ?? ''),
    criterionId: String(row.criterion_id ?? ''),
    criterionCode: String(row.criterion_code ?? ''),
    indicatorCode: String(row.indicator_code ?? ''),
    indicatorTitle: String(row.indicator_title ?? ''),
    title: String(row.title ?? ''),
    mandatory: (row.mandatory as MandatoryType) ?? 'Wajib',
    period: String(row.period ?? ''),
    picName: String(row.pic_name ?? ''),
    status: (row.status as DocumentRequirement['status']) ?? 'Belum Tersedia',
    ownerUid: String(row.owner_uid ?? ''),
    createdAt: row.created_at as string | undefined,
    updatedAt: row.updated_at as string | undefined,
  };
}

function mapDocumentRow(row: Record<string, unknown>): AccreditationDocument {
  return {
    id: String(row.id ?? ''),
    title: String(row.title ?? ''),
    fileName: String(row.file_name ?? ''),
    fileType: (row.file_type as FileType) ?? 'PDF',
    fileSizeKb: Number(row.file_size_kb ?? 0),
    storageBucket: String(row.storage_bucket ?? STORAGE_BUCKET),
    storagePath: String(row.storage_path ?? ''),
    instrumentId: String(row.instrument_id ?? ''),
    criterionId: String(row.criterion_id ?? ''),
    criterionCode: String(row.criterion_code ?? ''),
    indicatorCode: String(row.indicator_code ?? ''),
    requirementId: String(row.requirement_id ?? ''),
    period: String(row.period ?? ''),
    picName: String(row.pic_name ?? ''),
    keywords: String(row.keywords ?? ''),
    notes: String(row.notes ?? ''),
    status: (row.status as AccreditationDocument['status']) ?? 'Menunggu Pemeriksaan',
    isLocked: Boolean(row.is_locked),
    initialReviewerName: String(row.initial_reviewer_name ?? ''),
    initialReviewNote: String(row.initial_review_note ?? ''),
    initialReviewedAt: String(row.initial_reviewed_at ?? ''),
    finalValidatorName: String(row.final_validator_name ?? ''),
    finalValidationNote: String(row.final_validation_note ?? ''),
    finalValidatedAt: String(row.final_validated_at ?? ''),
    uploadedByUid: String(row.uploaded_by_uid ?? ''),
    uploadedByName: String(row.uploaded_by_name ?? ''),
    createdAt: row.created_at as string | undefined,
    updatedAt: row.updated_at as string | undefined,
  };
}

function mapAuditLogRow(row: Record<string, unknown>): AuditLog {
  return {
    id: String(row.id ?? ''),
    actorUid: String(row.actor_uid ?? ''),
    actorName: String(row.actor_name ?? ''),
    actorRole: row.actor_role as UserRole,
    actionType: row.action_type as AuditActionType,
    targetName: String(row.target_name ?? ''),
    description: String(row.description ?? ''),
    dateStr: String(row.date_str ?? ''),
    createdAt: row.created_at as string | undefined,
  };
}

async function appendAuditLog(
  actor: UserProfile,
  actionType: AuditActionType,
  targetName: string,
  description: string,
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('audit_logs').insert({
    id: makeId('AUD'),
    actor_uid: actor.uid,
    actor_name: actor.displayName,
    actor_role: actor.role,
    action_type: actionType,
    target_name: targetName,
    description,
    date_str: getTodayDateStr(),
  });
  if (error) {
    throw new Error(`Gagal mencatat audit trail: ${error.message}`);
  }
}

export async function fetchCurrentUserProfile(): Promise<UserProfile> {
  if (isLocalSessionActive()) {
    const localUser = getLocalSessionUser();
    if (localUser) return localUser;
  }

  const client = requireSupabase();
  const {
    data: { user },
    error: authError,
  } = await client.auth.getUser();

  if (authError || !user) {
    throw new Error(authError?.message || 'Sesi autentikasi tidak valid.');
  }

  const { data: existingRows, error: selectError } = await client
    .from('users')
    .select('*')
    .eq('uid', user.id)
    .limit(1);

  if (selectError) {
    throw new Error(`Gagal memuat profil pengguna: ${selectError.message}`);
  }

  if (existingRows && existingRows.length > 0) {
    const profile = mapUserRow(existingRows[0] as Record<string, unknown>);
    if (profile.status === 'Nonaktif') {
      throw new Error('Akun Anda berstatus Nonaktif. Hubungi Super Admin atau Admin Prodi.');
    }
    return profile;
  }

  // Provision profil baru saat login pertama kali
  const email = (user.email ?? '').trim().toLowerCase();
  const metaName =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined) ||
    email.split('@')[0] ||
    'Pengguna SIM';

  const roleFromMeta = user.user_metadata?.role as UserRole | undefined;
  const displayName = metaName.trim();
  const newUserRow = {
    uid: user.id,
    email,
    display_name: displayName,
    initials: makeInitials(displayName),
    unit: 'Program Studi Teknik Informatika',
    role: roleFromMeta ?? 'Viewer/Pimpinan',
    status: 'Aktif',
  };

  const { data: insertedRows, error: insertError } = await client
    .from('users')
    .insert(newUserRow)
    .select('*')
    .limit(1);

  if (insertError || !insertedRows || insertedRows.length === 0) {
    throw new Error(insertError?.message || 'Gagal membuat profil pengguna baru.');
  }

  return mapUserRow(insertedRows[0] as Record<string, unknown>);
}

export async function fetchWorkspaceData(): Promise<WorkspaceResponse> {
  if (isLocalSessionActive()) {
    return localGetWorkspace();
  }

  const client = requireSupabase();
  const profile = await fetchCurrentUserProfile();
  const canReadStaff = profile.role === 'Super Admin' || profile.role === 'Admin Prodi';

  const [metaRes, instRes, critRes, reqRes, docRes, auditRes, staffRes] = await Promise.all([
    client.from('workspace_meta').select('*').eq('key', 'seed_status').limit(1),
    client
      .from('instruments')
      .select('*')
      .order('year', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(100),
    client
      .from('criteria')
      .select('*')
      .order('order_num', { ascending: true })
      .order('code', { ascending: true })
      .limit(200),
    client
      .from('requirements')
      .select('*')
      .order('criterion_code', { ascending: true })
      .order('indicator_code', { ascending: true })
      .limit(500),
    client.from('documents').select('*').order('updated_at', { ascending: false }).limit(500),
    client.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(300),
    canReadStaff
      ? client.from('app_users').select('*').order('full_name', { ascending: true }).limit(200)
      : Promise.resolve({ data: [], error: null }),
  ]);

  const errors = [
    metaRes.error,
    instRes.error,
    critRes.error,
    reqRes.error,
    docRes.error,
    auditRes.error,
    staffRes.error,
  ].filter(Boolean);

  if (errors.length > 0) {
    throw new Error(errors[0]?.message || 'Gagal memuat data ruang kerja dari Supabase.');
  }

  const metaRows = (metaRes.data ?? []) as Record<string, unknown>[];
  return {
    isSeeded: metaRows.length > 0 && Boolean(metaRows[0].seeded),
    instruments: ((instRes.data ?? []) as Record<string, unknown>[]).map(mapInstrumentRow),
    criteria: ((critRes.data ?? []) as Record<string, unknown>[]).map(mapCriterionRow),
    requirements: ((reqRes.data ?? []) as Record<string, unknown>[]).map(mapRequirementRow),
    documents: ((docRes.data ?? []) as Record<string, unknown>[]).map(mapDocumentRow),
    auditLogs: ((auditRes.data ?? []) as Record<string, unknown>[]).map(mapAuditLogRow),
    staffUsers: ((staffRes.data ?? []) as Record<string, unknown>[]).map(mapStaffRow),
  };
}

export async function triggerWorkspaceSeed(): Promise<void> {
  if (isLocalSessionActive()) {
    localSeedWorkspace();
    return;
  }

  const client = requireSupabase();
  const actor = await fetchCurrentUserProfile();

  const { error: instErr } = await client.from('instruments').upsert(
    {
      id: LAM_INFOKOM_21_INSTRUMENT.id,
      code: LAM_INFOKOM_21_INSTRUMENT.code,
      name: LAM_INFOKOM_21_INSTRUMENT.name,
      year: LAM_INFOKOM_21_INSTRUMENT.year,
      status: LAM_INFOKOM_21_INSTRUMENT.status,
      description: LAM_INFOKOM_21_INSTRUMENT.description,
      owner_uid: actor.uid,
    },
    { onConflict: 'id' },
  );
  if (instErr) throw new Error(instErr.message);

  const { error: critErr } = await client.from('criteria').upsert(
    LAM_INFOKOM_21_CRITERIA.map((c) => ({
      id: c.id,
      instrument_id: c.instrumentId,
      code: c.code,
      name: c.name,
      order_num: c.order,
      owner_uid: actor.uid,
    })),
    { onConflict: 'id' },
  );
  if (critErr) throw new Error(critErr.message);

  const { error: reqErr } = await client.from('requirements').upsert(
    LAM_INFOKOM_21_REQUIREMENTS.map((r) => ({
      id: r.id,
      instrument_id: r.instrumentId,
      criterion_id: r.criterionId,
      criterion_code: r.criterionCode,
      indicator_code: r.indicatorCode,
      indicator_title: r.indicatorTitle,
      title: r.title,
      mandatory: r.mandatory,
      period: r.period,
      pic_name: r.picName,
      status: r.status,
      owner_uid: actor.uid,
    })),
    { onConflict: 'id' },
  );
  if (reqErr) throw new Error(reqErr.message);

  const { error: metaErr } = await client.from('workspace_meta').upsert(
    {
      key: 'seed_status',
      seeded: true,
      seeded_by: actor.uid,
    },
    { onConflict: 'key' },
  );
  if (metaErr) throw new Error(metaErr.message);

  await appendAuditLog(
    actor,
    'Kelola Instrumen',
    LAM_INFOKOM_21_INSTRUMENT.code,
    `Memuat instrumen resmi ${LAM_INFOKOM_21_INSTRUMENT.name} (9 kriteria, ${LAM_INFOKOM_21_REQUIREMENTS.length} kebutuhan dokumen).`,
  );
}

export async function createStaffApi(input: {
  fullName: string;
  email: string;
  unit: string;
  role: UserRole;
  password?: string;
}): Promise<void> {
  if (isLocalSessionActive()) {
    localCreateStaff(input);
    return;
  }

  const client = requireSupabase();
  const actor = await fetchCurrentUserProfile();

  const cleanEmail = input.email.trim().toLowerCase();
  const cleanName = input.fullName.trim();
  const cleanUnit = input.unit.trim();

  if (input.password && input.password.trim().length > 0) {
    const { error: rpcError } = await client.rpc('admin_upsert_auth_user', {
      p_email: cleanEmail,
      p_full_name: cleanName,
      p_unit: cleanUnit,
      p_role: input.role,
      p_status: 'Aktif',
      p_password: input.password,
    });
    if (rpcError) throw new Error(rpcError.message);
  }

  const { error } = await client.from('app_users').insert({
    id: makeId('USR'),
    full_name: cleanName,
    email: cleanEmail,
    unit: cleanUnit,
    role: input.role,
    status: 'Aktif',
    owner_uid: actor.uid,
  });
  if (error) throw new Error(error.message);

  await appendAuditLog(
    actor,
    'Kelola Pengguna',
    cleanName,
    `Menambahkan pengguna ${cleanName} (${input.role}) pada unit ${cleanUnit}.`,
  );
}

export async function updateStaffApi(
  staffId: string,
  input: {
    fullName: string;
    email: string;
    unit: string;
    role: UserRole;
    status: AccountStatus;
    password?: string;
  },
): Promise<void> {
  if (isLocalSessionActive()) {
    localUpdateStaff(staffId, input);
    return;
  }

  const client = requireSupabase();
  const actor = await fetchCurrentUserProfile();

  const cleanEmail = input.email.trim().toLowerCase();
  const cleanName = input.fullName.trim();
  const cleanUnit = input.unit.trim();

  const { error: rpcError } = await client.rpc('admin_upsert_auth_user', {
    p_email: cleanEmail,
    p_full_name: cleanName,
    p_unit: cleanUnit,
    p_role: input.role,
    p_status: input.status,
    p_password: input.password ?? '',
  });
  if (rpcError) throw new Error(rpcError.message);

  const { error } = await client
    .from('app_users')
    .update({
      full_name: cleanName,
      email: cleanEmail,
      unit: cleanUnit,
      role: input.role,
      status: input.status,
      updated_at: new Date().toISOString(),
    })
    .eq('id', staffId);

  if (error) throw new Error(error.message);

  await appendAuditLog(
    actor,
    'Kelola Pengguna',
    cleanName,
    `Memperbarui hak akses/status ${cleanName} menjadi ${input.role} (${input.status})${input.password ? ' beserta pembaruan kata sandi' : ''}.`,
  );
}

export async function createInstrumentApi(input: {
  code: string;
  name: string;
  year: string;
  description: string;
}): Promise<void> {
  if (isLocalSessionActive()) {
    localCreateInstrument(input);
    return;
  }

  const client = requireSupabase();
  const actor = await fetchCurrentUserProfile();

  const { error } = await client.from('instruments').insert({
    id: makeId('INST'),
    code: input.code.trim(),
    name: input.name.trim(),
    year: input.year.trim(),
    status: 'Aktif',
    description: input.description.trim(),
    owner_uid: actor.uid,
  });
  if (error) throw new Error(error.message);

  await appendAuditLog(
    actor,
    'Kelola Instrumen',
    input.code.trim(),
    `Menambahkan instrumen akreditasi baru: ${input.name.trim()} (${input.year.trim()}).`,
  );
}

export async function updateInstrumentApi(
  instrumentId: string,
  input: {
    code: string;
    name: string;
    year: string;
    status: InstrumentStatus;
    description: string;
  },
): Promise<void> {
  if (isLocalSessionActive()) {
    localUpdateInstrument(instrumentId, input);
    return;
  }

  const client = requireSupabase();
  const actor = await fetchCurrentUserProfile();

  const { error } = await client
    .from('instruments')
    .update({
      code: input.code.trim(),
      name: input.name.trim(),
      year: input.year.trim(),
      status: input.status,
      description: input.description.trim(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', instrumentId);

  if (error) throw new Error(error.message);

  await appendAuditLog(
    actor,
    'Kelola Instrumen',
    input.code.trim(),
    `Memperbarui instrumen ${input.name.trim()} (${input.status}).`,
  );
}

export async function createCriterionApi(input: {
  instrumentId: string;
  code: string;
  name: string;
  order: number;
}): Promise<void> {
  if (isLocalSessionActive()) {
    localCreateCriterion(input);
    return;
  }

  const client = requireSupabase();
  const actor = await fetchCurrentUserProfile();

  const { error } = await client.from('criteria').insert({
    id: makeId('CRT'),
    instrument_id: input.instrumentId,
    code: input.code.trim(),
    name: input.name.trim(),
    order_num: input.order,
    owner_uid: actor.uid,
  });
  if (error) throw new Error(error.message);

  await appendAuditLog(
    actor,
    'Kelola Instrumen',
    input.code.trim(),
    `Menambahkan kriteria ${input.code.trim()} — ${input.name.trim()}.`,
  );
}

export async function createRequirementApi(input: {
  instrumentId: string;
  criterionId: string;
  criterionCode: string;
  indicatorCode: string;
  indicatorTitle: string;
  title: string;
  mandatory: MandatoryType;
  period: string;
  picName: string;
}): Promise<void> {
  if (isLocalSessionActive()) {
    localCreateRequirement(input);
    return;
  }

  const client = requireSupabase();
  const actor = await fetchCurrentUserProfile();

  const { error } = await client.from('requirements').insert({
    id: makeId('REQ'),
    instrument_id: input.instrumentId,
    criterion_id: input.criterionId,
    criterion_code: input.criterionCode.trim(),
    indicator_code: input.indicatorCode.trim(),
    indicator_title: input.indicatorTitle.trim(),
    title: input.title.trim(),
    mandatory: input.mandatory,
    period: input.period.trim(),
    pic_name: input.picName.trim(),
    status: 'Belum Tersedia',
    owner_uid: actor.uid,
  });
  if (error) throw new Error(error.message);

  await appendAuditLog(
    actor,
    'Kelola Instrumen',
    input.indicatorCode.trim(),
    `Menambahkan kebutuhan dokumen "${input.title.trim()}" untuk indikator ${input.indicatorCode.trim()}.`,
  );
}

export async function updateRequirementApi(
  requirementId: string,
  input: {
    title: string;
    mandatory: MandatoryType;
    period: string;
    picName: string;
    indicatorCode: string;
    indicatorTitle: string;
  },
): Promise<void> {
  if (isLocalSessionActive()) {
    localUpdateRequirement(requirementId, input);
    return;
  }

  const client = requireSupabase();
  const actor = await fetchCurrentUserProfile();

  const { error } = await client
    .from('requirements')
    .update({
      title: input.title.trim(),
      mandatory: input.mandatory,
      period: input.period.trim(),
      pic_name: input.picName.trim(),
      indicator_code: input.indicatorCode.trim(),
      indicator_title: input.indicatorTitle.trim(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', requirementId);

  if (error) throw new Error(error.message);

  await appendAuditLog(
    actor,
    'Pembaruan Metadata',
    input.indicatorCode.trim(),
    `Memperbarui kebutuhan dokumen "${input.title.trim()}" (PIC: ${input.picName.trim()}).`,
  );
}

export async function uploadDocumentApi(input: {
  title: string;
  fileName: string;
  fileType: FileType;
  fileSizeKb: number;
  requirementId: string;
  period: string;
  picName: string;
  keywords: string;
  notes: string;
  file?: File | null;
}): Promise<void> {
  if (isLocalSessionActive()) {
    localUploadDocument(input);
    return;
  }

  const client = requireSupabase();
  const actor = await fetchCurrentUserProfile();

  const { data: reqRows, error: reqFindErr } = await client
    .from('requirements')
    .select('*')
    .eq('id', input.requirementId)
    .limit(1);

  if (reqFindErr || !reqRows || reqRows.length === 0) {
    throw new Error('Kebutuhan dokumen terkait tidak ditemukan.');
  }

  const req = mapRequirementRow(reqRows[0] as Record<string, unknown>);

  let storageBucket = STORAGE_BUCKET;
  let storagePath = '';
  if (input.file) {
    const uploaded = await uploadFileToStorage(
      input.file,
      `${req.criterionCode.replace(/[^a-zA-Z0-9._-]/g, '_')}/${input.period.trim()}`,
    );
    storageBucket = uploaded.bucket;
    storagePath = uploaded.path;
  }

  const { error: insertErr } = await client.from('documents').insert({
    id: makeId('DOC'),
    title: input.title.trim(),
    file_name: input.fileName.trim(),
    file_type: input.fileType,
    file_size_kb: input.fileSizeKb,
    storage_bucket: storageBucket,
    storage_path: storagePath,
    instrument_id: req.instrumentId,
    criterion_id: req.criterionId,
    criterion_code: req.criterionCode,
    indicator_code: req.indicatorCode,
    requirement_id: req.id,
    period: input.period.trim(),
    pic_name: input.picName.trim(),
    keywords: input.keywords.trim(),
    notes: input.notes.trim(),
    status: 'Menunggu Pemeriksaan',
    is_locked: false,
    uploaded_by_uid: actor.uid,
    uploaded_by_name: actor.displayName,
  });

  if (insertErr) throw new Error(insertErr.message);

  const { error: reqUpdateErr } = await client
    .from('requirements')
    .update({
      status: 'Menunggu Pemeriksaan',
      updated_at: new Date().toISOString(),
    })
    .eq('id', req.id);

  if (reqUpdateErr) throw new Error(reqUpdateErr.message);

  await appendAuditLog(
    actor,
    'Unggah Dokumen',
    input.title.trim(),
    `Mengunggah dokumen ${input.fileName.trim()} (${input.fileType}, ${input.fileSizeKb} KB) untuk ${req.criterionCode} · ${req.indicatorCode}.`,
  );
}

export async function updateDocumentMetadataApi(
  docId: string,
  input: { title: string; period: string; keywords: string; notes: string },
): Promise<void> {
  if (isLocalSessionActive()) {
    localUpdateDocumentMetadata(docId, input);
    return;
  }

  const client = requireSupabase();
  const actor = await fetchCurrentUserProfile();

  const { error } = await client
    .from('documents')
    .update({
      title: input.title.trim(),
      period: input.period.trim(),
      keywords: input.keywords.trim(),
      notes: input.notes.trim(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', docId);

  if (error) throw new Error(error.message);

  await appendAuditLog(
    actor,
    'Pembaruan Metadata',
    input.title.trim(),
    `Memperbarui metadata dokumen "${input.title.trim()}" (Periode ${input.period.trim()}).`,
  );
}

export async function submitInitialReviewApi(
  docId: string,
  decision: 'Lulus Pemeriksaan Awal' | 'Perlu Revisi',
  reviewNote: string,
): Promise<void> {
  if (isLocalSessionActive()) {
    localInitialReview(docId, decision, reviewNote);
    return;
  }

  const client = requireSupabase();
  const actor = await fetchCurrentUserProfile();

  const { data: docRows, error: findErr } = await client
    .from('documents')
    .select('*')
    .eq('id', docId)
    .limit(1);

  if (findErr || !docRows || docRows.length === 0) {
    throw new Error('Dokumen tidak ditemukan.');
  }
  const docItem = mapDocumentRow(docRows[0] as Record<string, unknown>);

  const { error: updateErr } = await client
    .from('documents')
    .update({
      status: decision,
      initial_reviewer_name: actor.displayName,
      initial_review_note: reviewNote.trim(),
      initial_reviewed_at: formatWibNow(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', docId);

  if (updateErr) throw new Error(updateErr.message);

  await client
    .from('requirements')
    .update({ status: decision, updated_at: new Date().toISOString() })
    .eq('id', docItem.requirementId);

  await appendAuditLog(
    actor,
    decision === 'Perlu Revisi' ? 'Minta Revisi' : 'Pemeriksaan Awal',
    docItem.title,
    `Pemeriksaan awal "${docItem.title}" -> ${decision}. Catatan: ${reviewNote.trim()}`,
  );
}

export async function submitFinalValidationApi(
  docId: string,
  decision: 'Tervalidasi' | 'Perlu Revisi',
  validationNote: string,
): Promise<void> {
  if (isLocalSessionActive()) {
    localFinalValidation(docId, decision, validationNote);
    return;
  }

  const client = requireSupabase();
  const actor = await fetchCurrentUserProfile();

  const { data: docRows, error: findErr } = await client
    .from('documents')
    .select('*')
    .eq('id', docId)
    .limit(1);

  if (findErr || !docRows || docRows.length === 0) {
    throw new Error('Dokumen tidak ditemukan.');
  }
  const docItem = mapDocumentRow(docRows[0] as Record<string, unknown>);

  const isLocked = decision === 'Tervalidasi';
  const { error: updateErr } = await client
    .from('documents')
    .update({
      status: decision,
      is_locked: isLocked,
      final_validator_name: actor.displayName,
      final_validation_note: validationNote.trim(),
      final_validated_at: formatWibNow(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', docId);

  if (updateErr) throw new Error(updateErr.message);

  await client
    .from('requirements')
    .update({ status: decision, updated_at: new Date().toISOString() })
    .eq('id', docItem.requirementId);

  await appendAuditLog(
    actor,
    decision === 'Perlu Revisi' ? 'Minta Revisi' : 'Validasi Akhir',
    docItem.title,
    `Validasi akhir "${docItem.title}" -> ${decision}${isLocked ? ' (Dokumen dikunci)' : ''}. Catatan: ${validationNote.trim()}`,
  );
}

export async function resubmitDocumentApi(docId: string, notes: string): Promise<void> {
  if (isLocalSessionActive()) {
    localResubmitDocument(docId, notes);
    return;
  }

  const client = requireSupabase();
  const actor = await fetchCurrentUserProfile();

  const { data: docRows, error: findErr } = await client
    .from('documents')
    .select('*')
    .eq('id', docId)
    .limit(1);

  if (findErr || !docRows || docRows.length === 0) {
    throw new Error('Dokumen tidak ditemukan.');
  }
  const docItem = mapDocumentRow(docRows[0] as Record<string, unknown>);

  const { error: updateErr } = await client
    .from('documents')
    .update({
      status: 'Menunggu Pemeriksaan',
      notes: notes.trim(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', docId);

  if (updateErr) throw new Error(updateErr.message);

  await client
    .from('requirements')
    .update({ status: 'Menunggu Pemeriksaan', updated_at: new Date().toISOString() })
    .eq('id', docItem.requirementId);

  await appendAuditLog(
    actor,
    'Unggah Dokumen',
    docItem.title,
    `Mengajukan ulang revisi dokumen "${docItem.title}" ke antrean Pemeriksaan Awal.`,
  );
}

export async function getDocumentDownloadUrlApi(docItem: AccreditationDocument): Promise<string> {
  if (!docItem.storagePath) {
    throw new Error('Berkas fisik belum diunggah ke Supabase Storage untuk dokumen ini.');
  }
  return getSignedDocumentUrl(docItem.storagePath, docItem.storageBucket || STORAGE_BUCKET);
}
