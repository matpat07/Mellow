'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import AppNav from '@/components/AppNav';
import LoginModal from '@/components/LoginModal';
import { supabase } from '@/lib/supabaseClient';
import styles from '@/components/AppShell.module.css';

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [error, setError] = useState('');
  const hideNav = pathname === '/' || pathname.startsWith('/admin') || pathname === '/login' || pathname.startsWith('/auth/');
  const initials = (user?.email || 'U').slice(0, 1).toUpperCase();

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (sessionError) console.error('Unable to check the current sign-in state.', sessionError);
      if (active) setUser(data?.session?.user ?? null);
    }).catch((sessionError) => console.error('Unable to check the current sign-in state.', sessionError));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  const signOut = async () => {
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      console.error('Unable to sign out.', signOutError);
      setError(signOutError.message || 'Unable to sign out.');
      return;
    }
    router.replace('/');
  };

  return (
    <>
      {!hideNav ? (
        <>
          <header className="no-print sticky top-0 z-40 bg-app-bg/95 backdrop-blur">
            <nav aria-label="Main navigation" className={`mx-auto flex min-h-14 items-center justify-between gap-2 px-4 ${styles.topBar}`}>
              <div className="flex min-w-0 items-center gap-2">
                <Link href="/home" className="shrink-0 text-xl font-extrabold tracking-tight text-deep-violet">Mellow</Link>
                <span className="rounded-full bg-soft-lavender/55 px-2 py-1 text-[0.62rem] font-bold text-deep-violet">PCCOE Gate 3</span>
              </div>
              <button type="button" onClick={user ? signOut : () => setLoginOpen(true)} aria-label={user ? `Sign out (${user.email})` : 'Sign in'} className="flex min-h-9 shrink-0 items-center gap-2 rounded-full bg-app-surface px-3 text-xs font-bold text-deep-violet">
                {user ? <><span className="flex h-6 w-6 items-center justify-center rounded-full bg-soft-lavender text-[0.65rem]">{initials}</span><span className="hidden min-[380px]:inline">Sign out</span></> : 'Sign in'}
              </button>
            </nav>
          </header>
          {error ? <p role="alert" className="mx-auto max-w-[430px] px-4 pb-2 text-right text-xs font-semibold text-app-muted">{error}</p> : null}
          <AppNav />
          <LoginModal isOpen={loginOpen} onClose={() => setLoginOpen(false)} onSuccess={(loggedInUser) => setUser(loggedInUser)} />
        </>
      ) : null}
    </>
  );
}
