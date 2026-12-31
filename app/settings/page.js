'use client';

import Link from 'next/link';
import { ArrowRight, Bell, Moon, Sun } from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  return (
    <main className="min-h-[calc(100svh-5rem)] bg-app-bg px-4 py-7 text-app-ink">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.15em] text-app-muted">Make it yours</p>
        <h1 className="mt-1 text-3xl font-extrabold text-app-ink">Settings</h1>
        <section className="mt-5 rounded-3xl border border-app-border bg-app-card p-5 shadow-sm">
          <h2 className="text-lg font-extrabold text-app-ink">Appearance</h2>
          <p className="mt-1 text-sm text-app-muted">Choose the Mellow look that feels right.</p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {[
              { value: 'light', label: 'Light', Icon: Sun },
              { value: 'dark', label: 'Dark', Icon: Moon },
            ].map(({ value, label, Icon }) => (
              <button
                key={value}
                type="button"
                aria-pressed={theme === value}
                onClick={() => setTheme(value)}
                className={`flex min-h-20 items-center justify-center gap-2 rounded-2xl border text-sm font-extrabold transition ${
                  theme === value ? 'border-deep-violet bg-soft-lavender/55 text-deep-violet' : 'border-app-border bg-app-surface text-app-muted'
                }`}
              >
                <Icon size={19} /> {label} {theme === value ? '✓' : ''}
              </button>
            ))}
          </div>
        </section>
        <Link href="/notifications" className="mt-4 flex items-center gap-3 rounded-2xl border border-app-border bg-app-card p-4 text-deep-violet shadow-sm">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-soft-lavender/55"><Bell size={20} /></span>
          <span className="flex-1"><span className="block font-extrabold">Notifications</span><span className="text-xs text-app-muted">Choose the updates you’d like to receive.</span></span>
          <ArrowRight size={18} />
        </Link>
      </div>
    </main>
  );
}
