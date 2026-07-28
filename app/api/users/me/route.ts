import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { getSupabaseServerClient } from '@/utils/supabase/server';



const updateProfileHandler = async (request: Request, context: any, payload: any) => {
  try {
    const supabase = await getSupabaseServerClient();
    const { display_name, given_name, family_name, phone_number, job_title, timezone, locale } = await request.json();
    const userId = payload.sub;

    if (!display_name || !given_name || !family_name) {
      return NextResponse.json({ error: 'Display name, given name, and family name are required' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('users')
      .update({
        display_name,
        given_name,
        family_name,
        phone_number,
        job_title,
        timezone,
        locale,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', userId)
      .select('user_id, display_name, given_name, family_name, email, phone_number, job_title, timezone, locale, status')
      .single();

    if (error) {
      console.error('Update profile error:', error);
      return NextResponse.json({ error: 'Database error' }, { status: 500 });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error('Update profile generic error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
};

export const PUT = withAuth(updateProfileHandler);
