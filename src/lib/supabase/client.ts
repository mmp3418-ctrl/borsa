import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  hasValidSupabaseConfig,
  SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_URL,
} from "@/config/supabase";

let browserClient: SupabaseClient | null = null;

/** Browser-side Supabase client (singleton). Returns null if config is invalid. */
export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (typeof window === "undefined") return null;
  if (!hasValidSupabaseConfig()) return null;
  if (browserClient) return browserClient;

  browserClient = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    realtime: {
      params: { eventsPerSecond: 8 },
    },
  });

  return browserClient;
}
