'use client';
import { createBrowserClient } from '@supabase/ssr';

// Supabase client for code that runs in the browser (search-as-you-type, sign-in form).
export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  return createBrowserClient(url, key);
}
