import { createClient as createBrowserClient } from "@/utils/supabase/client";
import {
  isSupabaseConfigured,
  supabaseConfig,
} from "@/utils/supabase/config";

export { supabaseConfig };

export function isSupabaseReady() {
  return isSupabaseConfigured();
}

let browserClient = null;

export function getSupabase() {
  if (!isSupabaseConfigured()) return null;
  if (!browserClient) browserClient = createBrowserClient();
  return browserClient;
}

export function getSupabaseAdmin() {
  if (typeof window === "undefined") return null;
  return getSupabase();
}
