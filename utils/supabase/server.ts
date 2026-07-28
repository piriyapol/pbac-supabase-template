import { createClient } from '@supabase/supabase-js';
import { headers, cookies } from 'next/headers';
import { decodeJwt } from 'jose';
import { getSupabaseServiceRoleKey } from './service-role';

export async function getSupabaseServerClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseServiceKey = getSupabaseServiceRoleKey();

  let forwardedFor = '';
  let userAgent = '';

  try {
    const headersList = await headers();
    forwardedFor = headersList.get('x-forwarded-for') || '';
    userAgent = headersList.get('user-agent') || '';
  } catch {
    // Ignore context outside Next.js
  }

  let userId = '';
  let userEmail = '';

  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('pbac_template_token')?.value;

    if (token) {
      const payload = decodeJwt(token);
      userId = payload.sub || '';
      userEmail = (payload.email as string) || '';
    }
  } catch {
    // Ignore if cookies aren't available
  }

  return createClient(supabaseUrl, supabaseServiceKey, {
    global: {
      headers: {
        ...(forwardedFor ? { 'x-forwarded-for': forwardedFor } : {}),
        ...(userAgent ? { 'user-agent': userAgent } : {}),
        ...(userId ? { 'x-user-id': userId } : {}),
        ...(userEmail ? { 'x-user-email': userEmail } : {}),
      }
    }
  });
}
