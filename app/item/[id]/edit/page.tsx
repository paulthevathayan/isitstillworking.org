import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { getUser } from '@/lib/supabase/server';
import ItemForm from '@/components/ItemForm';
import type { ItemFact } from '@/lib/labels';

export const metadata: Metadata = { title: 'Edit item' };

export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await getUser();
  if (!user) redirect('/signin');
  const { data } = await supabase.from('item_facts').select('*').eq('id', id).maybeSingle();
  const it = data as ItemFact | null;
  if (!it) notFound();
  const s = (n: number | null) => (n == null ? '' : String(n));
  return (
    <ItemForm
      editId={it.id}
      product={{ id: it.product_id, make: it.make, model: it.model }}
      makes={[]}
      showConsent={false}
      initial={{
        boughtNew: it.bought_new,
        yearBought: s(it.year_bought),
        monthBought: s(it.month_bought),
        yearMade: s(it.year_made),
        stillHave: it.still_have,
        leftHow: it.left_how ?? 'sold',
        yearLeft: s(it.year_left),
        status: it.status,
        yearStopped: s(it.year_stopped),
        notes: it.notes,
        notesPublic: it.notes_public,
      }}
    />
  );
}
