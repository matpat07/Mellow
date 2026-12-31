'use client';

import Link from 'next/link';
import {
  ArrowLeft,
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

function SettingsRow({ href, icon: Icon, label, detail }) {
  const className = 'flex min-h-11 items-center gap-3 border-b border-app-border/70 px-1 py-2.5 text-sm font-semibold text-deep-violet last:border-0';
  const content = (
    <>
      <Icon size={18} strokeWidth={1.75} className="shrink-0 text-app-muted" />
      <span className="min-w-0 flex-1">
        <span className="block">{label}</span>
        {detail ? <span className="mt-0.5 block text-xs font-normal leading-5 text-app-muted">{detail}</span> : null}
      </span>
      {href ? <ArrowRight size={16} className="shrink-0 text-app-muted" /> : null}
    </>
  );

  return href
    ? <Link href={href} className={className}>{content}</Link>
    : <div className={className}>{content}</div>;
}

function SettingsContent() {
  const { theme, setTheme } = useTheme();

  return (
    <main className={`${styles.doodlePage} px-4 pt-4 text-app-ink`}>
      <div>
        <Link href="/home" className="flex min-h-10 items-center gap-2 text-sm font-semibold text-app-muted">
          <ArrowLeft size={20} /> Back
        </Link>
        <h1 className="mt-1 text-center text-2xl font-extrabold">Settings</h1>

        <section className="mt-4 rounded-2xl bg-app-card px-4 py-2 shadow-sm">
          <h2 className="px-1 pt-1 text-sm font-extrabold">Appearance</h2>
          <p className="px-1 pt-1 text-xs text-app-muted">Choose Light or Dark mode.</p>
          <div className="mt-2 flex gap-2 border-t border-app-border/70 pt-2">
            {[{ value: 'light', label: 'Light', Icon: Sun }, { value: 'dark', label: 'Dark', Icon: Moon }].map(({ value, label, Icon }) => (
              <button
                key={value}
                type="button"
                aria-pressed={theme === value}
                onClick={() => setTheme(value)}
                className={`flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-2 text-sm font-semibold transition ${theme === value ? 'bg-soft-lavender/35 text-deep-violet' : 'text-app-muted hover:bg-soft-lavender/20'}`}
              >
                <Icon size={18} strokeWidth={1.75} />
                {label}
                {theme === value ? ' ✓' : ''}
              </button>
            ))}
          </div>
        </section>

        <section className="mt-3 rounded-2xl bg-app-card px-4 py-1 shadow-sm">
          <h2 className="px-1 pt-2 text-sm font-extrabold">Account</h2>
          <SettingsRow href="/profile" icon={UserRound} label="Profile" detail="Your account and contact details" />
        </section>

        <section className="mt-3 rounded-2xl bg-app-card px-4 py-1 shadow-sm">
          <h2 className="px-1 pt-2 text-sm font-extrabold">Delivery &amp; Pickup</h2>
          <SettingsRow icon={MapPin} label="PCCOE Gate 3" detail="Afternoon Break · near Girls Mess · 12 PM, Monday–Friday" />
        </section>

        <section className="mt-3 rounded-2xl bg-app-card px-4 py-1 shadow-sm">
          <h2 className="px-1 pt-2 text-sm font-extrabold">Preferences &amp; Support</h2>
          <SettingsRow href="/notifications" icon={Bell} label="Notifications" detail="Order updates and pickup reminders" />
          <SettingsRow href="mailto:mellowhealthyfoods@gmail.com" icon={CircleHelp} label="Help & Support" detail="Contact the Mellow team" />
        </section>

        <section className="mt-3 rounded-2xl bg-app-card px-4 py-1 shadow-sm">
          <h2 className="px-1 pt-2 text-sm font-extrabold">About &amp; Policies</h2>
          <SettingsRow icon={ShieldCheck} label="Fresh, small-batch food" detail="Orders are prepared for the next pickup batch. Contact Mellow about changes or dietary concerns." />
          <SettingsRow href="mailto:mellowhealthyfoods@gmail.com?subject=Mellow%20policies" icon={FileText} label="Policies & questions" detail="Ask us about an order or policy" />
        </section>
      </div>
    </main>
  );
}

export default function SettingsPage() {
  return <SettingsContent />;
}
