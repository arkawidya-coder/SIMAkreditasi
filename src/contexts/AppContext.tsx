import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  isSupabaseConfigured,
  signInWithEmailPassword,
  signInWithGoogleSupabase,
  signOutSupabase,
  supabase,
} from '../lib/supabase';
import { getLocalSessionUser, localSignIn, localSignOut } from '../lib/localStore';
import {
  fetchCurrentUserProfile,
  fetchWorkspaceData,
  triggerWorkspaceSeed,
} from '../services/apiService';
import { ROLE_PERMISSIONS, type RolePermissions } from '../constants/accreditation';
import type {
  AccreditationDocument,
  AccreditationInstrument,
  AuditLog,
  Criterion,
  DocumentRequirement,
  ManagedStaffUser,
  UserProfile,
  UserRole,
} from '../types';

export interface ToastNotice {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
}

export interface AppContextValue {
  authUser: User | null;
  localUser: UserProfile | null;
  supabaseConfigured: boolean;
  authReady: boolean;
  userProfile: UserProfile | null;
  effectiveRole: UserRole;
  simulatedRole: UserRole | null;
  setSimulatedRole: (role: UserRole | null) => void;
  permissions: RolePermissions;
  isActualAdmin: boolean;
  selectedPeriod: string;
  setSelectedPeriod: (period: string) => void;
  availablePeriods: string[];
  isSeeded: boolean;
  loadingData: boolean;
  seeding: boolean;
  authError: string | null;
  dataError: string | null;
  toast: ToastNotice | null;
  showToast: (type: 'success' | 'error' | 'info', message: string) => void;
  clearToast: () => void;
  instruments: AccreditationInstrument[];
  criteria: Criterion[];
  requirements: DocumentRequirement[];
  documents: AccreditationDocument[];
  auditLogs: AuditLog[];
  staffUsers: ManagedStaffUser[];
  handleSignIn: () => Promise<void>;
  handleEmailSignIn: (email: string, password: string) => Promise<void>;
  handleLocalSignIn: (username: string, password: string) => Promise<void>;
  handleSignOut: () => Promise<void>;
  refreshWorkspace: () => Promise<void>;
  handleSeedDemoData: () => Promise<void>;
}

