import type { SupabaseClient } from '@supabase/supabase-js';

// Brands already in the products list, suggested as you type on the add form.
export async function listMakes(supabase: SupabaseClient) {
  const { data } = await supabase.from('products').select('make').limit(10000);
  return [...new Set((data ?? []).map((r) => r.make as string))].sort((a, b) => a.localeCompare(b));
}
