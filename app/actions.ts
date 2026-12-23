'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { CATEGORIES, CONSENT_WORDING, thisYear, type LeftHow, type Status } from '@/lib/labels';

// ---------- public ----------

export async function reportNote(itemId: string) {
  const supabase = await createClient();
  await supabase.rpc('report_note', { p_item: itemId });
}

// ---------- items ----------

export type ItemInput = {
  editId: string | null;
  productId: string | null;
  newProduct: { make: string; model: string; category: string } | null;
  boughtNew: boolean;
  yearBought: string;
  monthBought: string;
  yearMade: string;
  stillHave: boolean;
  leftHow: LeftHow;
  yearLeft: string;
  status: Status;
  yearStopped: string;
  notes: string;
  notesPublic: boolean;
  consent: boolean;
};

const like = (s: string) => s.replace(/[%_\\]/g, '\\$&'); // match text exactly, not as a pattern

const year = (x: string) => {
  const n = parseInt(x, 10);
  return n >= 1950 && n <= thisYear() ? n : null;
};

async function requireUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect('/signin');
  return { supabase, user: data.user };
}

// Returns an error message, or redirects on success.
export async function saveItem(input: ItemInput): Promise<{ error: string }> {
  const { supabase, user } = await requireUser();
  const now = thisYear();

  // 1. Which product?
  let productId = input.productId;
  if (!productId && !input.editId) {
    const np = input.newProduct;
    if (!np) return { error: 'Pick the make and model first.' };
    let make = np.make.trim().replace(/\s+/g, ' ');
    const model = np.model.trim().replace(/\s+/g, ' ');
    const category = np.category;
    if (!make || !model) return { error: 'Add both the make and the model.' };
    if (!(CATEGORIES as readonly string[]).includes(category)) return { error: 'Pick a category.' };
    // Keep one spelling per brand: "ikea" becomes "IKEA" if IKEA is already listed.
    const { data: brand } = await supabase.from('products').select('make').ilike('make', like(make)).limit(1);
    if (brand?.length) make = brand[0].make;
    if (make.length > 60 || model.length > 100 || category.length > 40) return { error: 'That name is too long.' };

    // Already in the list under the same name?
    const { data: same } = await supabase.from('products').select('id').ilike('make', like(make)).ilike('model', like(model)).limit(1);
    if (same?.length) {
      productId = same[0].id;
    } else {
      // Nudge to a specific model: "iPhone" when there are several iPhones isn't enough.
      const { data: family } = await supabase
        .from('products')
        .select('model')
        .ilike('make', like(make))
        .ilike('model', `${like(model)} %`)
        .limit(3);
      if ((family?.length ?? 0) >= 2) {
        return { error: `Which ${model}? Pick the exact model from the list, e.g. ${family!.map((f) => f.model).join(', ')}.` };
      }
      const { data: created, error } = await supabase
        .from('products')
        .insert({ make, model, category, created_by: user.id })
        .select('id')
        .single();
      if (error || !created) return { error: 'Could not add that product. Try a slightly different name.' };
      productId = created.id;
    }
  }

  // 2. Check the years make sense.
  const yearBought = year(input.yearBought);
  if (!yearBought) return { error: `Add the year you got it, between 1950 and ${now}.` };
  const m = parseInt(input.monthBought, 10);
  const monthBought = m >= 1 && m <= 12 ? m : null;
  if (monthBought && yearBought === now && monthBought > new Date().getMonth() + 1) return { error: 'That month hasn’t happened yet.' };
  const yearMade = input.boughtNew ? null : year(input.yearMade);
  if (yearMade && yearMade > yearBought) return { error: 'The year it was made can’t be after the year you got it.' };
  const yearLeft = input.stillHave ? null : year(input.yearLeft);
  if (!input.stillHave && !yearLeft) return { error: 'Add the year it left you.' };
  if (yearLeft && yearLeft < yearBought) return { error: 'It can’t leave you before you got it.' };
  const yearStopped = input.stillHave && input.status === 'no' ? year(input.yearStopped) : null;
  if (yearStopped && yearStopped < yearBought) return { error: 'It can’t stop before you got it.' };
  if (!['yes', 'kind_of', 'no'].includes(input.status)) return { error: 'Pick whether it still works.' };

  const row = {
    bought_new: input.boughtNew,
    year_bought: yearBought,
    month_bought: monthBought,
    year_made: yearMade,
    still_have: input.stillHave,
    left_how: input.stillHave ? null : input.leftHow,
    year_left: yearLeft,
    year_stopped: yearStopped,
    notes: input.notes.trim().slice(0, 2000),
    notes_public: input.notesPublic,
  };

  // 3. The yearly email: only if they ticked the box.
  if (input.consent) {
    await supabase
      .from('profiles')
      .update({ yearly_email: true, consent_at: new Date().toISOString(), consent_wording: CONSENT_WORDING })
      .eq('id', user.id);
  }

  // 4. Save. Each status change adds a new answer to the item's history.
  if (input.editId) {
    const { data: before } = await supabase.from('item_facts').select('status, still_have').eq('id', input.editId).single();
    if (!before) return { error: 'That item is no longer in your list.' };
    const { error } = await supabase.from('items').update(row).eq('id', input.editId);
    if (error) return { error: 'Could not save. Check the years and try again.' };
    const left = before.still_have && !input.stillHave;
    if (left || before.status !== input.status) {
      await supabase.from('check_ins').insert({ item_id: input.editId, status: input.status, source: left ? 'left' : 'edited' });
    }
    revalidatePath('/', 'layout');
    redirect(`/item/${input.editId}`);
  }

  const { data: item, error } = await supabase
    .from('items')
    .insert({ ...row, product_id: productId })
    .select('id')
    .single();
  if (error || !item) return { error: 'Could not save. Check the years and try again.' };
  await supabase.from('check_ins').insert({ item_id: item.id, status: input.status, source: input.stillHave ? 'added' : 'left' });
  revalidatePath('/', 'layout');
  redirect(`/my-stuff?logged=${item.id}`);
}

export async function deleteItem(id: string) {
  const { supabase } = await requireUser();
  await supabase.from('items').delete().eq('id', id);
  revalidatePath('/', 'layout');
  redirect('/my-stuff');
}

// ---------- settings ----------

export async function setYearlyEmail(on: boolean) {
  const { supabase, user } = await requireUser();
  await supabase
    .from('profiles')
    .update(
      on
        ? { yearly_email: true, consent_at: new Date().toISOString(), consent_wording: CONSENT_WORDING }
        : { yearly_email: false },
    )
    .eq('id', user.id);
  revalidatePath('/', 'layout');
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath('/', 'layout');
  redirect('/');
}

export async function deleteAccount() {
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc('delete_my_account');
  if (error) return { error: 'Could not delete your account. Please try again.' };
  await supabase.auth.signOut();
  revalidatePath('/', 'layout');
  redirect('/');
}
