import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getBackendEnvConfig } from './supabaseConfig';

let singletonClient: SupabaseClient | null = null;

/**
 * Cliente Supabase centralizado y único (singleton).
 * Utiliza exclusivamente variables públicas (`VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`).
 * Nunca crea clientes duplicados ni utiliza claves privadas (`service_role`).
 */
export function getSupabaseClient(): SupabaseClient | null {
  if (singletonClient) return singletonClient;

  const config = getBackendEnvConfig();
  if (!config.isConfigured || !config.url || !config.publishableKey) {
    return null;
  }

  singletonClient = createClient(config.url, config.publishableKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });

  return singletonClient;
}
