'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';

function formatPrice(value) {
  const amount = Number(value);
  return `₹${Number.isFinite(amount) ? new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
  }).format(amount) : '0'}`;
}

function formatDeliveryDate(value) {
  if (!value) return 'Date to be confirmed';

  const datePart = String(value).slice(0, 10);
  const [year, month, day] = datePart.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, 12));
  if (Number.isNaN(date.getTime())) return String(value);

  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function getMenuItem(lineItem) {
  return Array.isArray(lineItem.menu_items) ? lineItem.menu_items[0] : lineItem.menu_items;
}

function getTotal(order, lineItems) {
  if (order.total_amount !== undefined && order.total_amount !== null) {
    return order.total_amount;
  }
  return lineItems.reduce(
    (total, lineItem) => total + (Number(lineItem.unit_price) || 0) * (Number(lineItem.quantity) || 0),
    0,
  );
}

function OrderFallback({ orderId, isNotFound }) {
  return (
    <main className="flex min-h-[calc(100vh-4rem)] w-full items-center justify-center bg-warm-cream px-4 py-10">
      <section className="w-full max-w-lg rounded-3xl border border-toasted-oat/80 bg-white/85 p-6 text-center shadow-sm sm:p-9">
        <span aria-hidden="true" className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-soft-lavender text-2xl">
          🥣
        </span>
        <h1 className="mt-4 text-2xl font-extrabold text-deep-violet">
          {isNotFound ? 'Order not found' : 'Thanks for your order'}
        </h1>
        <p className="mt-2 text-sm leading-6 text-deep-violet/75">
          {isNotFound
            ? 'We couldn’t find the order details. Your order may still have been received.'
            : 'We can’t display the order details right now, but your order may still have been received.'}
          {' '}Check your WhatsApp or email for an update, or contact Mellow at PCCOE Gate 3.
        </p>
        <p className="mt-4 rounded-xl bg-warm-cream px-3 py-2 text-xs font-semibold text-deep-violet/75">
          Order ID: <span className="break-all font-bold text-deep-violet">{orderId}</span>
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-2xl bg-fresh-matcha px-5 py-3 text-sm font-extrabold text-charcoal-ink transition hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-charcoal-ink"
        >
          Back to Menu
        </Link>
      </section>
    </main>
  );
}

