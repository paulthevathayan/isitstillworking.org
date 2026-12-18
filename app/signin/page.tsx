import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getUser } from '@/lib/supabase/server';
import SignInForm from './SignInForm';

export const metadata: Metadata = { title: 'Sign in' };

export default async function SignIn({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  const safeNext = next?.startsWith('/') && !next.startsWith('//') ? next : '/my-stuff';
  const { user } = await getUser();
  if (user) redirect(safeNext);
  return <SignInForm next={safeNext} linkError={!!error} />;
}
