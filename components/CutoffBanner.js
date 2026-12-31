'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';

const PICKUP_LOCATION = 'Afternoon Break — PCCOE Gate 3 (near Girls Mess)';

function getIstDateTimeParts(now) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  return Object.fromEntries(parts.map(({ type, value }) => [type, value]));
}

function getTimeUntilIstHour(now, targetHour) {
  const values = getIstDateTimeParts(now);
  const todayAtTarget = Date.UTC(
    Number(values.year),
    Number(values.month) - 1,
    Number(values.day),
    targetHour,
  ) - 330 * 60 * 1000;
  const target = todayAtTarget > now.getTime()
    ? todayAtTarget
    : todayAtTarget + 24 * 60 * 60 * 1000;

  return Math.max(0, target - now.getTime());
}

function getIstSchedulePhase(now) {
  const values = getIstDateTimeParts(now);
  const minutesSinceMidnight = Number(values.hour) * 60 + Number(values.minute);
  if (minutesSinceMidnight < 12 * 60) return 'prep';
  if (minutesSinceMidnight < 13 * 60) return 'pickup';
  return 'orders';
}

function formatCountdown(milliseconds) {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((value) => String(value).padStart(2, '0')).join(':');
}

export default function CutoffBanner() {
  const [settings, setSettings] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [now, setNow] = useState(null);

  useEffect(() => {
    let isMounted = true;

    supabase
      .from('app_settings')
      .select('is_ordering_open, daily_cutoff_hour, max_daily_bowls, pickup_window')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) {
          console.error('Unable to load Mellow ordering settings.', error);
          if (isMounted) setLoadError('Ordering status is temporarily unavailable.');
          return;
        }
        if (isMounted) setSettings(data ?? {});
      })
      .catch((error) => {
        console.error('Unable to load Mellow ordering settings.', error);
        if (isMounted) setLoadError('Ordering status is temporarily unavailable.');
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const paused = settings?.is_ordering_open === false;
  const configuredHour = Number(settings?.daily_cutoff_hour ?? 0);
  const cutoffHour = Number.isFinite(configuredHour)
    ? Math.min(23, Math.max(0, configuredHour))
    : 0;
  const schedulePhase = now ? getIstSchedulePhase(now) : null;
  const nextOrderWindow = now ? getTimeUntilIstHour(now, 13) : 0;
  const countdown = schedulePhase === 'orders'
    ? getTimeUntilIstHour(now, cutoffHour)
    : nextOrderWindow;
  const pickupWindow = settings?.pickup_window;
  const pickupWindowText = String(pickupWindow ?? '').trim();
  const showPickupWindow = pickupWindowText
    && !PICKUP_LOCATION.toLowerCase().includes(pickupWindowText.toLowerCase());
  const maxBowls = settings?.max_daily_bowls;

  return (
    <section
      aria-label="Ordering and pickup information"
      className={`rounded-3xl border p-4 shadow-sm ${
        paused ? 'border-app-border bg-toasted-oat/20' : 'border-app-border bg-app-surface/90'
      }`}
    >
      <div className="flex flex-col gap-3">
        <div className="min-w-0">
          {loadError ? (
            <>
              <p className="text-sm font-bold text-app-ink/75">Ordering status unavailable</p>
              <p className="mt-1 text-sm font-semibold text-app-muted">
                Please check back shortly.
              </p>
            </>
          ) : settings === null || !schedulePhase ? (
            <>
              <p className="text-sm font-bold text-app-ink/75">Checking batch status</p>
              <p className="mt-1 text-sm font-semibold text-app-muted">
                Loading today’s ordering window…
              </p>
            </>
          ) : paused ? (
            <>
              <p className="text-sm font-bold text-app-muted">Ordering Paused</p>
              <p className="mt-1 text-lg font-extrabold tracking-tight text-app-muted">
                Batch Closed
              </p>
            </>
          ) : (
            <>
              <p className="text-sm font-bold text-app-ink">
                {schedulePhase === 'prep'
                  ? 'Today’s batch is being prepared'
                  : schedulePhase === 'pickup'
                    ? 'Today’s pickup window is open'
                    : 'Orders for tomorrow’s batch close in'}
              </p>
              <p
                aria-live="polite"
                className="mt-1 font-mono text-2xl font-extrabold tracking-tight text-app-ink"
              >
                {formatCountdown(countdown)}
                <span className="ml-2 font-sans text-xs font-semibold tracking-normal text-app-muted">
                  IST
                </span>
              </p>
              <p className="mt-1 text-xs font-semibold text-app-muted">
                {schedulePhase === 'prep'
                  ? 'Ordering opens at 1:00 PM for tomorrow’s pickup.'
                  : schedulePhase === 'pickup'
                    ? 'Orders for tomorrow’s batch open at 1:00 PM.'
                    : 'Pickup tomorrow at 12:00 PM · PCCOE Gate 3.'}
              </p>
            </>
          )}
        </div>

        <div className="space-y-1 text-sm text-app-muted">
          <p className="font-semibold">{PICKUP_LOCATION}</p>
          {showPickupWindow ? <p>Pickup window: {pickupWindowText}</p> : null}
          {maxBowls !== null && maxBowls !== undefined && maxBowls !== ''
            && Number.isFinite(Number(maxBowls)) ? (
            <p>Daily bowl limit: {maxBowls}</p>
          ) : null}
          {loadError ? (
            <p role="status" className="font-medium text-app-muted">
              {loadError}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
