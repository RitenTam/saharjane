import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const env = import.meta.env as ImportMetaEnv & Record<string, string | undefined>;
let supabaseClient: SupabaseClient | null = null;

export function isSupabaseConfigured() {
  const supabaseUrl = env["VITE_SUPABASE_URL"] ?? globalThis.process?.env?.["VITE_SUPABASE_URL"];
  const supabaseAnonKey =
    env["VITE_SUPABASE_ANON_KEY"] ?? globalThis.process?.env?.["VITE_SUPABASE_ANON_KEY"];
  return Boolean(supabaseUrl && supabaseAnonKey);
}

function getSupabaseClient() {
  if (supabaseClient) return supabaseClient;

  const supabaseUrl = env["VITE_SUPABASE_URL"] ?? globalThis.process?.env?.["VITE_SUPABASE_URL"];
  const supabaseAnonKey =
    env["VITE_SUPABASE_ANON_KEY"] ?? globalThis.process?.env?.["VITE_SUPABASE_ANON_KEY"];

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Missing Supabase environment variables.");
  }

  supabaseClient = createClient(supabaseUrl, supabaseAnonKey);
  return supabaseClient;
}

export const supabase = new Proxy({} as SupabaseClient, {
  get(_target, property) {
    if (!isSupabaseConfigured()) {
      throw new Error("Missing Supabase environment variables.");
    }
    const client = getSupabaseClient();
    const value = client[property as keyof SupabaseClient];
    return typeof value === "function" ? value.bind(client) : value;
  },
}) as SupabaseClient;
