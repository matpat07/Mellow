'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Bell, ClipboardList } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import styles from '@/components/AppShell.module.css';

const CUSTOMER_KEY = 'mellow_customer';

function menuItemOf(line) {
  return Array.isArray(line.menu_items) ? line.menu_items[0] : line.menu_items;
}

function price(value) {
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(Number(value) || 0)}`;
}

function pickupAt(date) {
  if (!date) return null;
  const [year, month, day] = String(date).slice(0, 10).split('-').map(Number);
  if (![year, month, day].every(Number.isFinite)) return null;
  return Date.UTC(year, month - 1, day, 12) - (330 * 60 * 1000);
}

function countdown(target, now) {
  const seconds = Math.max(0, Math.floor((target - now) / 1000));
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  return `${days ? `${days}d ` : ''}${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
}

function handoffKey(date) {
  return `mellow_handed_over:${date}`;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [now, setNow] = useState(0);
  const [handedOver, setHandedOver] = useState({});
  const [notifications, setNotifications] = useState({});

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    setNow(Date.now());
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    const loadOrders = async () => {
      try {
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        const phoneValues = [];
        const user = sessionData.session?.user;
        if (user?.user_metadata?.phone) phoneValues.push(user.user_metadata.phone);
        if (user?.phone) phoneValues.push(user.phone);
        try {
          const saved = window.localStorage.getItem(CUSTOMER_KEY);
          if (saved) {
            const parsed = JSON.parse(saved);
            if (parsed?.phone) phoneValues.push(parsed.phone);
          }
        } catch (storageError) {
          console.error('Unable to read the saved customer phone.', storageError);
        }
        const candidates = [...new Set(phoneValues.flatMap((phone) => {
          const digits = String(phone).replace(/\D/g, '');
          return [String(phone), digits, digits.slice(-10)].filter(Boolean);
        }))];
        if (!candidates.length) {
          if (active) setMessage('Sign in or place an order with this device to see your Mellow order history.');
          return;
        }

        const { data, error } = await supabase.from('orders')
          .select(`id, token_number, payment_status, delivery_date, total_amount, order_items ( quantity, unit_price, menu_items ( name, category ) )`)
          .in('phone', candidates)
          .order('delivery_date', { ascending: false });
        if (error) throw error;
        if (active) {
          setOrders(data ?? []);
          if (!data?.length) setMessage('No orders were found for the phone number saved on this device or account.');
        }
      } catch (error) {
        console.error('Unable to load order history.', error);
        if (active) setMessage('Order history is unavailable right now. Please try again shortly.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadOrders();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!orders.length) return;
    const delivered = {};
    const notify = {};
    try {
      for (const order of orders) {
        if (!delivered[order.delivery_date]) {
          const raw = window.localStorage.getItem(handoffKey(order.delivery_date));
          delivered[order.delivery_date] = raw ? JSON.parse(raw) : {};
        }
        notify[order.delivery_date] = window.localStorage.getItem(`mellow_notify:batch:${order.delivery_date}`) === 'true';
      }
      setHandedOver(delivered);
      setNotifications(notify);
    } catch (error) {
      console.error('Unable to restore order reminders or handoff states.', error);
    }
  }, [orders]);

  const toggleNotify = (deliveryDate) => {
    const next = !notifications[deliveryDate];
    setNotifications((current) => ({ ...current, [deliveryDate]: next }));
    try {
      window.localStorage.setItem(`mellow_notify:batch:${deliveryDate}`, String(next));
    } catch (error) {
      console.error('Unable to save the pickup reminder preference.', error);
    }
  };

  const activeBatchDate = orders
    .filter((order) => {
      const target = pickupAt(order.delivery_date);
      return target !== null && now < target && !handedOver[order.delivery_date]?.[order.id];
    })
    .map((order) => order.delivery_date)
    .sort((left, right) => pickupAt(left) - pickupAt(right))[0];
  const activeBatchTarget = activeBatchDate ? pickupAt(activeBatchDate) : null;
  const empty = !loading && orders.length === 0;

  return (
    <main className={`${styles.doodlePage} ${empty ? 'min-h-screen' : ''} px-4 pt-7 text-app-ink`}>
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.15em] text-app-muted">Your Mellow moments</p>
        <h1 className="mt-1 text-3xl font-extrabold">Orders</h1>
        {!loading && activeBatchDate ? (
          <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl bg-soft-lavender/35 p-4">
            <div>
              <p className="text-sm font-extrabold text-deep-violet">Pickup at 12:00 PM IST · PCCOE Gate 3</p>
              <p aria-live="polite" className="mt-1 font-mono text-sm font-bold text-deep-violet">
                {now ? countdown(activeBatchTarget, now) : 'Loading countdown…'}
              </p>
            </div>
            <button type="button" aria-pressed={Boolean(notifications[activeBatchDate])} onClick={() => toggleNotify(activeBatchDate)} className={`inline-flex min-h-10 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-bold ${notifications[activeBatchDate] ? 'bg-deep-violet text-white' : 'bg-app-surface text-deep-violet'}`}>
              <Bell size={14} />{notifications[activeBatchDate] ? 'Notify Me: On' : 'Notify Me'}
            </button>
          </div>
        ) : null}
        {loading ? <p role="status" className="mt-5 rounded-2xl bg-app-surface p-5 text-sm font-semibold text-app-muted">Looking up your orders…</p>
          : orders.length ? (
            <div className="mt-5 space-y-3">
              {orders.map((order) => {
                const lines = Array.isArray(order.order_items) ? order.order_items : [];
                const target = pickupAt(order.delivery_date);
                const handed = Boolean(handedOver[order.delivery_date]?.[order.id]);
                const delivered = handed || (target !== null && now >= target);
                return (
                  <article key={order.id} className="rounded-2xl bg-app-card p-4 shadow-sm">
                    <Link href={`/order/${order.id}`} className="block">
                      <div className="flex items-start justify-between gap-3">
                        <div><p className="text-xs font-bold uppercase tracking-wide text-app-muted">Meal token</p><h2 className="mt-1 text-xl font-extrabold">#CB-{order.token_number ?? '—'}</h2></div>
                        <span className={`rounded-full px-3 py-1 text-[0.65rem] font-extrabold ${delivered ? 'bg-soft-lavender text-deep-violet' : 'bg-toasted-oat/65 text-deep-violet'}`}>{delivered ? 'Delivered' : String(order.payment_status || 'pending').toUpperCase()}</span>
                      </div>
                      <p className="mt-3 text-xs text-app-muted">{order.delivery_date || 'Pickup date pending'} · {lines.length} {lines.length === 1 ? 'item' : 'items'}</p>
                      <ul className="mt-2 space-y-1">
                        {lines.map((line, index) => {
                          const item = menuItemOf(line);
                          return <li key={`${item?.name || 'item'}-${index}`} className="flex justify-between gap-3 text-sm"><span>{item?.name || 'Menu item'} × {line.quantity}</span><span className="shrink-0 font-semibold text-app-muted">{price((Number(line.unit_price) || 0) * (Number(line.quantity) || 0))}</span></li>;
                        })}
                      </ul>
                      <p className="mt-3 border-t border-app-border pt-3 text-right text-sm font-extrabold">{price(order.total_amount)}</p>
                    </Link>
                    {delivered ? <p className="mt-3 text-xs font-semibold text-app-muted">Pickup handoff complete · PCCOE Gate 3</p> : null}
                  </article>
                );
              })}
            </div>
          ) : (
            <section className="mt-5 rounded-3xl bg-app-card p-7 text-center shadow-sm">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-soft-lavender/60 text-deep-violet"><ClipboardList size={25} /></span>
              <h2 className="mt-4 text-xl font-extrabold">Your order history</h2>
              <p className="mx-auto mt-2 text-sm leading-6 text-app-muted">{message}</p>
              <Link href="/home" className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-grey-brown px-5 py-2.5 text-sm font-extrabold text-white">Explore Menu <ArrowRight size={17} /></Link>
            </section>
          )}
      </div>
    </main>
  );
}
