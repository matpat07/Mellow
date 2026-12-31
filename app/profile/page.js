'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, ClipboardList, LogOut, Mail, MapPin, Phone, Settings, UserRound } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import styles from '@/components/AppShell.module.css';

const ADMIN_EMAILS = ['mellowhealthyfoods@gmail.com', 'maherpatel07@gmail.com', 'jashit81@gmail.com'];

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError) {
        console.error('Unable to load your profile.', sessionError);
        setError('Your profile could not be loaded.');
      }
      setUser(data?.session?.user ?? null);
      setLoading(false);
    }).catch((sessionError) => {
      console.error('Unable to load your profile.', sessionError);
      if (active) {
        setError('Your profile could not be loaded.');
        setLoading(false);
      }
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  const logout = async () => {
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      console.error('Unable to sign out.', signOutError);
      setError(signOutError.message || 'Unable to sign out.');
      return;
    }
    router.replace('/');
  };

  const name = user?.user_metadata?.full_name || user?.user_metadata?.name || 'Mellow member';
  const email = user?.email || 'Not signed in';
  const phone = user?.user_metadata?.phone || user?.phone;

  return (
    <main className={`${styles.doodlePage} px-4 py-7 text-app-ink`}>
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.15em] text-app-muted">Your space</p>
        <h1 className="mt-1 text-3xl font-extrabold text-app-ink">Profile</h1>
        {error ? <p role="alert" className="mt-4 rounded-xl bg-soft-lavender/50 p-3 text-sm font-semibold text-deep-violet">{error}</p> : null}
        <section className="mt-5 rounded-3xl bg-app-card p-5 shadow-sm">
          <div className="flex items-center gap-4 pb-5">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-soft-lavender/70 text-deep-violet">
              <UserRound size={30} />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-app-muted">Welcome,</p>
              <h2 className="truncate text-xl font-extrabold text-app-ink">{loading ? 'Loading…' : name}</h2>
            </div>
          </div>
          <div className="space-y-4 py-5">
            <div className="flex items-center gap-3 text-sm">
              <Mail size={18} className="text-grey-brown" /><span className="break-all font-semibold">{email}</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Phone size={18} className="text-grey-brown" /><span className="font-semibold">{phone || 'Phone not added'}</span>
            </div>
          </div>
          <div className="space-y-4 border-t border-app-border py-5">
            <div className="flex items-center gap-3 text-sm"><MapPin size={18} className="text-grey-brown" /><span><b>PCCOE Gate 3</b><span className="block text-xs text-app-muted">Afternoon Break · near Girls Mess</span></span></div>
          </div>
          <div className="grid gap-2">
            <Link href="/orders" className="flex min-h-12 items-center justify-between rounded-xl bg-soft-lavender/45 px-4 py-3 text-sm font-bold text-deep-violet">
              <span className="flex items-center gap-2"><ClipboardList size={17} /> Your orders</span><ArrowRight size={17} />
            </Link>
            <Link href="/settings" className="flex min-h-12 items-center justify-between rounded-xl bg-soft-lavender/30 px-4 py-3 text-sm font-bold text-deep-violet">
              <span className="flex items-center gap-2"><Settings size={17} /> Settings</span><ArrowRight size={17} />
            </Link>
            {ADMIN_EMAILS.includes(String(user?.email || '').toLowerCase()) ? <Link href="/admin" className="flex min-h-12 items-center justify-between rounded-xl bg-deep-violet px-4 py-3 text-sm font-bold text-white">Admin dashboard <ArrowRight size={17} /></Link> : null}
            {user ? (
              <button type="button" onClick={logout} className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-app-border px-4 py-3 text-sm font-bold text-app-muted hover:bg-soft-lavender/25">
                <LogOut size={17} /> Sign out
              </button>
            ) : (
              <Link href="/login" className="flex min-h-12 items-center justify-center rounded-xl bg-grey-brown px-4 py-3 text-sm font-bold text-white">Sign in</Link>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
