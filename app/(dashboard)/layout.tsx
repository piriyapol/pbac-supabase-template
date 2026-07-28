import { LiveClock } from "@/components/LiveClock";
import { Sidebar } from "@/components/Sidebar";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth/jwt";
import { getSupabaseServerClient } from '@/utils/supabase/server';
import { NavbarUserProfile } from "@/components/NavbarUserProfile";
import { redirect } from "next/navigation";
import { isSessionActive } from "@/lib/auth/session";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const token = cookieStore.get('pbac_template_token')?.value;
  
  if (!token) {
    redirect('/login');
  }
  
  let userData = null;
  
  try {
    const payload = await verifyToken(token);
    if (!payload || !payload.sub) {
      redirect('/login');
    }
    
    const supabase = await getSupabaseServerClient();
    const sessionIsActive = await isSessionActive({ supabase, payload, token });

    if (!sessionIsActive) {
      redirect('/login');
    }
    
    // Fetch IAM profile data
    const { data: user } = await supabase
      .from('users')
      .select('user_id, display_name, given_name, family_name, email, phone_number, job_title, timezone, locale, status')
      .eq('user_id', payload.sub)
      .single();
      
    if (user) {
      // Fetch highest role just for display
      const { data: rolesData } = await supabase
        .from('user_roles')
        .select('roles(role_name)')
        .eq('user_id', payload.sub)
        .limit(1);
        
      const role = (rolesData?.[0]?.roles as any)?.role_name || "User";

      userData = {
        id: user.user_id,
        display_name: user.display_name,
        given_name: user.given_name,
        family_name: user.family_name,
        email: user.email,
        phone_number: user.phone_number || "",
        job_title: user.job_title || "",
        timezone: user.timezone,
        locale: user.locale,
        status: user.status,
        role: role
      };
    } else {
      redirect('/login');
    }
  } catch (e) {
    console.error("Token verification failed", e);
    redirect('/login');
  }


  return (
    // กฎเหล็ก: เลย์เอาต์ย่อย ห้ามมี html/body ใช้แค่ div ครอบโครงสร้าง
    <div className="h-screen overflow-hidden flex flex-col md:flex-row bg-slate-50">
      
      {/* 1. แถบเมนูด้านข้าง (Sidebar) */}
      <Sidebar />

      {/* 2. พื้นที่แสดงเนื้อหาหลัก (จะดึง page.tsx มาแสดงตรงนี้) */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Global Top Header */}
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-end px-6 shrink-0 shadow-sm z-10">
          <div className="flex items-center space-x-6">
            <LiveClock />
            
            {/* User Profile */}
            <NavbarUserProfile user={userData} />
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-y-auto relative">
          {children}
        </div>
      </main>
      
    </div>
  );
}
