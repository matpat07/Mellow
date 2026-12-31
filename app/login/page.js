'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import LoginModal from '@/components/LoginModal';
import { supabase } from '@/lib/supabaseClient';
import styles from '@/components/AppShell.module.css';

export default function LoginPage() {
  const router = useRouter();

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) console.error('Unable to verify login state.', error);
      if (active && data?.session) router.replace('/home');
    }).catch((error) => console.error('Unable to verify login state.', error));
    return () => { active = false; };
  }, [router]);

  return (
    <main className={`${styles.doodlePage} flex items-center justify-center px-4 py-10 text-app-ink`}>
      <div className="absolute left-4 top-4">
        <Link href="/" aria-label="Back to welcome" className="flex h-10 w-10 items-center justify-center rounded-full border border-app-border bg-app-surface text-app-muted">
          <ArrowLeft size={20} />
        </Link>
      </div>
      <section className="w-full rounded-[2rem] border border-app-border bg-app-surface/90 p-6 text-center shadow-xl">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-soft-lavender/60 text-2xl">◡</div>
        <h1 className="text-2xl font-extrabold text-deep-violet">A little more Mellow</h1>
        <p className="mt-1 text-sm text-app-muted">Sign in to your account</p>
      </section>
      <LoginModal
        isOpen
        onClose={() => router.replace('/home')}
        onSuccess={() => router.replace('/home')}
      />
    </main>
  );
}
