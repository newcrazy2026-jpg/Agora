import { createClient, SupabaseClient } from '@supabase/supabase-js';

export interface ChallengeSessionUser {
  uid: string;
  displayName: string | null;
  photoURL: string | null;
  isAnonymous: boolean;
}

const rawSupabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/^["']|["']$/g, '');
const rawSupabaseAnonKey = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  ''
)
  .trim()
  .replace(/^["']|["']$/g, '');

function isValidSupabaseUrl(url: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const isSafePublicKey = Boolean(rawSupabaseAnonKey && !rawSupabaseAnonKey.startsWith('sb_secret_'));

let initializedClient: SupabaseClient | null = null;
if (isValidSupabaseUrl(rawSupabaseUrl) && isSafePublicKey) {
  try {
    initializedClient = createClient(rawSupabaseUrl, rawSupabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    });
  } catch (err) {
    console.warn('Supabase initialization skipped due to invalid config:', err);
    initializedClient = null;
  }
}

export const supabase: SupabaseClient | null = initializedClient;
export const isSupabaseConfigured: boolean = Boolean(supabase);

let pendingAnonSignIn: Promise<ChallengeSessionUser> | null = null;

function mapSessionUser(user: { id: string; is_anonymous?: boolean }): ChallengeSessionUser {
  return {
    uid: user.id,
    displayName: null,
    photoURL: null,
    isAnonymous: Boolean(user.is_anonymous ?? true),
  };
}

/**
 * Ensures an anonymous Supabase session exists for code-only Challenge Mode.
 * No email, password, or Google Sign-In required.
 */
export async function ensureSupabaseChallengeSession(): Promise<ChallengeSessionUser> {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to connect Challenge Mode.'
    );
  }

  const { data: existing, error: sessionErr } = await supabase.auth.getSession();
  if (!sessionErr && existing?.session?.user) {
    return mapSessionUser(existing.session.user);
  }

  if (pendingAnonSignIn) {
    return pendingAnonSignIn;
  }

  pendingAnonSignIn = (async () => {
    const { data, error } = await supabase.auth.signInAnonymously();
    if (error) {
      const msg = (error.message || '').toLowerCase();
      if (msg.includes('anonymous') && msg.includes('disabled')) {
        throw new Error(
          'Anonymous sign-in is disabled in Supabase. Open Authentication → Sign In / Providers and enable Anonymous Sign-Ins.'
        );
      }
      throw new Error(error.message || 'Unable to start a Challenge Mode session.');
    }
    if (!data?.user) {
      throw new Error('Could not start a Challenge Mode session. Please try again.');
    }
    return mapSessionUser(data.user);
  })().finally(() => {
    pendingAnonSignIn = null;
  });

  return pendingAnonSignIn;
}

export async function getSupabaseSessionUid(): Promise<string | null> {
  if (!supabase) return null;
  try {
    const { data } = await supabase.auth.getSession();
    return data?.session?.user?.id || null;
  } catch {
    return null;
  }
}

export function onSupabaseAuthChange(callback: (uid: string | null) => void): () => void {
  if (!supabase) {
    callback(null);
    return () => {};
  }
  supabase.auth
    .getSession()
    .then(({ data }) => {
      callback(data?.session?.user?.id || null);
    })
    .catch(() => {
      callback(null);
    });
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(session?.user?.id || null);
  });
  return () => {
    data?.subscription?.unsubscribe();
  };
}
