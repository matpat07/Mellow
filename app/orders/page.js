'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ClipboardList } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

function getMenuItem(lineItem) {
  return Array.isArray(lineItem.menu_items) ? lineItem.menu_items[0] : lineItem.menu_items;
}

function formatPrice(value) {
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(Number(value) || 0)}`;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasPhone, setHasPhone] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    const loadOrders = async () => {
      try {
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        const user = sessionData.session?.user;
        if (!user) {
          if (active) {
            setMessage('Sign in to view orders associated with your account.');
            setLoading(false);
          }
          return;
        }

        const phoneValue = user.user_metadata?.phone || user.phone || '';
        const digits = String(phoneValue).replace(/\D/g, '');
        const phoneCandidates = [...new Set([String(phoneValue), digits, digits.slice(-10)].filter(Boolean))];
        if (active) setHasPhone(phoneCandidates.length > 0);
        if (phoneCandidates.length === 0) {
          if (active) {
            setMessage('Orders are not linked to this account yet. Add the same phone number used at checkout to your account to see order history.');
            setLoading(false);
          }
          return;
        }

        const { data, error: queryError } = await supabase
          .from('orders')
          .select(`
            id,
            token_number,
            payment_status,
            delivery_date,
            total_amount,
            order_items (
              quantity,
              unit_price,
              menu_items ( name, category )
            )
          `)
          .in('phone', phoneCandidates)
          .order('delivery_date', { ascending: false });

        if (queryError) throw queryError;
        if (active) {
          setOrders(data ?? []);
          if (!data?.length) {
            setMessage('No orders were found for the phone number on your account.');
          }
        }
      } catch (error) {
        console.error('Unable to load order history.', error);
        if (active) setMessage('Order history is unavailable right now. You can still check your WhatsApp for pickup updates.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadOrders();
    return () => { active = false; };
  }, []);

  return (
    <main className="min-h-[calc(100svh-5rem)] bg-app-bg px-4 py-7 text-app-ink">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.15em] text-app-muted">Your Mellow moments</p>
        <h1 className="mt-1 text-3xl font-extrabold text-app-ink">Orders</h1>
        {loading ? (
          <p role="status" className="mt-5 rounded-2xl border border-app-border bg-app-surface p-5 text-sm font-semibold text-app-muted">Looking up your orders…</p>
        ) : orders.length ? (
          <div className="mt-5 space-y-3">
            {orders.map((order) => {
              const items = Array.isArray(order.order_items) ? order.order_items : [];
              return (
                <Link key={order.id} href={`/order/${order.id}`} className="block rounded-2xl border border-app-border bg-app-card p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-app-muted">Meal token</p>
                      <h2 className="mt-1 text-xl font-extrabold text-app-ink">#CB-{order.token_number ?? '—'}</h2>
                    </div>
                    <span className="rounded-full bg-soft-lavender/60 px-3 py-1 text-[0.65rem] font-extrabold text-deep-violet">
                      {String(order.payment_status || 'pending').toUpperCase()}
                    </span>
                  </div>
                  <p className="mt-3 text-xs text-app-muted">{order.delivery_date || 'Pickup date pending'} · {items.length} {items.length === 1 ? 'item' : 'items'}</p>
                  <ul className="mt-2 space-y-1">
                    {items.map((lineItem, index) => {
                      const menuItem = getMenuItem(lineItem);
                      return (
                        <li key={`${menuItem?.name || 'item'}-${index}`} className="flex justify-between gap-3 text-sm">
                          <span className="text-app-ink">{menuItem?.name || 'Menu item'} × {lineItem.quantity}</span>
                          <span className="shrink-0 font-semibold text-app-muted">{formatPrice(Number(lineItem.unit_price) * Number(lineItem.quantity))}</span>
                        </li>
                      );
                    })}
                  </ul>
                  <p className="mt-3 border-t border-app-border pt-3 text-right text-sm font-extrabold text-app-ink">{formatPrice(order.total_amount)}</p>
                </Link>
              );
            })}
          </div>
        ) : (
          <section className="mt-5 rounded-3xl border border-app-border bg-app-card p-7 text-center shadow-sm">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-soft-lavender/60 text-deep-violet"><ClipboardList size={25} /></span>
            <h2 className="mt-4 text-xl font-extrabold text-app-ink">
              {hasPhone ? 'No Mellow orders yet' : 'Your order history'}
            </h2>
            <p className="mx-auto mt-2 text-sm leading-6 text-app-muted">{message}</p>
            <Link href="/home" className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-grey-brown px-5 py-2.5 text-sm font-extrabold text-white">
              Explore Menu <ArrowRight size={17} />
            </Link>
            <p className="mt-3 text-[0.68rem] text-app-muted">Past guest orders may not be linked to your sign-in yet.</p>
          </section>
        )}
      </div>
    </main>
  );
}
