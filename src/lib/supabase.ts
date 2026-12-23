import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const DEFAULT_SUPABASE_URL = 'https://uzwqauhpjgwsjpockiqr.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_MFyX0sYbbR_zIimHYXYT8A_A2Bu17vW';

const supabaseUrl =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || DEFAULT_SUPABASE_URL;
const supabaseAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ||
  DEFAULT_SUPABASE_ANON_KEY;

export const STORAGE_BUCKET = 'akreditasi-docs';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function requireSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      'Konfigurasi Supabase belum diisi. Set VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY pada environment variables.',
    );
  }
  return supabase;
}

export async function signInWithEmailPassword(email: string, password: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) {
    throw new Error(error.message || 'Gagal masuk dengan email dan kata sandi.');
  }
}

export async function signInWithGoogleSupabase(): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/dashboard`,
    },
  });
  if (error) {
    throw new Error(error.message || 'Gagal masuk dengan Google OAuth.');
  }
}

export async function signOutSupabase(): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(error.message || 'Gagal keluar dari sesi Supabase.');
  }
}

export async function uploadFileToStorage(
  file: File,
  folderPath: string,
): Promise<{ bucket: string; path: string }> {
  const client = requireSupabase();
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const objectPath = `${folderPath}/${Date.now()}-${safeName}`;

  const { error } = await client.storage.from(STORAGE_BUCKET).upload(objectPath, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type || undefined,
  });

  if (error) {
    throw new Error(`Gagal mengunggah berkas ke Supabase Storage: ${error.message}`);
  }

  return {
    bucket: STORAGE_BUCKET,
    path: objectPath,
  };
}

export async function getSignedDocumentUrl(
  storagePath: string,
  bucket: string = STORAGE_BUCKET,
  expiresInSeconds: number = 120,
): Promise<string> {
  const client = requireSupabase();
  const { data, error } = await client.storage
    .from(bucket || STORAGE_BUCKET)
    .createSignedUrl(storagePath, expiresInSeconds);

  if (error || !data?.signedUrl) {
    throw new Error(error?.message || 'Gagal membuat tautan unduhan aman dari Supabase Storage.');
  }
  return data.signedUrl;
}
