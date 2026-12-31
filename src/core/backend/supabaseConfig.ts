/**
 * Configuración pública segura para el backend remoto (Supabase).
 *
 * SEGURIDAD:
 * - Solo lee variables públicas `VITE_*` (URL del proyecto y clave publishable/anon).
 * - Nunca almacena ni expone `service_role` ni secretos privados en el frontend.
 */
export interface BackendEnvConfig {
  provider: 'supabase';
  url: string | null;
  publishableKey: string | null;
  isConfigured: boolean;
}

export function getBackendEnvConfig(): BackendEnvConfig {
  const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || null;
  const publishableKey =
    (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() || null;

  return {
    provider: 'supabase',
    url,
    publishableKey,
    isConfigured: Boolean(url && publishableKey),
  };
}
