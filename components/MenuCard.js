'use client';

import { useCallback, useState } from 'react';
import { useCart } from '@/components/CartProvider';
import ItemDetailModal from '@/components/ItemDetailModal';

function getCategoryLabel(category) {
  const normalized = String(category ?? '').toLowerCase();
  if (normalized.includes('combo')) return 'Combo';
  if (normalized.includes('sandwich') || normalized.includes('pb&j') || normalized.includes('pbj')) return 'PB&J';
  if (normalized.includes('bowl') || normalized.includes('curd')) return 'Curd Bowl';
  return category || 'Mellow menu';
}

function getProteinLabel(item) {
  const value = item.protein_grams ?? item.protein_content ?? item.protein;
  if (value !== undefined && value !== null && value !== '') {
    const amount = String(value).trim();
    const withUnit = /g$/i.test(amount) ? amount : `${amount}g`;
    return /protein/i.test(withUnit) ? withUnit : `${withUnit} Protein`;
  }
  const text = `${item.category ?? ''} ${item.name ?? ''}`.toLowerCase();
  if (text.includes('combo')) return '32g Protein';
  if (text.includes('sandwich') || text.includes('pb&j') || text.includes('pbj')) return '10g Protein';
  return '22g Protein';
}

export default function MenuCard({ item }) {
  const { items, addItem, updateQty } = useCart();
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const cartItem = items.find((entry) => entry.id === item.id);
  const quantity = Number(cartItem?.qty) || 0;
  const available = item.is_available !== false;
  const closeDetails = useCallback(() => setIsDetailOpen(false), []);

  return (
    <>
      <article className="flex h-full flex-col rounded-3xl border border-toasted-oat/80 bg-white/85 p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-5">
        <button
          type="button"
          onClick={() => setIsDetailOpen(true)}
          className="flex flex-1 flex-col text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-deep-violet"
          aria-label={`View details for ${item.name}`}
        >
          <span className="inline-flex w-fit rounded-full border border-toasted-oat/70 bg-warm-cream px-2.5 py-1 text-[0.68rem] font-bold text-deep-violet">
            {getCategoryLabel(item.category)}
          </span>
          <span className="mt-3 text-lg font-extrabold leading-snug text-deep-violet">
            {item.name}
          </span>
          <span className="mt-1.5 line-clamp-2 text-sm leading-5 text-deep-violet/75">
            {item.description || item.short_description || 'Made fresh with thoughtfully layered ingredients.'}
          </span>
          <span className="mt-3 inline-flex w-fit rounded-full bg-soft-lavender px-2.5 py-1 text-xs font-extrabold text-deep-violet">
            {getProteinLabel(item)}
          </span>
        </button>

        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="text-lg font-extrabold text-deep-violet">
            ₹{Number(item.price) || 0}
          </span>
          {!available ? (
            <span className="rounded-full bg-toasted-oat/40 px-3 py-2 text-xs font-bold text-charcoal-ink/70">
              Sold Out
            </span>
          ) : quantity > 0 ? (
            <div className="inline-flex items-center gap-2 rounded-full border border-toasted-oat bg-warm-cream p-1">
              <button
                type="button"
                onClick={() => updateQty(item.id, quantity - 1)}
                aria-label={`Remove one ${item.name}`}
                className="flex h-8 w-8 items-center justify-center rounded-full text-lg font-bold text-deep-violet hover:bg-soft-lavender/50"
              >
                −
              </button>
              <span aria-live="polite" className="min-w-4 text-center text-sm font-extrabold text-deep-violet">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => updateQty(item.id, quantity + 1)}
                aria-label={`Add one ${item.name}`}
                className="flex h-8 w-8 items-center justify-center rounded-full text-lg font-bold text-deep-violet hover:bg-soft-lavender/50"
              >
                +
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => addItem(item)}
              className="min-h-10 rounded-full bg-fresh-matcha px-4 py-2 text-sm font-extrabold text-charcoal-ink transition hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-charcoal-ink"
            >
              + Add
            </button>
          )}
        </div>
      </article>
      {isDetailOpen ? <ItemDetailModal item={item} onClose={closeDetails} /> : null}
    </>
  );
}
