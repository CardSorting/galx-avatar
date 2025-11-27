import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next');

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    
    if (!error) {
      // Check if user is new (hasn't created any avatars yet)
      const { data: { user } } = await supabase.auth.getUser();
      
      if (user) {
        // Check if user has created any avatars
        const { count } = await supabase
          .from('avatars')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', user.id);

        // If user has no avatars, they're new - redirect to onboarding
        // Otherwise, use the next param or default to dashboard
        const redirectPath = next || (count === 0 ? '/onboarding' : '/dashboard');
        
        const forwardedHost = request.headers.get('x-forwarded-host');
        const isLocalEnv = process.env.NODE_ENV === 'development';
        
        if (isLocalEnv) {
          return NextResponse.redirect(`${origin}${redirectPath}`);
        } else if (forwardedHost) {
          return NextResponse.redirect(`https://${forwardedHost}${redirectPath}`);
        } else {
          return NextResponse.redirect(`${origin}${redirectPath}`);
        }
      }
    }
  }

  // Return the user to an error page with instructions
  return NextResponse.redirect(`${origin}/login?error=Could not authenticate user`);
}

