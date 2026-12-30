'use client';

import Link from 'next/link';
import { useCart } from '@/components/CartProvider';

export default function CartBar() {
  const { getItemCount, getTotal } = useCart();
  const itemCount = getItemCount();

  if (itemCount <= 0) return null;

  return (
    <aside
      aria-label="Cart summary"
      className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-white/15 bg-deep-violet px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] text-white shadow-[0_-8px_24px_rgba(28,28,30,0.12)]"
    >
      <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-4">
        <p aria-live="polite" className="text-sm font-bold sm:text-base">
          {itemCount} {itemCount === 1 ? 'item' : 'items'}
          <span className="mx-1.5 opacity-60">|</span>
          ₹{getTotal()}
        </p>
        <Link
          href="/checkout"
          className="inline-flex min-h-11 items-center justify-center rounded-xl bg-fresh-matcha px-5 py-2 text-sm font-extrabold text-charcoal-ink transition hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          Checkout →
        </Link>
      </div>
    </aside>
  );
}
