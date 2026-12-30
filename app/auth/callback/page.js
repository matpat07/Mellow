'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';

function getSavedReturnTo() {
  try {
    const returnTo = window.localStorage.getItem('mellow_return_to') || '/';
    window.localStorage.removeItem('mellow_return_to');
    return returnTo.startsWith('/') && !returnTo.startsWith('//') ? returnTo : '/';
  } catch (error) {
    console.error('Unable to read the saved sign-in destination.', error);
    return '/';
  }
}

function clearSavedReturnTo() {
  try {
    window.localStorage.removeItem('mellow_return_to');
  } catch (error) {
    console.error('Unable to clear the saved sign-in destination.', error);
  }
}

export default function AuthCallbackPage() {
  const router = useRouter();

  useEffect(() => {
    let isActive = true;
    let hasRedirected = false;

    const redirectHome = () => {
      if (!isActive || hasRedirected) return;
      hasRedirected = true;
      clearSavedReturnTo();
      router.replace('/');
    };

    const redirectToSavedPage = () => {
      if (!isActive || hasRedirected) return;
      hasRedirected = true;
      router.replace(getSavedReturnTo());
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session) redirectToSavedPage();
    });

    const fallbackTimer = window.setTimeout(redirectHome, 5000);

    supabase.auth.getSession()
      .then(({ data: { session }, error }) => {
        if (error) {
          console.error('Auth callback error:', error.message);
          redirectHome();
        } else if (session) {
          redirectToSavedPage();
        }
      })
      .catch((error) => {
        console.error('Auth callback error:', error);
        redirectHome();
      });

    return () => {
      isActive = false;
      window.clearTimeout(fallbackTimer);
      subscription.unsubscribe();
    };
  }, [router]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-warm-cream px-4 text-deep-violet">
      <div
        role="status"
        aria-label="Signing you into Mellow"
        className="mb-4 h-10 w-10 animate-spin rounded-full border-4 border-deep-violet/20 border-t-deep-violet"
      />
      <p className="text-base font-medium">Signing you into Mellow...</p>
    </div>
  );
}