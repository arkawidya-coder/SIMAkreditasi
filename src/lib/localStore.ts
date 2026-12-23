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
import type { WorkspaceResponse } from '../services/apiService';
import {
  LAM_INFOKOM_21_CRITERIA,
  LAM_INFOKOM_21_INSTRUMENT,
  LAM_INFOKOM_21_REQUIREMENTS,
} from '../data/lamInfokom21';

const SESSION_KEY = 'simakreditasi_local_session_v1';
const WORKSPACE_KEY = 'simakreditasi_local_workspace_v3';

interface LocalCredential {
  username: string;
  password: string;
  profile: UserProfile;
}

const LOCAL_ACCOUNTS: LocalCredential[] = [
  {
    username: 'admintif',
    password: 'Tuban@2026',
    profile: {
      id: 1,
      uid: 'local-admintif',
      email: 'admintif@informatika.ac.id',
      displayName: 'Admin Teknik Informatika',
      initials: 'AT',
      unit: 'Program Studi Teknik Informatika',
      role: 'Super Admin',
      status: 'Aktif',
    },
  },
];

interface LocalWorkspaceState extends WorkspaceResponse {
  nextId: number;
}

function emptyWorkspace(): LocalWorkspaceState {
  return {
    isSeeded: false,
    instruments: [],
    criteria: [],
    requirements: [],
    documents: [],
    auditLogs: [],
    staffUsers: [],
    nextId: 100,
  };
}

function loadWorkspace(): LocalWorkspaceState {
  try {
    const raw = window.localStorage.getItem(WORKSPACE_KEY);
    if (!raw) return emptyWorkspace();
    return JSON.parse(raw) as LocalWorkspaceState;
  } catch {
    return emptyWorkspace();
  }
}

function saveWorkspace(state: LocalWorkspaceState): void {
  window.localStorage.setItem(WORKSPACE_KEY, JSON.stringify(state));
}

function nowIso(): string {
  return new Date().toISOString();
}

function formatDateID(): string {
  return new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function appendAudit(
  state: LocalWorkspaceState,
  actor: UserProfile,
  actionType: AuditActionType,
  targetName: string,
  description: string,
): void {
  state.nextId += 1;
  const entry: AuditLog = {
    id: `AUD-${state.nextId}`,
    actorUid: actor.uid,
    actorName: actor.displayName,
    actorRole: actor.role,
    actionType,
    targetName,
    description,
    dateStr: formatDateID(),
    createdAt: nowIso(),
  };
  state.auditLogs.unshift(entry);
}

export function getLocalSessionUser(): UserProfile | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UserProfile;
  } catch {
    return null;
  }
}

export function isLocalSessionActive(): boolean {
  return getLocalSessionUser() !== null;
}

export function localSignIn(usernameInput: string, passwordInput: string): UserProfile {
  const username = usernameInput.trim().toLowerCase();
  const found = LOCAL_ACCOUNTS.find(
    (acc) => acc.username.toLowerCase() === username && acc.password === passwordInput,
  );
  if (!found) {
    throw new Error('Username atau kata sandi lokal tidak sesuai.');
  }
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(found.profile));
  const ws = loadWorkspace();
  appendAudit(
    ws,
    found.profile,
    'Kelola Pengguna',
    found.profile.displayName,
    `Login lokal berhasil sebagai ${found.profile.role} (${found.username}).`,
  );
  saveWorkspace(ws);
  return found.profile;
}

export function localSignOut(): void {
  window.localStorage.removeItem(SESSION_KEY);
}

export function localGetWorkspace(): WorkspaceResponse {
  const raw = window.localStorage.getItem(WORKSPACE_KEY);
  if (!raw && getLocalSessionUser()) {
    localSeedWorkspace();
  }
  const ws = loadWorkspace();
  return {
    isSeeded: ws.isSeeded,
    instruments: ws.instruments,
    criteria: ws.criteria,
    requirements: ws.requirements,
    documents: ws.documents,
    auditLogs: ws.auditLogs,
    staffUsers: ws.staffUsers,
  };
}

