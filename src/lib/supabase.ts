import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const rawAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

function validateSupabaseEnv(url: string, anonKey: string): string | null {
  if (!url || !anonKey) {
    return 'Supabase environment variables are missing. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file (see .env.example).';
  }
  try {
    const parsed = new URL(url);
    const isLocalhost = parsed.hostname === 'localhost'
      || parsed.hostname === '127.0.0.1'
      || parsed.hostname === '[::1]';
    if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && isLocalhost)) {
      return 'VITE_SUPABASE_URL must use HTTPS. HTTP is allowed only for localhost development (localhost, 127.0.0.1, or [::1]).';
    }
  } catch {
    return 'VITE_SUPABASE_URL is not a valid URL. Check your .env file (see .env.example).';
  }
  return null;
}

export const supabaseConfigError: string | null = validateSupabaseEnv(rawUrl, rawAnonKey);
export const isSupabaseConfigured: boolean = supabaseConfigError === null;

if (supabaseConfigError) {
  console.error(supabaseConfigError);
}

export const supabase: SupabaseClient = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : new Proxy({} as SupabaseClient, {
      get() {
        throw new Error(supabaseConfigError ?? 'Supabase is not configured.');
      },
    });
