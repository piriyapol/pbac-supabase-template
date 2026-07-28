import { createClient } from '@supabase/supabase-js';

export function getSupabaseBrowserClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  let userId = '';
  let userEmail = '';

  // Extract non-HttpOnly cookies set during login purely for logging context
  if (typeof document !== 'undefined') {
    const getCookie = (name: string) => {
      const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
      return match ? decodeURIComponent(match[2]) : '';
    };
    userId = getCookie('pbac_template_actor_id');
    userEmail = getCookie('pbac_template_actor_email');
  }

  return createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        ...(userId ? { 'x-user-id': userId } : {}),
        ...(userEmail ? { 'x-user-email': userEmail } : {}),
      }
    }
  });
}
