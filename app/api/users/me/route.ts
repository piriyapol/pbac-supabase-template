import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { getSupabaseServerClient } from '@/utils/supabase/server';



const updateProfileHandler = async (request: Request, context: any, payload: any) => {
  try {
    const supabase = await getSupabaseServerClient();
    const { first_name, last_name, phone } = await request.json();
    const userId = payload.sub;

    if (!first_name || !last_name) {
      return NextResponse.json({ error: 'First name and last name are required' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('users')
      .update({ first_name, last_name, phone })
      .eq('user_id', userId)
      .select('user_id, first_name, last_name, email, phone')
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
