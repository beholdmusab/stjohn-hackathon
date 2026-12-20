const fallbackUrl = "https://szaiotcriqcxvgcukocr.supabase.co";
const fallbackKey = "sb_publishable_meq_dy3K8CUe-n24tMeXmA_9X9u16L0";

export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || fallbackUrl;

export const supabasePublishableKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  fallbackKey;

export const supabaseConfig = {
  url: supabaseUrl,
  publishableKey: supabasePublishableKey,
  anonKey: supabasePublishableKey,
};

export function isSupabaseConfigured() {
  return (
    /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(supabaseUrl) &&
    Boolean(supabasePublishableKey) &&
    !supabasePublishableKey.includes("YOUR_")
  );
}
