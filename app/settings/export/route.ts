import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { HOWS, LABEL, shown, type ItemFact } from '@/lib/labels';

// "Download my list": everything you've logged, as a spreadsheet-friendly CSV file.
export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.redirect(new URL('/signin', request.url));
  const { data } = await supabase.from('item_facts').select('*').order('created_at');
  const head = ['Make', 'Model', 'Category', 'Year got', 'Month got', 'Bought', 'Year made', 'Status', 'Age (years)', 'What happened', 'Year left', 'Year stopped', 'Notes', 'Notes shared'];
  const rows = ((data ?? []) as ItemFact[]).map((i) => [
    i.make, i.model, i.category, i.year_bought, i.month_bought ?? '', i.bought_new ? 'new' : 'used', i.year_made ?? '',
    LABEL[shown(i)], i.age_years, i.left_how ? HOWS[i.left_how] : '', i.year_left ?? '', i.year_stopped ?? '',
    i.notes, i.notes_public ? 'yes' : 'no',
  ]);
  const csv = [head, ...rows].map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n');
  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="my-stuff.csv"',
    },
  });
}
