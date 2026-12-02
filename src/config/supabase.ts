/**
 * Supabase project configuration.
 * Prefer env vars; fallbacks keep local/dev working without a .env file.
 */
export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
  "https://bkchxepmfwyemgfobpjp.supabase.co";

/** Publishable (anon) key — safe for browser use with RLS policies. */
export const SUPABASE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
  "sb_publishable_d3JWjc-jHy3cyC-6kJySWA_igcAIqtU";

export function hasValidSupabaseConfig(
  url: string = SUPABASE_URL,
  key: string = SUPABASE_PUBLISHABLE_KEY,
): boolean {
  return Boolean(url?.trim() && key?.trim() && !url.includes("YOUR_"));
}
