import { createClient } from "@supabase/supabase-js";

const url =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  "https://szaiotcriqcxvgcukocr.supabase.co";
const anonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "sb_publishable_meq_dy3K8CUe-n24tMeXmA_9X9u16L0";

export const supabaseConfig = { url, anonKey };

export function isSupabaseReady() {
  return (
    /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url || "") &&
    Boolean(anonKey) &&
    !anonKey.includes("YOUR_")
  );
}

let browserClient = null;

export function getSupabase() {
  if (!isSupabaseReady()) return null;
  if (browserClient) return browserClient;
  browserClient = createClient(url, anonKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
  return browserClient;
}
