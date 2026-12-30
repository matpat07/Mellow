'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import LoginModal from '@/components/LoginModal';
import { signOutAndRedirect } from '@/lib/auth';
import { supabase } from '@/lib/supabaseClient';

const ADMIN_EMAILS = [
  'mellowhealthyfoods@gmail.com',
  'maherpatel07@gmail.com',
  'jashit81@gmail.com',
];

const TABS = ['Prep Summary', 'Pickup Checklist', 'Quick Controls'];

function getTodayInIst() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function getOrderItems(order) {
  return Array.isArray(order.order_items) ? order.order_items : [];
}

function getMenuItem(lineItem) {
  return Array.isArray(lineItem.menu_items) ? lineItem.menu_items[0] : lineItem.menu_items;
}

function getSummaryCounts(prepSummary, orders) {
  const counts = { combos: 0, bowls: 0, sandwiches: 0, paidOrders: orders.length };

  (Array.isArray(prepSummary) ? prepSummary : []).forEach((row) => {
    const descriptor = `${row.category ?? ''} ${row.item_name ?? row.name ?? ''}`.toLowerCase();
    const quantity = Number(row.total_qty) || 0;
    if (descriptor.includes('combo')) counts.combos += quantity;
    else if (
      descriptor.includes('pb&j')
      || descriptor.includes('pbj')
      || descriptor.includes('sandwich')
    ) counts.sandwiches += quantity;
    else if (descriptor.includes('bowl') || descriptor.includes('curd')) counts.bowls += quantity;
  });

  return counts;
}