export default function OrderPage() {
  const params = useParams();
  const rawId = params?.id;
  const orderId = Array.isArray(rawId) ? rawId[0] : rawId;
  const [order, setOrder] = useState(null);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    if (!orderId) {
      setStatus('not-found');
      return undefined;
    }

    let isMounted = true;
    setStatus('loading');

    supabase
      .from('orders')
      .select(`
        id,
        token_number,
        payment_status,
        delivery_date,
        customer_name,
        phone,
        department_year,
        total_amount,
        razorpay_payment_id,
        order_items (
          id,
          quantity,
          unit_price,
          notes,
          menu_items ( name, category, protein_label )
        )
      `)
      .eq('id', orderId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!isMounted) return;
        if (error) {
          console.error('Unable to load order details.', error);
          setStatus('unavailable');
          return;
        }
        if (!data) {
          setStatus('not-found');
          return;
        }

        setOrder(data);
        setStatus('loaded');
      })
      .catch((error) => {
        console.error('Unable to load order details.', error);
        if (isMounted) setStatus('unavailable');
      });

    return () => {
      isMounted = false;
    };
  }, [orderId]);

  if (status === 'loading') {
    return (
      <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-warm-cream px-4 py-10">
        <p role="status" className="rounded-2xl border border-toasted-oat bg-white/80 px-5 py-4 text-sm font-semibold text-deep-violet">
          Loading your order…
        </p>
      </main>
    );
  }

  if (status === 'not-found' || status === 'unavailable') {
    return <OrderFallback orderId={orderId || 'Unavailable'} isNotFound={status === 'not-found'} />;
  }

  const lineItems = Array.isArray(order.order_items) ? order.order_items : [];
  const paymentStatus = String(order.payment_status || 'pending').toUpperCase();
  const isPaid = paymentStatus === 'PAID';

  return (
    <main className="w-full bg-warm-cream px-4 pb-10 pt-6 text-deep-violet sm:pt-9">
      <div className="mx-auto w-full max-w-2xl">
        <section aria-labelledby="token-title" className="overflow-hidden rounded-3xl bg-deep-violet p-5 text-white shadow-lg sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/70">Your Mellow meal token</p>
              <h1 id="token-title" className="mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl">
                #CB-{order.token_number ?? '—'}
              </h1>
            </div>
            <span className={`rounded-full px-3 py-1.5 text-xs font-extrabold tracking-wide ${
              isPaid ? 'bg-fresh-matcha text-charcoal-ink' : 'bg-soft-lavender text-deep-violet'
            }`}>
              {paymentStatus}
            </span>
          </div>

          <div className="mt-6 grid gap-3 border-t border-white/20 pt-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold text-white/65">Pickup window</p>
              <p className="mt-1 font-bold">Afternoon Break</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-white/65">Pickup location</p>
              <p className="mt-1 font-bold">PCCOE Gate 3 (near Girls Mess)</p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs font-semibold text-white/65">Pickup date</p>
              <p className="mt-1 font-bold">{formatDeliveryDate(order.delivery_date)}</p>
            </div>
          </div>
        </section>

        <section aria-labelledby="receipt-title" className="mt-5 rounded-3xl border border-toasted-oat/80 bg-white/90 p-5 shadow-sm sm:p-7">
          <div className="flex items-start justify-between gap-3 border-b border-toasted-oat/70 pb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-deep-violet/60">Mellow · E-Bill</p>
              <h2 id="receipt-title" className="mt-1 text-xl font-extrabold text-deep-violet">Order receipt</h2>
            </div>
            <p className="max-w-40 break-all text-right text-xs font-semibold text-deep-violet/65">
              Order ID<br />
              <span className="text-deep-violet">{order.id}</span>
            </p>
          </div>

          <dl className="grid grid-cols-1 gap-x-6 gap-y-3 border-b border-toasted-oat/70 py-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold text-deep-violet/60">Customer</dt>
              <dd className="mt-0.5 break-words font-bold text-deep-violet">{order.customer_name || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-deep-violet/60">WhatsApp</dt>
              <dd className="mt-0.5 font-bold text-deep-violet">{order.phone || '—'}</dd>
            </div>
            {order.department_year ? (
              <div>
                <dt className="text-xs font-semibold text-deep-violet/60">Department / Year</dt>
                <dd className="mt-0.5 font-bold text-deep-violet">{order.department_year}</dd>
              </div>
            ) : null}
          </dl>

          <div className="pt-4">
            <div className="grid grid-cols-[minmax(0,1fr)_auto_auto_auto] gap-2 border-b border-toasted-oat/60 pb-2 text-[0.62rem] font-bold uppercase tracking-wide text-deep-violet/60 sm:gap-3 sm:text-[0.68rem]">
              <span>Item</span>
              <span className="text-right">Qty</span>
              <span className="text-right">Unit</span>
              <span className="text-right">Total</span>
            </div>
            <ul className="divide-y divide-toasted-oat/50">
              {lineItems.map((lineItem, index) => {
                const menuItem = getMenuItem(lineItem);
                const quantity = Number(lineItem.quantity) || 0;
                const unitPrice = Number(lineItem.unit_price) || 0;

                return (
                  <li key={lineItem.id ?? `${menuItem?.name || 'item'}-${index}`} className="grid grid-cols-[minmax(0,1fr)_auto_auto_auto] items-start gap-2 py-3 text-sm sm:gap-3">
                    <div className="min-w-0">
                      <p className="break-words font-bold text-deep-violet">{menuItem?.name || 'Menu item'}</p>
                      {menuItem?.category || menuItem?.protein_label ? (
                        <p className="mt-0.5 text-xs text-deep-violet/60">
                          {[menuItem.category, menuItem.protein_label].filter(Boolean).join(' · ')}
                        </p>
                      ) : null}
                      {lineItem.notes ? (
                        <p className="mt-1 break-words text-xs text-deep-violet/70">
                          Notes: {lineItem.notes}
                        </p>
                      ) : null}
                    </div>
                    <span className="text-right font-semibold text-deep-violet">{quantity}</span>
                    <span className="text-right font-semibold text-deep-violet">
                      {formatPrice(unitPrice)}
                    </span>
                    <span className="text-right font-semibold text-deep-violet">
                      {formatPrice(unitPrice * quantity)}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="mt-2 border-t border-toasted-oat/70 pt-4">
            <div className="flex items-center justify-between gap-4 text-lg font-extrabold text-deep-violet">
              <span>Total Paid</span>
              <span>{formatPrice(getTotal(order, lineItems))}</span>
            </div>
            {order.razorpay_payment_id ? (
              <p className="mt-3 break-all text-xs text-deep-violet/65">
                Razorpay payment ID: <span className="font-semibold text-deep-violet">{order.razorpay_payment_id}</span>
              </p>
            ) : null}
          </div>
        </section>

        <div className="no-print mt-5 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-12 rounded-2xl bg-fresh-matcha px-4 py-3 text-sm font-extrabold text-charcoal-ink transition hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-charcoal-ink"
          >
            Download / Print Bill
          </button>
          <a
            href="#"
            className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-deep-violet/25 bg-white/75 px-4 py-3 text-sm font-bold text-deep-violet transition hover:bg-soft-lavender/35 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-violet"
          >
            Join WhatsApp Update Group
          </a>
          <Link
            href="/"
            className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-toasted-oat bg-white/75 px-4 py-3 text-sm font-bold text-deep-violet transition hover:bg-soft-lavender/35 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-violet sm:col-span-2"
          >
            Back to Menu
          </Link>
        </div>
      </div>
    </main>
  );
}