export function localSeedWorkspace(): void {
  const actor = getLocalSessionUser();
  if (!actor) throw new Error('Sesi lokal tidak ditemukan.');

  const state: LocalWorkspaceState = {
    isSeeded: true,
    nextId: 200,
    staffUsers: [
      {
        id: 'STF-1',
        fullName: 'Dr. Budi Santoso, M.Kom.',
        email: 'budi.santoso@informatika.ac.id',
        unit: 'Program Studi Teknik Informatika',
        role: 'Admin Prodi',
        status: 'Aktif',
      },
      {
        id: 'STF-2',
        fullName: 'Siti Aminah, M.Cs.',
        email: 'siti.aminah@informatika.ac.id',
        unit: 'Tim Akreditasi Prodi TI',
        role: 'Tim Akreditasi',
        status: 'Aktif',
      },
      {
        id: 'STF-3',
        fullName: 'Ahmad Fauzi, M.T.',
        email: 'ahmad.fauzi@informatika.ac.id',
        unit: 'Dosen Teknik Informatika',
        role: 'Dosen/Staff',
        status: 'Aktif',
      },
    ],
    instruments: [{ ...LAM_INFOKOM_21_INSTRUMENT }],
    criteria: LAM_INFOKOM_21_CRITERIA.map((c) => ({ ...c })),
    requirements: LAM_INFOKOM_21_REQUIREMENTS.map((r) => ({ ...r })),
    documents: [],
    auditLogs: [],
  };

  appendAudit(
    state,
    actor,
    'Kelola Instrumen',
    'IAPS-2.1',
    'Inisialisasi instrumen lengkap IAPS LAM INFOKOM 2.1 (Bagian A, B, C.1–C.6, D) pada mode lokal.',
  );
  saveWorkspace(state);
}

export function localCreateStaff(input: {
  fullName: string;
  email: string;
  unit: string;
  role: UserRole;
}): void {
  const actor = getLocalSessionUser();
  if (!actor) throw new Error('Sesi lokal tidak ditemukan.');
  const ws = loadWorkspace();
  ws.nextId += 1;
  const record: ManagedStaffUser = {
    id: `STF-${ws.nextId}`,
    fullName: input.fullName,
    email: input.email,
    unit: input.unit,
    role: input.role,
    status: 'Aktif',
    createdAt: nowIso(),
  };
  ws.staffUsers.push(record);
  appendAudit(
    ws,
    actor,
    'Kelola Pengguna',
    record.fullName,
    `Menambahkan pengguna baru (${record.role}).`,
  );
  saveWorkspace(ws);
}

export function localUpdateStaff(
  staffId: string,
  input: {
    fullName: string;
    email: string;
    unit: string;
    role: UserRole;
    status: AccountStatus;
  },
): void {
  const actor = getLocalSessionUser();
  if (!actor) throw new Error('Sesi lokal tidak ditemukan.');
  const ws = loadWorkspace();
  const idx = ws.staffUsers.findIndex((s) => s.id === staffId);
  if (idx === -1) throw new Error('Pengguna tidak ditemukan.');
  ws.staffUsers[idx] = { ...ws.staffUsers[idx], ...input, updatedAt: nowIso() };
  appendAudit(
    ws,
    actor,
    'Kelola Pengguna',
    input.fullName,
    `Memperbarui data/peran pengguna menjadi ${input.role} (${input.status}).`,
  );
  saveWorkspace(ws);
}

export function localCreateInstrument(input: {
  code: string;
  name: string;
  year: string;
  description: string;
}): void {
  const actor = getLocalSessionUser();
  if (!actor) throw new Error('Sesi lokal tidak ditemukan.');
  const ws = loadWorkspace();
  ws.nextId += 1;
  const record: AccreditationInstrument = {
    id: `INST-${ws.nextId}`,
    code: input.code,
    name: input.name,
    year: input.year,
    status: 'Aktif',
    description: input.description,
    createdAt: nowIso(),
  };
  ws.instruments.push(record);
  appendAudit(ws, actor, 'Kelola Instrumen', record.code, `Menambahkan instrumen ${record.name}.`);
  saveWorkspace(ws);
}

