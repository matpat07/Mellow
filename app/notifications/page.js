'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Bell } from 'lucide-react';
import styles from '@/components/AppShell.module.css';

const STORAGE_KEY = 'mellow_notification_preferences';
const PREFERENCES = [
  { key: 'newSlots', title: 'New slots are available', description: 'Get a note when a fresh batch opens.' },
  { key: 'dispatch', title: 'Prep & 12 PM dispatch alerts', description: 'Know when your lunch is on its way.' },
  { key: 'cutoff', title: 'Order cutoff reminder', description: 'A reminder before the midnight close.' },
  { key: 'orderUpdates', title: 'Order and delivery updates', description: 'Updates about your upcoming pickup.' },
];

const DEFAULTS = { newSlots: true, dispatch: true, cutoff: true, orderUpdates: true };

export default function NotificationsPage() {
  const [preferences, setPreferences] = useState(DEFAULTS);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new TypeError('Notification preferences must be an object.');
        }
        setPreferences({ ...DEFAULTS, ...parsed });
      }
    } catch (storageError) {
      console.error('Unable to restore notification preferences.', storageError);
      setError('Saved preferences could not be loaded.');
    } finally {
      setReady(true);
    }
  }, []);

  const togglePreference = (key) => {
    const updated = { ...preferences, [key]: !preferences[key] };
    setPreferences(updated);
    setSaved(false);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      setSaved(true);
      setError('');
    } catch (storageError) {
      console.error('Unable to save notification preferences.', storageError);
      setError('This preference could not be saved on this device.');
    }
  };

  return (
    <main className={`${styles.doodlePage} px-4 py-7 text-app-ink`}>
      <div>
        <Link href="/settings" className="inline-flex items-center gap-2 rounded-full p-2 text-app-muted hover:bg-soft-lavender/30">
          <ArrowLeft size={19} /><span className="text-sm font-bold">Settings</span>
        </Link>
        <div className="mt-3 flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-soft-lavender/60 text-deep-violet"><Bell size={22} /></span>
          <div><p className="text-xs font-bold uppercase tracking-[0.15em] text-app-muted">Stay in the loop</p><h1 className="text-3xl font-extrabold text-app-ink">Notifications</h1></div>
        </div>
        {error ? <p role="alert" className="mt-4 rounded-xl border border-app-border bg-app-surface p-3 text-sm font-semibold text-app-muted">{error}</p> : null}
        {saved ? <p role="status" className="mt-4 text-xs font-semibold text-app-muted">Preferences saved on this device.</p> : null}
        <section className="mt-5 divide-y divide-app-border rounded-3xl border border-app-border bg-app-card px-4 shadow-sm">
          {PREFERENCES.map(({ key, title, description }) => (
            <div key={key} className="flex items-center justify-between gap-4 py-4">
              <div><h2 className="text-sm font-bold text-app-ink">{title}</h2><p className="mt-1 text-xs leading-5 text-app-muted">{description}</p></div>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(preferences[key])}
                aria-label={title}
                disabled={!ready}
                onClick={() => togglePreference(key)}
                className={`relative flex h-7 w-12 shrink-0 items-center rounded-full transition ${preferences[key] ? 'bg-deep-violet' : 'bg-app-border'}`}
              >
                <span className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${preferences[key] ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}
