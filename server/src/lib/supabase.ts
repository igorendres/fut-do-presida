// Cliente admin do Supabase: verificação de token (Auth) e upload no Storage.
// Exige SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY no ambiente.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppError } from './errors.js';

let client: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient {
  if (client) {
    return client;
  }

  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new AppError(500, 'Supabase não configurado (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY)');
  }

  client = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}
