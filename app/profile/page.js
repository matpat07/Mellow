'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, ClipboardList, FileText, Info, LogOut, Mail, MessageCircle, Phone, Settings, UserRound } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import styles from '@/components/AppShell.module.css';

const ADMIN_EMAILS = ['mellowhealthyfoods@gmail.com', 'maherpatel07@gmail.com', 'jashit81@gmail.com'];

function ProfileRow({ href, icon: Icon, label }) {
  return (
    <Link href={href} className="flex min-h-11 items-center gap-3 border-b border-app-border/70 px-1 py-2.5 text-sm font-semibold text-deep-violet last:border-0">
      <Icon size={18} className="shrink-0" />
      <span className="flex-1">{label}</span>
      <ArrowRight size={16} className="shrink-0" />
    </Link>
  );
}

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
    try {
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) throw signOutError;
      router.replace('/');
    } catch (signOutError) {
      console.error('Unable to sign out.', signOutError);
      setError(signOutError instanceof Error ? signOutError.message : 'Unable to sign out.');
    }
  };

  const email = user?.email || 'Not signed in';
  const name = user?.user_metadata?.full_name
    || user?.user_metadata?.name
    || user?.email?.split('@')[0]
    || 'Mellow member';
  const phone = user?.user_metadata?.phone || user?.phone || 'Not added';

  return (
    <main className={`${styles.doodlePage} px-4 pt-4 text-app-ink`}>
      <div>
        <Link href="/home" className="flex min-h-10 items-center gap-2 text-sm font-semibold text-app-muted">
          <ArrowLeft size={20} /> Back
        </Link>
        <h1 className="mt-1 text-center text-2xl font-extrabold">Profile</h1>

        <section className="mt-4 text-center">
          <span className="mx-auto flex h-28 w-28 items-center justify-center rounded-full bg-soft-lavender text-[#4B3869]">
            <UserRound size={66} strokeWidth={1.5} />
          </span>
          <h2 className="mt-2 truncate text-2xl font-extrabold">{loading ? 'Loading…' : name}</h2>
        </section>

        {error ? <p role="alert" className="mt-3 rounded-xl bg-soft-lavender/50 p-3 text-sm font-semibold text-deep-violet">{error}</p> : null}

        <section aria-label="Contact information" className="mt-4 rounded-2xl bg-app-card px-4 py-2 shadow-sm">
          <div className="flex items-start gap-3 border-b border-app-border/70 py-2.5 text-sm">
            <Phone size={17} className="mt-0.5 shrink-0 text-app-muted" />
            <span className="font-bold">Phone</span>
            <span className="ml-auto break-all text-right text-xs text-app-muted">{phone}</span>
          </div>
          <div className="flex items-start gap-3 py-2.5 text-sm">
            <Mail size={17} className="mt-0.5 shrink-0 text-app-muted" />
            <span className="font-bold">Email</span>
            <span className="ml-auto break-all text-right text-xs text-app-muted">{email}</span>
          </div>
        </section>

        <section aria-label="Quick links" className="mt-3 rounded-2xl bg-app-card px-4 py-1 shadow-sm">
          <ProfileRow href="/orders" icon={ClipboardList} label="Your orders" />
          <ProfileRow href="/settings" icon={Settings} label="Settings" />
          {ADMIN_EMAILS.includes(String(user?.email || '').toLowerCase()) ? <ProfileRow href="/admin" icon={UserRound} label="Admin dashboard" /> : null}
        </section>

        <section aria-label="Support and information" className="mt-3 rounded-2xl bg-app-card px-4 py-3 shadow-sm">
          <h2 className="mb-1 px-1 text-sm font-extrabold">Support and Info</h2>
          <ProfileRow href="/how-it-works" icon={Info} label="How Mellow works" />
          <ProfileRow href="https://wa.me/?text=Hi%20Mellow" icon={MessageCircle} label="WhatsApp Support" />
          <ProfileRow href="mailto:mellowhealthyfoods@gmail.com?subject=Terms%20and%20Refund%20Policy" icon={FileText} label="Terms & Refund Policy" />
        </section>

        {user ? (
          <button type="button" onClick={logout} className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-deep-violet px-4 py-3 text-sm font-bold text-white transition hover:brightness-110">
            <LogOut size={18} /> Logout
          </button>
        ) : (
          <Link href="/login" className="mt-5 flex min-h-12 w-full items-center justify-center rounded-xl bg-deep-violet px-4 py-3 text-sm font-bold text-white">Sign in</Link>
        )}
      </div>
    </main>
  );
}
