'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Minus, Plus, Tag, Trash2 } from 'lucide-react';
import LoginModal from '@/components/LoginModal';
import { useCart } from '@/components/CartProvider';
import { supabase } from '@/lib/supabaseClient';
import { getProductImage } from '@/components/menu-utils';

function getMidnightCountdown(now) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  const nextMidnight = Date.UTC(
    Number(values.year),
    Number(values.month) - 1,
    Number(values.day) + 1,
  ) - 330 * 60 * 1000;
  const totalSeconds = Math.max(0, Math.floor((nextMidnight - now.getTime()) / 1000));
  const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
  const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}

function formatPrice(value) {
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(Number(value) || 0)}`;
}

export default function CartPage() {
  const router = useRouter();
  const { items, updateQty, getTotal, getItemCount } = useCart();
  const [loginOpen, setLoginOpen] = useState(false);
  const [countdown, setCountdown] = useState('--:--:--');
  const [coupon, setCoupon] = useState('');
  const [couponMessage, setCouponMessage] = useState('');
  const subtotal = getTotal();
  const taxes = 0;
  const deliveryFee = 0;
  const grandTotal = subtotal + taxes + deliveryFee;

  useEffect(() => {
    const update = () => setCountdown(getMidnightCountdown(new Date()));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const continueToCheckout = async () => {
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      console.error('Unable to verify sign-in before checkout.', error);
      setCouponMessage('Could not verify your account. Please try again.');
      return;
    }
    if (data.session) {
      router.push('/checkout');
      return;
    }
    setLoginOpen(true);
  };

  if (getItemCount() === 0) {
    return (
      <main className="flex min-h-[calc(100svh-5rem)] items-center justify-center bg-app-bg px-4 py-10 text-app-ink">
        <section className="w-full rounded-[2rem] border border-app-border bg-app-surface p-7 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-soft-lavender/60 text-2xl">🥣</div>
          <h1 className="mt-4 text-2xl font-extrabold text-deep-violet">Your cart is waiting</h1>
          <p className="mt-2 text-sm leading-6 text-app-muted">Find a fresh bowl or sandwich to make your next break a little better.</p>
          <Link href="/home" className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-grey-brown px-4 py-3 text-sm font-extrabold text-white hover:bg-deep-violet">
            Explore Menu
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100svh-5rem)] bg-app-bg px-4 pb-8 pt-5 text-app-ink">
      <div>
        <Link href="/home" className="inline-flex items-center gap-2 rounded-full p-2 text-app-muted hover:bg-soft-lavender/30">
          <ArrowLeft size={20} /><span className="text-sm font-bold">Back to menu</span>
        </Link>
        <header className="mt-2">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-grey-brown">Almost yours</p>
          <h1 className="mt-1 text-3xl font-extrabold text-app-ink">Your Cart <span className="text-lg text-app-muted">({getItemCount()})</span></h1>
        </header>

        <div className="mt-5 grid gap-4">
          <section aria-label="Cart items" className="space-y-3">
            {items.map((item) => (
              <article key={item.id} className="flex items-center gap-3 rounded-2xl border border-app-border bg-app-card p-3 shadow-sm">
                <img src={getProductImage(item)} alt="" className="h-20 w-20 shrink-0 rounded-xl object-cover" />
                <div className="min-w-0 flex-1">
                  <h2 className="line-clamp-2 text-sm font-extrabold text-app-ink">{item.name}</h2>
                  {item.notes ? <p className="mt-1 line-clamp-1 text-[0.68rem] text-app-muted">{item.notes}</p> : null}
                  <p className="mt-2 text-sm font-extrabold text-app-ink">{formatPrice(item.price)}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1 rounded-full border border-app-border bg-app-bg p-1">
                  <button type="button" aria-label={`Decrease ${item.name}`} onClick={() => updateQty(item.id, item.qty - 1)} className="flex h-8 w-8 items-center justify-center rounded-full text-app-muted hover:bg-soft-lavender/40">
                    {item.qty === 1 ? <Trash2 size={14} /> : <Minus size={15} />}
                  </button>
                  <span className="min-w-4 text-center text-xs font-extrabold">{item.qty}</span>
                  <button type="button" aria-label={`Increase ${item.name}`} onClick={() => updateQty(item.id, item.qty + 1)} className="flex h-8 w-8 items-center justify-center rounded-full text-app-muted hover:bg-soft-lavender/40">
                    <Plus size={15} />
                  </button>
                </div>
              </article>
            ))}
          </section>

          <aside className="h-fit rounded-3xl border border-app-border bg-app-card p-5 shadow-sm">
            <h2 className="text-lg font-extrabold text-app-ink">Bill Summary</h2>
            <div className="mt-4 flex items-center gap-2 border-b border-app-border pb-4">
              <Tag size={18} className="text-grey-brown" />
              <input
                type="text"
                value={coupon}
                onChange={(event) => {
                  setCoupon(event.target.value);
                  setCouponMessage('');
                }}
                aria-label="Coupon code"
                placeholder="Apply coupon"
                className="min-w-0 flex-1 bg-transparent text-sm text-app-ink outline-none placeholder:text-app-muted"
              />
              <button type="button" onClick={() => setCouponMessage(coupon.trim() ? 'No coupons are active right now.' : 'Enter a coupon code first.')} className="text-xs font-extrabold uppercase tracking-wide text-deep-violet">Apply</button>
            </div>
            {couponMessage ? <p role="status" className="mt-2 text-xs font-semibold text-app-muted">{couponMessage}</p> : null}

            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-app-muted">Item Total</dt><dd className="font-semibold">{formatPrice(subtotal)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-app-muted">Taxes and Charges</dt><dd className="font-semibold">{formatPrice(taxes)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-app-muted">Delivery Fee</dt><dd className="font-semibold">{formatPrice(deliveryFee)}</dd></div>
              <div className="flex justify-between gap-3 border-t border-app-border pt-3 text-base font-extrabold text-app-ink"><dt>Grand Total</dt><dd>{formatPrice(grandTotal)}</dd></div>
            </dl>
            <div className="mt-5 rounded-2xl bg-app-bg px-3 py-2.5 text-center">
              <p className="text-[0.68rem] font-semibold text-app-muted">Pre-order window closes in</p>
              <p aria-live="polite" className="mt-0.5 font-mono text-lg font-extrabold text-deep-violet">{countdown} <span className="font-sans text-xs">IST</span></p>
            </div>
            <p className="mt-3 text-center text-[0.68rem] leading-5 text-app-muted">Pickup tomorrow at 12 PM · PCCOE Gate 3</p>
            <button type="button" onClick={continueToCheckout} className="mt-4 min-h-12 w-full rounded-xl bg-grey-brown px-4 py-3 text-sm font-extrabold text-white transition hover:bg-deep-violet">
              Place Order : {formatPrice(grandTotal)}
            </button>
            <p className="mt-2 text-center text-[0.62rem] text-app-muted">Taxes and delivery are currently ₹0. The checkout total matches your item total.</p>
          </aside>
        </div>
      </div>
      <LoginModal
        isOpen={loginOpen}
        onClose={() => setLoginOpen(false)}
        onSuccess={() => {
          setLoginOpen(false);
          router.push('/checkout');
        }}
      />
    </main>
  );
}
