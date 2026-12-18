import { NextResponse, type NextRequest } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';

// The link in the sign-in email lands here. It works with Supabase's default email
// (which sends ?code=) and with the recommended template in the README (?token_hash=&type=).
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const tokenHash = url.searchParams.get('token_hash');
  const type = url.searchParams.get('type') as EmailOtpType | null;
  const nextParam = url.searchParams.get('next') ?? '/my-stuff';
  const next = nextParam.startsWith('/') && !nextParam.startsWith('//') ? nextParam : '/my-stuff';

  const supabase = await createClient();
  let ok = false;
  if (tokenHash && type) {
    ok = !(await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error;
  } else if (code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  }
  // Send them back to the same address they came in on (so the sign-in cookie applies).
  // (On Vercel the real address is in x-forwarded-host; on your own computer it's the Host header.)
  const forwarded = process.env.VERCEL ? request.headers.get('x-forwarded-host') : null;
  const origin = forwarded
    ? `https://${forwarded}`
    : `${url.protocol}//${request.headers.get('host') ?? url.host}`;
  return NextResponse.redirect(new URL(ok ? next : `/signin?error=link&next=${encodeURIComponent(next)}`, origin));
}
