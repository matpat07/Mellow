'use client';

import Link from 'next/link';
import {
  ArrowRight,
  Bell,
  CircleHelp,
  FileText,
  MapPin,
  Moon,
  ShieldCheck,
  Sun,
  UserRound,
} from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';
import styles from '@/components/AppShell.module.css';

function SettingsLink({ href, icon: Icon, title, detail }) {
  return (
    <Link href={href} className={`flex items-center gap-3 rounded-2xl border ${styles.subtleBorder} bg-app-surface p-3.5 text-app-ink transition hover:bg-soft-lavender/20`}>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-soft-lavender/35 text-deep-violet"><Icon size={19} strokeWidth={1.75} /></span>
      <span className="min-w-0 flex-1"><span className="block font-extrabold">{title}</span><span className="block text-xs leading-5 text-app-muted">{detail}</span></span>
      <ArrowRight size={17} className="shrink-0 text-app-muted" />
    </Link>
  );
}

function SettingsContent() {
  const { theme, setTheme } = useTheme();
  return (
    <main className={`${styles.doodlePage} px-4 pt-7 text-app-ink`}>
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.15em] text-app-muted">Make it yours</p>
        <h1 className="mt-1 text-3xl font-extrabold">Settings</h1>

        <section className={`mt-5 rounded-2xl border ${styles.subtleBorder} bg-app-card p-4`}>
          <h2 className="text-lg font-extrabold">Appearance</h2>
          <p className="mt-1 text-sm text-app-muted">Choose the Mellow look that feels right.</p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {[{ value: 'light', label: 'Light', Icon: Sun }, { value: 'dark', label: 'Dark', Icon: Moon }].map(({ value, label, Icon }) => (
              <button key={value} type="button" aria-pressed={theme === value} onClick={() => setTheme(value)} className={`flex min-h-16 items-center justify-center gap-2 rounded-2xl border text-sm font-extrabold transition ${theme === value ? 'border-deep-violet bg-deep-violet text-white' : `${styles.subtleBorder} bg-app-surface text-app-muted`}`}>
                <Icon size={19} strokeWidth={1.75} />{label}{theme === value ? ' ✓' : ''}
              </button>
            ))}
          </div>
        </section>

        <section className={`mt-4 rounded-2xl border ${styles.subtleBorder} bg-app-card p-4`}>
          <h2 className="mb-3 px-1 text-sm font-extrabold uppercase tracking-wide text-app-muted">Account</h2>
          <SettingsLink href="/profile" icon={UserRound} title="Profile" detail="Your account and contact details" />
        </section>

        <section className={`mt-4 rounded-2xl border ${styles.subtleBorder} bg-app-card p-4`}>
          <h2 className="mb-3 px-1 text-sm font-extrabold uppercase tracking-wide text-app-muted">Delivery &amp; Pickup</h2>
          <div className={`flex items-start gap-3 rounded-2xl border ${styles.subtleBorder} bg-app-surface p-4`}>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-soft-lavender/35 text-deep-violet"><MapPin size={19} strokeWidth={1.75} /></span>
            <div><p className="font-extrabold">PCCOE Gate 3</p><p className="mt-1 text-xs leading-5 text-app-muted">Afternoon Break · near Girls Mess</p><p className="text-xs leading-5 text-app-muted">Pickup from 12 PM, Monday–Friday.</p></div>
          </div>
        </section>

        <section className={`mt-4 rounded-2xl border ${styles.subtleBorder} bg-app-card p-4`}>
          <h2 className="mb-3 px-1 text-sm font-extrabold uppercase tracking-wide text-app-muted">Preferences &amp; Support</h2>
          <div className="space-y-2">
            <SettingsLink href="/notifications" icon={Bell} title="Notifications" detail="Choose order updates and pickup reminders" />
            <SettingsLink href="mailto:mellowhealthyfoods@gmail.com" icon={CircleHelp} title="Help & Support" detail="Contact the Mellow team" />
          </div>
        </section>

        <section className={`mt-4 rounded-2xl border ${styles.subtleBorder} bg-app-card p-4`}>
          <h2 className="mb-3 px-1 text-sm font-extrabold uppercase tracking-wide text-app-muted">About &amp; Policies</h2>
          <div className="space-y-2">
            <div className={`flex items-start gap-3 rounded-2xl border ${styles.subtleBorder} bg-app-surface p-4`}>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-soft-lavender/35 text-deep-violet"><ShieldCheck size={19} strokeWidth={1.75} /></span>
              <div><p className="font-extrabold">Fresh, small-batch food</p><p className="mt-1 text-xs leading-5 text-app-muted">Orders are prepared for the next pickup batch. Contact Mellow about changes or dietary concerns.</p></div>
            </div>
            <SettingsLink href="mailto:mellowhealthyfoods@gmail.com?subject=Mellow%20policies" icon={FileText} title="Policies & questions" detail="Ask us about an order or policy" />
          </div>
        </section>
      </div>
    </main>
  );
}

export default function SettingsPage() {
  return <SettingsContent />;
}