function Toggle({ checked, label, disabled, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-violet disabled:cursor-wait disabled:opacity-60 ${
        checked ? 'border-deep-violet bg-deep-violet' : 'border-toasted-oat bg-toasted-oat/60'
      }`}
    >
      <span className={`h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${checked ? 'translate-x-5' : 'translate-x-1'}`} />
    </button>
  );
}

function getHandoffStorageKey(date) {
  return `mellow_handed_over:${date}`;
}

export default function AdminPage() {
  const router = useRouter();
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [authMessage, setAuthMessage] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [activeTab, setActiveTab] = useState(TABS[0]);
  const [dailyData, setDailyData] = useState({ prepSummary: [], orders: [] });
  const [dailyLoading, setDailyLoading] = useState(false);
  const [dailyError, setDailyError] = useState('');
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [handedOver, setHandedOver] = useState({});
  const [handoffError, setHandoffError] = useState('');
  const [quickSettings, setQuickSettings] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [controlsLoading, setControlsLoading] = useState(false);
  const [controlsError, setControlsError] = useState('');
  const [controlsFeedback, setControlsFeedback] = useState(null);
  const [limitsSaving, setLimitsSaving] = useState(false);
  const [updatingControl, setUpdatingControl] = useState('');

  const userEmail = session?.user?.email?.toLowerCase() ?? '';
  const isAuthorized = ADMIN_EMAILS.includes(userEmail);

  useEffect(() => {
    let isMounted = true;

    supabase.auth.getSession()
      .then(({ data: { session: currentSession }, error }) => {
        if (error) {
          console.error('Unable to check the admin session.', error);
          if (isMounted) setAuthMessage('Could not verify your session. Please try signing in again.');
        }
        if (isMounted) {
          setSession(currentSession);
          setAuthLoading(false);
        }
      })
      .catch((error) => {
        console.error('Unable to check the admin session.', error);
        if (isMounted) {
          setAuthMessage('Could not verify your session. Please try signing in again.');
          setAuthLoading(false);
        }
      });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthLoading(false);
      setAuthMessage('');
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    setSelectedDate(getTodayInIst());
  }, []);

  const loadDailyData = useCallback(async () => {
    if (!isAuthorized || !session?.access_token || !selectedDate) return;

    setDailyLoading(true);
    setDailyError('');
    setDailyData({ prepSummary: [], orders: [] });

    try {
      const response = await fetch(`/api/admin/prep-sheet?date=${encodeURIComponent(selectedDate)}`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      let payload;
      try {
        payload = await response.json();
      } catch (error) {
        throw new Error('The prep sheet returned an unreadable response.');
      }

      if (!response.ok) {
        throw new Error(payload?.error || 'Unable to load daily prep data.');
      }

      setDailyData({
        prepSummary: Array.isArray(payload.prepSummary) ? payload.prepSummary : [],
        orders: Array.isArray(payload.orders) ? payload.orders : [],
      });
    } catch (error) {
      console.error('Unable to load the daily prep sheet.', error);
      setDailyError(error instanceof Error ? error.message : 'Unable to load daily prep data.');
    } finally {
      setDailyLoading(false);
    }
  }, [isAuthorized, selectedDate, session?.access_token]);

  useEffect(() => {
    loadDailyData();
  }, [loadDailyData, refreshVersion]);

  const loadQuickControls = useCallback(async () => {
    if (!isAuthorized) return;

    setControlsLoading(true);
    setControlsError('');
    try {
      const [settingsResult, menuResult] = await Promise.all([
        supabase
          .from('app_settings')
          .select('is_ordering_open, max_daily_bowls, daily_cutoff_hour')
          .eq('id', 1)
          .maybeSingle(),
        supabase
          .from('menu_items')
          .select('id, name, category, is_available')
          .order('sort_order', { ascending: true }),
      ]);

      if (settingsResult.error) {
        console.error('Unable to load admin settings.', settingsResult.error);
        setControlsError(settingsResult.error.message || 'Unable to load app settings.');
      } else if (!settingsResult.data) {
        setControlsError('No app_settings row exists for id 1.');
      } else {
        setQuickSettings(settingsResult.data);
      }

      if (menuResult.error) {
        console.error('Unable to load admin menu items.', menuResult.error);
        setControlsError((current) => [
          current,
          menuResult.error.message || 'Unable to load menu items.',
        ].filter(Boolean).join(' '));
      } else {
        setMenuItems(menuResult.data ?? []);
      }
    } catch (error) {
      console.error('Unable to load quick controls.', error);
      setControlsError(error instanceof Error ? error.message : 'Unable to load quick controls.');
    } finally {
      setControlsLoading(false);
    }
  }, [isAuthorized]);

  useEffect(() => {
    if (isAuthorized && activeTab === 'Quick Controls') loadQuickControls();
  }, [activeTab, isAuthorized, loadQuickControls]);

  useEffect(() => {
    if (!selectedDate) return;

    try {
      const stored = window.localStorage.getItem(getHandoffStorageKey(selectedDate));
      const parsed = stored ? JSON.parse(stored) : {};
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new TypeError('Saved pickup checklist must be an object.');
      }
      setHandedOver(parsed);
      setHandoffError('');
    } catch (error) {
      console.error('Unable to restore the pickup checklist.', error);
      setHandedOver({});
      setHandoffError('Could not restore saved handoff checkmarks on this device.');
    }
  }, [selectedDate]);

  const counts = useMemo(
    () => getSummaryCounts(dailyData.prepSummary, dailyData.orders),
    [dailyData],
  );

  const updateHandoff = (orderId, checked) => {
    const next = { ...handedOver, [orderId]: checked };
    setHandedOver(next);
    setHandoffError('');
    try {
      window.localStorage.setItem(getHandoffStorageKey(selectedDate), JSON.stringify(next));
    } catch (error) {
      console.error('Unable to save the pickup checklist.', error);
      setHandoffError('Could not save this handoff checkmark on this device.');
    }
  };

  const updateOrderingOpen = async (value) => {
    setUpdatingControl('ordering');
    setControlsFeedback(null);
    try {
      const { data, error } = await supabase
        .from('app_settings')
        .update({ is_ordering_open: value })
        .eq('id', 1)
        .select('is_ordering_open')
        .maybeSingle();

      if (error || !data) {
        const message = error?.message || 'No app_settings row was updated.';
        console.error('Unable to update ordering status.', error || message);
        setControlsFeedback({ type: 'error', message });
      } else {
        setQuickSettings((current) => ({ ...current, is_ordering_open: data.is_ordering_open }));
        setControlsFeedback({
          type: 'success',
          message: `Ordering is now ${data.is_ordering_open ? 'open' : 'paused'}.`,
        });
      }
    } catch (error) {
      console.error('Unable to update ordering status.', error);
      setControlsFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'Unable to update ordering status.',
      });
    } finally {
      setUpdatingControl('');
    }
  };

  const saveLimits = async (event) => {
    event.preventDefault();
    const maxDailyBowls = Number(quickSettings?.max_daily_bowls);
    const dailyCutoffHour = Number(quickSettings?.daily_cutoff_hour);
    if (!Number.isInteger(maxDailyBowls) || maxDailyBowls < 0) {
      setControlsFeedback({ type: 'error', message: 'Daily bowl limit must be a non-negative whole number.' });
      return;
    }
    if (!Number.isInteger(dailyCutoffHour) || dailyCutoffHour < 0 || dailyCutoffHour > 23) {
      setControlsFeedback({ type: 'error', message: 'Cutoff hour must be a whole number from 0 to 23 (IST).' });
      return;
    }

    setLimitsSaving(true);
    setControlsFeedback(null);
    try {
      const { data, error } = await supabase
        .from('app_settings')
        .update({
          max_daily_bowls: maxDailyBowls,
          daily_cutoff_hour: dailyCutoffHour,
        })
        .eq('id', 1)
        .select('max_daily_bowls, daily_cutoff_hour')
        .maybeSingle();

      if (error || !data) {
        const message = error?.message || 'No app_settings row was updated.';
        console.error('Unable to update ordering limits.', error || message);
        setControlsFeedback({ type: 'error', message });
      } else {
        setQuickSettings((current) => ({ ...current, ...data }));
        setControlsFeedback({ type: 'success', message: 'Ordering limits saved.' });
      }
    } catch (error) {
      console.error('Unable to update ordering limits.', error);
      setControlsFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'Unable to update ordering limits.',
      });
    } finally {
      setLimitsSaving(false);
    }
  };

  const updateAvailability = async (item, isAvailable) => {
    setUpdatingControl(`menu-${item.id}`);
    setControlsFeedback(null);
    try {
      const { data, error } = await supabase
        .from('menu_items')
        .update({ is_available: isAvailable })
        .eq('id', item.id)
        .select('id, is_available')
        .maybeSingle();

      if (error || !data) {
        const message = error?.message || `No update was returned for ${item.name}.`;
        console.error('Unable to update menu availability.', error || message);
        setControlsFeedback({ type: 'error', message });
      } else {
        setMenuItems((current) => current.map((entry) => (
          entry.id === item.id ? { ...entry, is_available: data.is_available } : entry
        )));
        setControlsFeedback({
          type: 'success',
          message: `${item.name} marked ${data.is_available ? 'In Stock' : 'Sold Out'}.`,
        });
      }
    } catch (error) {
      console.error('Unable to update menu availability.', error);
      setControlsFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : `Unable to update ${item.name}.`,
      });
    } finally {
      setUpdatingControl('');
    }
  };

  const signOut = async () => {
    try {
      await signOutAndRedirect(router);
    } catch (error) {
      console.error('Unable to sign out from the admin dashboard.', error);
      setAuthMessage(error instanceof Error ? error.message : 'Unable to sign out.');
    }
  };

  if (authLoading) {
    return (
      <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-warm-cream px-4 py-10">
        <p role="status" className="rounded-2xl border border-toasted-oat bg-white/80 px-5 py-4 text-sm font-semibold text-deep-violet">
          Checking admin access…
        </p>
      </main>
    );
  }

  if (!isAuthorized) {
    return (
      <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-warm-cream px-4 py-10">
        <section className="w-full max-w-md rounded-3xl border border-toasted-oat/80 bg-white/90 p-6 text-center shadow-sm sm:p-8">
          <span aria-hidden="true" className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-soft-lavender text-2xl">
            🔒
          </span>
          <h1 className="mt-4 text-2xl font-extrabold text-deep-violet">Restricted access</h1>
          <p className="mt-2 text-sm leading-6 text-deep-violet/75">
            The prep dashboard is available to authorized Mellow admins only.
          </p>
          {session?.user?.email ? (
            <p className="mt-3 break-all text-xs font-semibold text-deep-violet/60">
              Signed in as {session.user.email}
            </p>
          ) : null}
          {authMessage ? (
            <p role="alert" className="mt-3 text-sm font-semibold text-charcoal-ink">{authMessage}</p>
          ) : null}
          <div className="mt-6 grid gap-2">
            {!session ? (
              <button
                type="button"
                onClick={() => setIsLoginOpen(true)}
                className="min-h-12 rounded-2xl bg-fresh-matcha px-4 py-3 text-sm font-extrabold text-charcoal-ink hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-charcoal-ink"
              >
                Sign In
              </button>
            ) : (
              <button
                type="button"
                onClick={signOut}
                className="min-h-12 rounded-2xl bg-fresh-matcha px-4 py-3 text-sm font-extrabold text-charcoal-ink hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-charcoal-ink"
              >
                Sign Out to Switch Account
              </button>
            )}
            <Link
              href="/"
              className="inline-flex min-h-11 items-center justify-center rounded-2xl border border-toasted-oat bg-warm-cream px-4 py-2 text-sm font-bold text-deep-violet hover:bg-soft-lavender/30"
            >
              Back to Menu
            </Link>
          </div>
          <LoginModal
            isOpen={isLoginOpen}
            onClose={() => setIsLoginOpen(false)}
            onSuccess={async () => {
              const { data, error } = await supabase.auth.getSession();
              if (error) {
                console.error('Unable to refresh the admin session.', error);
                setAuthMessage('Signed in, but unable to verify the session. Please try again.');
              } else {
                setSession(data.session);
              }
            }}
          />
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-warm-cream px-4 pb-10 pt-6 text-deep-violet sm:pt-9">
      <div className="mx-auto w-full max-w-5xl">
        <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-deep-violet/60">Mellow · Admin</p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-deep-violet">Prep Dashboard</h1>
            <p className="mt-1 text-sm text-deep-violet/70">Signed in as {session.user.email}</p>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="rounded-xl border border-toasted-oat bg-white/75 px-3 py-2 text-xs font-bold text-deep-violet hover:bg-soft-lavender/30"
          >
            Sign Out
          </button>
        </header>

        <div className="no-print mb-5 flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-toasted-oat/80 bg-white/80 p-4">
          <div>
            <label htmlFor="prep-date" className="block text-xs font-bold uppercase tracking-wide text-deep-violet/65">
              Prep date
            </label>
            <input
              id="prep-date"
              type="date"
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
              className="mt-1.5 min-h-10 rounded-xl border border-toasted-oat bg-warm-cream px-3 text-sm font-semibold text-deep-violet outline-none focus:border-deep-violet focus:ring-2 focus:ring-soft-lavender"
            />
          </div>
          <p className="text-xs font-semibold text-deep-violet/60">Dates follow India Standard Time (IST).</p>
        </div>

        <div role="tablist" aria-label="Admin dashboard sections" className="no-print mb-5 flex gap-2 overflow-x-auto pb-1">
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              onClick={() => setActiveTab(tab)}
              className={`min-h-10 shrink-0 rounded-full border px-4 py-2 text-sm font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-violet ${
                activeTab === tab
                  ? 'border-deep-violet bg-deep-violet text-white'
                  : 'border-toasted-oat bg-white/75 text-deep-violet hover:bg-soft-lavender/30'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === 'Prep Summary' ? (
          <section aria-labelledby="prep-summary-heading">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 id="prep-summary-heading" className="text-xl font-extrabold text-deep-violet">
                  Morning Prep Summary
                </h2>
                <p className="text-sm text-deep-violet/65">A quick batch overview for the kitchen.</p>
              </div>
              <div className="no-print flex gap-2">
                <button
                  type="button"
                  onClick={() => setRefreshVersion((current) => current + 1)}
                  disabled={dailyLoading}
                  className="min-h-10 rounded-xl border border-toasted-oat bg-white px-3 py-2 text-sm font-bold text-deep-violet hover:bg-soft-lavender/30 disabled:opacity-60"
                >
                  {dailyLoading ? 'Refreshing…' : 'Refresh'}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="min-h-10 rounded-xl bg-fresh-matcha px-3 py-2 text-sm font-extrabold text-charcoal-ink hover:brightness-95"
                >
                  Print Prep Sheet
                </button>
              </div>
            </div>

            {dailyError ? (
              <p role="alert" className="mb-4 rounded-xl border border-toasted-oat bg-white p-3 text-sm font-semibold text-charcoal-ink">
                {dailyError}
              </p>
            ) : null}

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                ['Total combos', counts.combos],
                ['Standalone bowls', counts.bowls],
                ['Standalone PB&Js', counts.sandwiches],
                ['Paid orders', counts.paidOrders],
              ].map(([label, count]) => (
                <article key={label} className="rounded-2xl border border-toasted-oat/80 bg-white p-4 shadow-sm">
                  <p className="text-xs font-bold text-deep-violet/65">{label}</p>
                  <p className="mt-2 text-3xl font-extrabold tracking-tight text-deep-violet">
                    {dailyLoading || dailyError ? '—' : count}
                  </p>
                </article>
              ))}
            </div>

            <section aria-labelledby="prep-items-heading" className="mt-5 overflow-hidden rounded-3xl border border-toasted-oat/80 bg-white shadow-sm">
              <div className="border-b border-toasted-oat/70 px-4 py-4 sm:px-5">
                <h3 id="prep-items-heading" className="font-extrabold text-deep-violet">Itemized prep list</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[30rem] text-left text-sm">
                  <thead className="bg-soft-lavender/35 text-xs uppercase tracking-wide text-deep-violet/70">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-bold">Item name</th>
                      <th scope="col" className="px-4 py-3 font-bold">Category</th>
                      <th scope="col" className="px-4 py-3 text-right font-bold">Total qty</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-toasted-oat/50">
                    {dailyData.prepSummary.map((row, index) => (
                      <tr key={row.item_name ?? row.name ?? index}>
                        <td className="px-4 py-3 font-semibold text-deep-violet">
                          {row.item_name ?? row.name ?? 'Menu item'}
                        </td>
                        <td className="px-4 py-3 text-deep-violet/75">{row.category ?? '—'}</td>
                        <td className="px-4 py-3 text-right font-extrabold text-deep-violet">
                          {row.total_qty ?? 0}
                        </td>
                      </tr>
                    ))}
                    {!dailyLoading && !dailyError && dailyData.prepSummary.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="px-4 py-8 text-center text-sm font-semibold text-deep-violet/65">
                          No prep items for this date.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            </section>
          </section>
        ) : null}

        {activeTab === 'Pickup Checklist' ? (
          <section aria-labelledby="pickup-checklist-heading">
            <div className="mb-4">
              <h2 id="pickup-checklist-heading" className="text-xl font-extrabold text-deep-violet">Pickup Checklist</h2>
              <p className="text-sm text-deep-violet/65">Mark each paid order as it is handed over at Gate 3.</p>
            </div>
            {handoffError ? (
              <p role="alert" className="mb-3 rounded-xl border border-toasted-oat bg-white p-3 text-sm font-semibold text-charcoal-ink">
                {handoffError}
              </p>
            ) : null}
            {dailyError ? (
              <p role="alert" className="mb-3 rounded-xl border border-toasted-oat bg-white p-3 text-sm font-semibold text-charcoal-ink">
                {dailyError}
              </p>
            ) : null}
            {dailyLoading ? (
              <p role="status" className="rounded-2xl border border-toasted-oat bg-white/80 p-5 text-center text-sm font-semibold text-deep-violet">
                Loading paid orders…
              </p>
            ) : dailyError ? null : (
              dailyData.orders.length > 0 ? (
              <div className="space-y-3">
                {dailyData.orders.map((order) => {
                  const orderItems = getOrderItems(order);
                  return (
                    <article key={order.id} className="rounded-2xl border border-toasted-oat/80 bg-white p-4 shadow-sm sm:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <h3 className="font-extrabold text-deep-violet">#CB-{order.token_number ?? '—'}</h3>
                            <span className="font-bold text-deep-violet">{order.customer_name || 'Customer'}</span>
                          </div>
                          <p className="mt-1 text-sm text-deep-violet/75">
                            <a className="font-semibold underline decoration-toasted-oat underline-offset-2" href={`tel:${order.phone || ''}`}>
                              {order.phone || 'No phone provided'}
                            </a>
                            {order.department_year ? ` · ${order.department_year}` : ''}
                          </p>
                          <ul className="mt-3 space-y-1.5 text-sm text-deep-violet/85">
                            {orderItems.map((lineItem, index) => {
                              const menuItem = getMenuItem(lineItem);
                              return (
                                <li key={`${menuItem?.name || 'item'}-${index}`}>
                                  <span className="font-semibold">{menuItem?.name || 'Menu item'}</span>
                                  <span> × {lineItem.quantity ?? 0}</span>
                                  {lineItem.notes ? (
                                    <span className="ml-1 rounded-md bg-soft-lavender/45 px-1.5 py-0.5 text-xs font-semibold">
                                      Note: {lineItem.notes}
                                    </span>
                                  ) : null}
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                        <label className="inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-2 rounded-xl border border-toasted-oat bg-warm-cream px-3 py-2 text-sm font-bold text-deep-violet">
                          <input
                            type="checkbox"
                            checked={Boolean(handedOver[order.id])}
                            onChange={(event) => updateHandoff(order.id, event.target.checked)}
                            className="h-4 w-4 accent-deep-violet"
                          />
                          Handed Over
                        </label>
                      </div>
                    </article>
                  );
                })}
              </div>
              ) : (
                <p className="rounded-2xl border border-toasted-oat bg-white/80 p-6 text-center text-sm font-semibold text-deep-violet/70">
                  No paid orders for this date.
                </p>
              )
            )}
          </section>
        ) : null}

        {activeTab === 'Quick Controls' ? (
          <section aria-labelledby="quick-controls-heading">
            <div className="mb-4">
              <h2 id="quick-controls-heading" className="text-xl font-extrabold text-deep-violet">Quick Controls</h2>
              <p className="text-sm text-deep-violet/65">Changes apply to the live menu and ordering settings.</p>
            </div>
            {controlsError ? (
              <p role="alert" className="mb-4 rounded-xl border border-toasted-oat bg-white p-3 text-sm font-semibold text-charcoal-ink">
                {controlsError}
              </p>
            ) : null}
            {controlsFeedback ? (
              <p
                role={controlsFeedback.type === 'error' ? 'alert' : 'status'}
                className={`mb-4 rounded-xl border px-3 py-2.5 text-sm font-semibold ${
                  controlsFeedback.type === 'error'
                    ? 'border-charcoal-ink/20 bg-toasted-oat/25 text-charcoal-ink'
                    : 'border-toasted-oat bg-soft-lavender/35 text-deep-violet'
                }`}
              >
                {controlsFeedback.message}
              </p>
            ) : null}

            {controlsLoading ? (
              <p role="status" className="rounded-2xl border border-toasted-oat bg-white/80 p-5 text-center text-sm font-semibold text-deep-violet">
                Loading controls…
              </p>
            ) : (
              <div className="space-y-5">
                <section className="rounded-3xl border border-toasted-oat/80 bg-white p-4 shadow-sm sm:p-5">
                  <h3 className="font-extrabold text-deep-violet">Ordering settings</h3>
                  {quickSettings ? (
                    <>
                      <div className="mt-4 flex items-center justify-between gap-4 rounded-2xl bg-warm-cream p-3">
                        <div>
                          <p className="text-sm font-bold text-deep-violet">Ordering is open</p>
                          <p className="text-xs text-deep-violet/65">
                            {quickSettings.is_ordering_open ? 'Customers can place orders.' : 'New orders are paused.'}
                          </p>
                        </div>
                        <Toggle
                          checked={Boolean(quickSettings.is_ordering_open)}
                          label="Toggle ordering open"
                          disabled={updatingControl === 'ordering'}
                          onChange={updateOrderingOpen}
                        />
                      </div>
                      <form onSubmit={saveLimits} className="mt-4 grid gap-3 sm:grid-cols-2">
                        <div>
                          <label htmlFor="max-daily-bowls" className="text-sm font-bold text-deep-violet">
                            Max daily bowls
                          </label>
                          <input
                            id="max-daily-bowls"
                            type="number"
                            min="0"
                            step="1"
                            value={quickSettings.max_daily_bowls ?? ''}
                            onChange={(event) => setQuickSettings((current) => ({
                              ...current,
                              max_daily_bowls: event.target.value,
                            }))}
                            className="mt-1.5 min-h-11 w-full rounded-xl border border-toasted-oat bg-warm-cream px-3 text-sm font-semibold text-charcoal-ink outline-none focus:border-deep-violet focus:ring-2 focus:ring-soft-lavender"
                          />
                        </div>
                        <div>
                          <label htmlFor="daily-cutoff-hour" className="text-sm font-bold text-deep-violet">
                            Daily cutoff hour (IST, 0–23)
                          </label>
                          <input
                            id="daily-cutoff-hour"
                            type="number"
                            min="0"
                            max="23"
                            step="1"
                            value={quickSettings.daily_cutoff_hour ?? ''}
                            onChange={(event) => setQuickSettings((current) => ({
                              ...current,
                              daily_cutoff_hour: event.target.value,
                            }))}
                            className="mt-1.5 min-h-11 w-full rounded-xl border border-toasted-oat bg-warm-cream px-3 text-sm font-semibold text-charcoal-ink outline-none focus:border-deep-violet focus:ring-2 focus:ring-soft-lavender"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={limitsSaving}
                          className="min-h-11 rounded-xl bg-fresh-matcha px-4 py-2 text-sm font-extrabold text-charcoal-ink hover:brightness-95 disabled:cursor-wait disabled:opacity-60 sm:col-span-2"
                        >
                          {limitsSaving ? 'Saving limits…' : 'Save Ordering Limits'}
                        </button>
                      </form>
                    </>
                  ) : (
                    <p className="mt-3 text-sm text-deep-violet/65">Ordering settings are unavailable.</p>
                  )}
                </section>

                <section className="rounded-3xl border border-toasted-oat/80 bg-white p-4 shadow-sm sm:p-5">
                  <h3 className="font-extrabold text-deep-violet">Menu availability</h3>
                  {menuItems.length > 0 ? (
                    <ul className="mt-3 divide-y divide-toasted-oat/60">
                      {menuItems.map((item) => (
                        <li key={item.id} className="flex items-center justify-between gap-4 py-3 first:pt-1">
                          <div className="min-w-0">
                            <p className="break-words text-sm font-bold text-deep-violet">{item.name}</p>
                            {item.category ? <p className="mt-0.5 text-xs text-deep-violet/60">{item.category}</p> : null}
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <span className={`text-xs font-bold ${item.is_available ? 'text-deep-violet' : 'text-charcoal-ink/60'}`}>
                              {item.is_available ? 'In Stock' : 'Sold Out'}
                            </span>
                            <Toggle
                              checked={Boolean(item.is_available)}
                              label={`${item.is_available ? 'Mark' : 'Restock'} ${item.name}`}
                              disabled={updatingControl === `menu-${item.id}`}
                              onChange={(value) => updateAvailability(item, value)}
                            />
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 text-sm text-deep-violet/65">
                      {controlsError ? 'Menu items could not be loaded.' : 'No menu items found.'}
                    </p>
                  )}
                </section>
              </div>
            )}
          </section>
        ) : null}
      </div>
    </main>
  );
}
