import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getUser } from '@/lib/supabase/server';
import { makesAndCategories } from '@/lib/formData';
import ItemForm from '@/components/ItemForm';

export const metadata: Metadata = { title: 'Add an item' };

export default async function Add({ searchParams }: { searchParams: Promise<{ product?: string }> }) {
  const { product: slug } = await searchParams;
  const { supabase, user } = await getUser();
  if (!user) redirect(`/signin?next=${encodeURIComponent(slug ? `/add?product=${slug}` : '/add')}`);
  const [{ data: product }, { data: profile }, lists] = await Promise.all([
    slug
      ? supabase.from('products').select('id, make, model').eq('slug', slug).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase.from('profiles').select('yearly_email').eq('id', user.id).maybeSingle(),
    makesAndCategories(supabase),
  ]);
  return (
    <ItemForm
      editId={null}
      product={product}
      makes={lists.makes}
      categories={lists.categories}
      showConsent={!profile?.yearly_email}
    />
  );
}
