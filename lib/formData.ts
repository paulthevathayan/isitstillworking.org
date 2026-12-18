import type { SupabaseClient } from '@supabase/supabase-js';

// Brands and categories already in the products list, for the add form.
export async function makesAndCategories(supabase: SupabaseClient) {
  const { data } = await supabase.from('products').select('make, category').limit(10000);
  const makes = [...new Set((data ?? []).map((r) => r.make as string))].sort((a, b) => a.localeCompare(b));
  const categories = [...new Set((data ?? []).map((r) => r.category as string))].sort();
  return { makes, categories };
}