export function localUpdateInstrument(
  instrumentId: string,
  input: {
    code: string;
    name: string;
    year: string;
    status: InstrumentStatus;
    description: string;
  },
): void {
  const actor = getLocalSessionUser();
  if (!actor) throw new Error('Sesi lokal tidak ditemukan.');
  const ws = loadWorkspace();
  const idx = ws.instruments.findIndex((i) => i.id === instrumentId);
  if (idx === -1) throw new Error('Instrumen tidak ditemukan.');
  ws.instruments[idx] = { ...ws.instruments[idx], ...input, updatedAt: nowIso() };
  appendAudit(ws, actor, 'Kelola Instrumen', input.code, `Memperbarui instrumen ${input.name}.`);
  saveWorkspace(ws);
}

export function localCreateCriterion(input: {
  instrumentId: string;
  code: string;
  name: string;
  order: number;
}): void {
  const actor = getLocalSessionUser();
  if (!actor) throw new Error('Sesi lokal tidak ditemukan.');
  const ws = loadWorkspace();
  ws.nextId += 1;
  const record: Criterion = {
    id: `CRT-${ws.nextId}`,
    instrumentId: input.instrumentId,
    code: input.code,
    name: input.name,
    order: input.order,
    createdAt: nowIso(),
  };
  ws.criteria.push(record);
  appendAudit(ws, actor, 'Kelola Instrumen', record.code, `Menambahkan kriteria ${record.name}.`);
  saveWorkspace(ws);
}

export function localCreateRequirement(input: {
  instrumentId: string;
  criterionId: string;
  criterionCode: string;
  indicatorCode: string;
  indicatorTitle: string;
  title: string;
  mandatory: MandatoryType;
  period: string;
  picName: string;
}): void {
  const actor = getLocalSessionUser();
  if (!actor) throw new Error('Sesi lokal tidak ditemukan.');
  const ws = loadWorkspace();
  ws.nextId += 1;
  const record: DocumentRequirement = {
    id: `REQ-${ws.nextId}`,
    ...input,
    status: 'Belum Tersedia',
    createdAt: nowIso(),
  };
  ws.requirements.push(record);
  appendAudit(
    ws,
    actor,
    'Kelola Instrumen',
    record.indicatorCode,
    `Menambahkan kebutuhan dokumen: ${record.title}.`,
  );
  saveWorkspace(ws);
}

export function localUpdateRequirement(
  requirementId: string,
  input: {
    title: string;
    mandatory: MandatoryType;
    period: string;
    picName: string;
    indicatorCode: string;
    indicatorTitle: string;
  },
): void {
  const actor = getLocalSessionUser();
  if (!actor) throw new Error('Sesi lokal tidak ditemukan.');
  const ws = loadWorkspace();
  const idx = ws.requirements.findIndex((r) => r.id === requirementId);
  if (idx === -1) throw new Error('Kebutuhan dokumen tidak ditemukan.');
  ws.requirements[idx] = { ...ws.requirements[idx], ...input, updatedAt: nowIso() };
  appendAudit(
    ws,
    actor,
    'Kelola Instrumen',
    input.indicatorCode,
    `Memperbarui kebutuhan dokumen: ${input.title}.`,
  );
  saveWorkspace(ws);
}

export function localUploadDocument(input: {
  title: string;
  fileName: string;
  fileType: FileType;
  fileSizeKb: number;
  requirementId: string;
  period: string;
  picName: string;
  keywords: string;
  notes: string;
}): void {
  const actor = getLocalSessionUser();
  if (!actor) throw new Error('Sesi lokal tidak ditemukan.');
  const ws = loadWorkspace();
  const req = ws.requirements.find((r) => r.id === input.requirementId);
  if (!req) throw new Error('Kebutuhan dokumen tidak ditemukan.');
  ws.nextId += 1;
  const doc: AccreditationDocument = {
    id: `DOC-${ws.nextId}`,
    title: input.title,
    fileName: input.fileName,
    fileType: input.fileType,
    fileSizeKb: input.fileSizeKb,
    instrumentId: req.instrumentId,
    criterionId: req.criterionId,
    criterionCode: req.criterionCode,
    indicatorCode: req.indicatorCode,
    requirementId: req.id,
    period: input.period,
    picName: input.picName,
    keywords: input.keywords,
    notes: input.notes,
    status: 'Menunggu Pemeriksaan',
    isLocked: false,
    initialReviewerName: '',
    initialReviewNote: '',
    initialReviewedAt: '',
    finalValidatorName: '',
    finalValidationNote: '',
    finalValidatedAt: '',
    uploadedByUid: actor.uid,
    uploadedByName: actor.displayName,
    createdAt: nowIso(),
  };
  ws.documents.unshift(doc);
  req.status = 'Menunggu Pemeriksaan';
  appendAudit(ws, actor, 'Unggah Dokumen', doc.title, `Mengunggah dokumen ${doc.fileName}.`);
  saveWorkspace(ws);
}

