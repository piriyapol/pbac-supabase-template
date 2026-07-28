import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { getSupabaseServerClient } from '@/utils/supabase/server';



async function getUsers(request: Request) {
  const supabase = await getSupabaseServerClient();
  const { data, error } = await supabase
    .from('users')
    .select('user_id, username, display_name, email, status, mfa_enabled, last_login_at')
    .order('display_name', { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

export const GET = withAuth(getUsers, "users:Read", "arn:pbac-template:users:list");
