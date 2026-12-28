'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';

export default function AuthCallbackPage() {
  const router = useRouter();

  useEffect(() => {
    const handleCallback = async () => {
      // Supabase automatically exchanges the URL hash/code for a session
      const { data: { session }, error } = await supabase.auth.getSession();

      if (error) {
        console.error('Auth callback error:', error.message);
        router.replace('/?auth=error');
        return;
      }

      if (session) {
        router.replace('/');
      } else {
        // Fallback: listen briefly for the auth state change
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
          (event, newSession) => {
            if (event === 'SIGNED_IN' && newSession) {
              subscription.unsubscribe();
              router.replace('/');
            }
          }
        );

        return () => subscription.unsubscribe();
      }
    };

    handleCallback();
  }, [router]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#FAF6F0] text-[#3B261D] px-4">
      <div className="w-10 h-10 border-4 border-[#953A90]/20 border-t-[#953A90] rounded-full animate-spin mb-4" />
      <p className="text-base font-medium">Signing you into Mellow...</p>
    </div>
  );
}