export function localUpdateDocumentMetadata(
  docId: string,
  input: { title: string; period: string; keywords: string; notes: string },
): void {
  const actor = getLocalSessionUser();
  if (!actor) throw new Error('Sesi lokal tidak ditemukan.');
  const ws = loadWorkspace();
  const doc = ws.documents.find((d) => d.id === docId);
  if (!doc) throw new Error('Dokumen tidak ditemukan.');
  if (doc.status === 'Tervalidasi' && doc.isLocked) {
    throw new Error('Dokumen berstatus Tervalidasi dan terkunci tidak dapat diubah.');
  }
  Object.assign(doc, input, { updatedAt: nowIso() });
  appendAudit(ws, actor, 'Pembaruan Metadata', doc.title, 'Memperbarui metadata dokumen.');
  saveWorkspace(ws);
}

export function localInitialReview(
  docId: string,
  decision: 'Lulus Pemeriksaan Awal' | 'Perlu Revisi',
  reviewNote: string,
): void {
  const actor = getLocalSessionUser();
  if (!actor) throw new Error('Sesi lokal tidak ditemukan.');
  const ws = loadWorkspace();
  const doc = ws.documents.find((d) => d.id === docId);
  if (!doc) throw new Error('Dokumen tidak ditemukan.');
  doc.status = decision;
  doc.initialReviewerName = actor.displayName;
  doc.initialReviewNote = reviewNote;
  doc.initialReviewedAt = nowIso();
  const req = ws.requirements.find((r) => r.id === doc.requirementId);
  if (req) req.status = decision;
  appendAudit(
    ws,
    actor,
    decision === 'Perlu Revisi' ? 'Minta Revisi' : 'Pemeriksaan Awal',
    doc.title,
    `Status diubah menjadi ${decision}: ${reviewNote}`,
  );
  saveWorkspace(ws);
}

export function localFinalValidation(
  docId: string,
  decision: 'Tervalidasi' | 'Perlu Revisi',
  validationNote: string,
): void {
  const actor = getLocalSessionUser();
  if (!actor) throw new Error('Sesi lokal tidak ditemukan.');
  const ws = loadWorkspace();
  const doc = ws.documents.find((d) => d.id === docId);
  if (!doc) throw new Error('Dokumen tidak ditemukan.');
  doc.status = decision;
  doc.isLocked = decision === 'Tervalidasi';
  doc.finalValidatorName = actor.displayName;
  doc.finalValidationNote = validationNote;
  doc.finalValidatedAt = nowIso();
  const req = ws.requirements.find((r) => r.id === doc.requirementId);
  if (req) req.status = decision;
  appendAudit(
    ws,
    actor,
    decision === 'Perlu Revisi' ? 'Minta Revisi' : 'Validasi Akhir',
    doc.title,
    `Status diubah menjadi ${decision}: ${validationNote}`,
  );
  saveWorkspace(ws);
}

export function localResubmitDocument(docId: string, notes: string): void {
  const actor = getLocalSessionUser();
  if (!actor) throw new Error('Sesi lokal tidak ditemukan.');
  const ws = loadWorkspace();
  const doc = ws.documents.find((d) => d.id === docId);
  if (!doc) throw new Error('Dokumen tidak ditemukan.');
  doc.status = 'Menunggu Pemeriksaan';
  doc.notes = notes;
  doc.updatedAt = nowIso();
  const req = ws.requirements.find((r) => r.id === doc.requirementId);
  if (req) req.status = 'Menunggu Pemeriksaan';
  appendAudit(ws, actor, 'Unggah Dokumen', doc.title, 'Mengajukan ulang dokumen revisi.');
  saveWorkspace(ws);
}