export const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [localUser, setLocalUser] = useState<UserProfile | null>(() =>
    isSupabaseConfigured ? null : getLocalSessionUser(),
  );
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [simulatedRole, setSimulatedRole] = useState<UserRole | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState<string>('2026');

  const [isSeeded, setIsSeeded] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const [instruments, setInstruments] = useState<AccreditationInstrument[]>([]);
  const [criteria, setCriteria] = useState<Criterion[]>([]);
  const [requirements, setRequirements] = useState<DocumentRequirement[]>([]);
  const [documents, setDocuments] = useState<AccreditationDocument[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [staffUsers, setStaffUsers] = useState<ManagedStaffUser[]>([]);

  const showToast = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    setToast({ id: Date.now(), type, message });
  }, []);

  const clearToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const refreshWorkspace = useCallback(async () => {
    setLoadingData(true);
    setDataError(null);
    try {
      const data = await fetchWorkspaceData();
      setIsSeeded(data.isSeeded);
      setInstruments(data.instruments);
      setCriteria(data.criteria);
      setRequirements(data.requirements);
      setDocuments(data.documents);
      setAuditLogs(data.auditLogs);
      setStaffUsers(data.staffUsers);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memuat data akreditasi.';
      setDataError(msg);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    const existingLocal = isSupabaseConfigured ? null : getLocalSessionUser();
    if (isSupabaseConfigured && getLocalSessionUser()) {
      localSignOut();
    }
    if (existingLocal) {
      setLocalUser(existingLocal);
      setUserProfile(existingLocal);
      refreshWorkspace().finally(() => setAuthReady(true));
      return;
    }

    if (!supabase) {
      setAuthUser(null);
      setUserProfile(null);
      setAuthReady(true);
      return;
    }

    let active = true;

    const syncSession = async (user: User | null) => {
      if (!active) return;
      setAuthUser(user);
      setAuthError(null);

      if (!user) {
        setUserProfile(null);
        setSimulatedRole(null);
        setInstruments([]);
        setCriteria([]);
        setRequirements([]);
        setDocuments([]);
        setAuditLogs([]);
        setStaffUsers([]);
        setIsSeeded(false);
        setAuthReady(true);
        return;
      }

      try {
        const profile = await fetchCurrentUserProfile();
        if (!active) return;
        setUserProfile(profile);
        await refreshWorkspace();
      } catch (err) {
        if (!active) return;
        const msg = err instanceof Error ? err.message : 'Gagal memverifikasi akun.';
        setAuthError(msg);
      } finally {
        if (active) setAuthReady(true);
      }
    };

    void supabase.auth.getSession().then(({ data }) => {
      void syncSession(data.session?.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      void syncSession(session?.user ?? null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [refreshWorkspace]);

  const handleSignIn = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithGoogleSupabase();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal masuk dengan akun Google. Pastikan Google OAuth sudah diaktifkan di Supabase.';
      setAuthError(msg);
    }
  }, []);

  const handleEmailSignIn = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    try {
      await signInWithEmailPassword(email, password);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal masuk dengan email dan kata sandi.';
      setAuthError(msg);
    }
  }, []);

  const handleLocalSignIn = useCallback(
    async (username: string, password: string) => {
      setAuthError(null);
      try {
        const profile = localSignIn(username, password);
        setLocalUser(profile);
        setUserProfile(profile);
        await refreshWorkspace();
        setAuthReady(true);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Login lokal gagal.';
        setAuthError(msg);
      }
    },
    [refreshWorkspace],
  );

  const handleSignOut = useCallback(async () => {
    try {
      if (getLocalSessionUser()) {
        localSignOut();
        setLocalUser(null);
        setUserProfile(null);
        setSimulatedRole(null);
        setInstruments([]);
        setCriteria([]);
        setRequirements([]);
        setDocuments([]);
        setAuditLogs([]);
        setStaffUsers([]);
        setIsSeeded(false);
        return;
      }
      await signOutSupabase();
      setAuthUser(null);
      setUserProfile(null);
      setSimulatedRole(null);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Gagal keluar dari sesi aplikasi.',
      );
    }
  }, [showToast]);

  const handleSeedDemoData = useCallback(async () => {
    setSeeding(true);
    try {
      await triggerWorkspaceSeed();
      await refreshWorkspace();
      showToast('success', 'Data contoh akreditasi LAM INFOKOM berhasil dimuat ke PostgreSQL.');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Gagal memuat data contoh akreditasi.',
      );
    } finally {
      setSeeding(false);
    }
  }, [refreshWorkspace, showToast]);

  const isActualAdmin =
    userProfile?.role === 'Super Admin' || userProfile?.role === 'Admin Prodi';

  const effectiveRole: UserRole =
    isActualAdmin && simulatedRole ? simulatedRole : userProfile?.role ?? 'Viewer/Pimpinan';

  const permissions = ROLE_PERMISSIONS[effectiveRole];

  const availablePeriods = useMemo(() => {
    const set = new Set<string>(['2026']);
    for (const r of requirements) if (r.period) set.add(r.period);
    for (const d of documents) if (d.period) set.add(d.period);
    for (const i of instruments) if (i.year) set.add(i.year);
    return Array.from(set).sort((a, b) => Number(b) - Number(a));
  }, [requirements, documents, instruments]);

  const value = useMemo<AppContextValue>(
    () => ({
      authUser,
      localUser,
      supabaseConfigured: isSupabaseConfigured,
      authReady,
      userProfile,
      effectiveRole,
      simulatedRole,
      setSimulatedRole,
      permissions,
      isActualAdmin,
      selectedPeriod,
      setSelectedPeriod,
      availablePeriods,
      isSeeded,
      loadingData,
      seeding,
      authError,
      dataError,
      toast,
      showToast,
      clearToast,
      instruments,
      criteria,
      requirements,
      documents,
      auditLogs,
      staffUsers,
      handleSignIn,
      handleEmailSignIn,
      handleLocalSignIn,
      handleSignOut,
      refreshWorkspace,
      handleSeedDemoData,
    }),
    [
      authUser,
      localUser,
      authReady,
      userProfile,
      effectiveRole,
      simulatedRole,
      permissions,
      isActualAdmin,
      selectedPeriod,
      availablePeriods,
      isSeeded,
      loadingData,
      seeding,
      authError,
      dataError,
      toast,
      showToast,
      clearToast,
      instruments,
      criteria,
      requirements,
      documents,
      auditLogs,
      staffUsers,
      handleSignIn,
      handleEmailSignIn,
      handleLocalSignIn,
      handleSignOut,
      refreshWorkspace,
      handleSeedDemoData,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};
