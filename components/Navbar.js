'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import LoginModal from '@/components/LoginModal';
import { supabase } from '@/lib/supabaseClient';

export default function Navbar() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    let isMounted = true;

    supabase.auth.getSession()
      .then(({ data: { session }, error }) => {
        if (error) console.error('Unable to check the current sign-in state.', error);
        if (isMounted) setUser(session?.user ?? null);
      })
      .catch((error) => {
        console.error('Unable to check the current sign-in state.', error);
      });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const email = user?.email ?? '';
  const initials = email.slice(0, 1).toUpperCase() || 'U';

  const handleSignOut = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;

      setAuthError('');
      router.replace('/');
    } catch (error) {
      console.error('Unable to sign out.', error);
      setAuthError(error instanceof Error ? error.message : 'Unable to sign out. Please try again.');
    }
  };

  return (
    <>
      <header className="no-print sticky top-0 z-40 border-b border-toasted-oat/70 bg-warm-cream/95 backdrop-blur">
        <nav
          aria-label="Main navigation"
          className="mx-auto flex min-h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 py-2 sm:px-6"
        >
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-4">
            <Link
              href="/"
              aria-label="Mellow home"
              className="shrink-0 text-2xl font-extrabold tracking-tight text-deep-violet sm:text-[1.7rem]"
            >
              Mellow
            </Link>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-toasted-oat/80 bg-white/70 px-2.5 py-1 text-[0.68rem] font-semibold leading-none text-deep-violet sm:text-xs">
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-3.5 w-3.5 shrink-0">
                <path d="M10 18s6-5.3 6-10a6 6 0 1 0-12 0c0 4.7 6 10 6 10Z" stroke="currentColor" strokeWidth="1.7" />
                <circle cx="10" cy="8" r="2" stroke="currentColor" strokeWidth="1.7" />
              </svg>
              PCCOE Gate 3
            </span>
          </div>

          <button
            type="button"
            onClick={user ? handleSignOut : () => setIsLoginOpen(true)}
            aria-label={user ? `Sign Out${email ? ` (${email})` : ''}` : 'Sign in'}
            title={user ? 'Sign Out' : undefined}
            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-full border border-deep-violet/20 bg-white/70 px-3 text-sm font-semibold text-deep-violet transition hover:bg-soft-lavender/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-violet"
          >
            {user ? (
              <>
                <span aria-hidden="true" className="flex h-7 w-7 items-center justify-center rounded-full bg-soft-lavender text-xs font-bold text-deep-violet">
                  {initials}
                </span>
                <span className="hidden sm:inline">Sign Out</span>
              </>
            ) : (
              'Sign In'
            )}
          </button>
        </nav>
        {authError ? (
          <p role="alert" className="mx-auto max-w-6xl px-4 pb-2 text-right text-xs font-semibold text-charcoal-ink sm:px-6">
            {authError}
          </p>
        ) : null}
      </header>

      <LoginModal
        isOpen={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
        onSuccess={(loggedInUser) => setUser(loggedInUser)}
      />
    </>
  );
}
