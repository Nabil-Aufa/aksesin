import { createClient } from "@supabase/supabase-js";

// Melewati hak akses baris. Hanya untuk operasi server yang tidak boleh dilakukan pengguna langsung.
export function createAdminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
