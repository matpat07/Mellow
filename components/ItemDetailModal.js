'use client';

import { useEffect, useState } from 'react';
import { useCart } from '@/components/CartProvider';

const BOWL_LAYERS = [
  'Roasted Pumpkin Seeds & Chia',
  'Separate 25g Yogabar Protein Muesli Pouch',
  'Fresh Fruits & Berries',
  'Honey Drizzle',
  '200g Thick Curd',
];

const SANDWICH_LAYERS = [
  'Whole Wheat Bread',
  'Peanut Butter Barrier',
  'Fruit Jam',
  'Peanut Butter Barrier',
  'Whole Wheat Bread',
];

function isSandwich(item) {
  const value = `${item.category ?? ''} ${item.name ?? ''}`.toLowerCase();
  return value.includes('sandwich') || value.includes('pb&j') || value.includes('pbj');
}

function isCombo(item) {
  const value = `${item.category ?? ''} ${item.name ?? ''}`.toLowerCase();
  return value.includes('combo');
}

function getProteinLabel(item) {
  const value = item.protein_grams ?? item.protein_content ?? item.protein;
  if (value !== undefined && value !== null && value !== '') {
    const amount = String(value).trim();
    const withUnit = /g$/i.test(amount) ? amount : `${amount}g`;
    return /protein/i.test(withUnit) ? withUnit : `${withUnit} Protein`;
  }
  if (isSandwich(item)) return '10g Protein';
  return isCombo(item) ? '32g Protein' : '22g Protein';
}

function formatPrice(price) {
  return `₹${Number(price) || 0}`;
}

export default function ItemDetailModal({ item, onClose }) {
  const { addItem, updateNotes } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const available = item.is_available !== false;
  const layers = isSandwich(item) ? SANDWICH_LAYERS : BOWL_LAYERS;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const closeOnEscape = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', closeOnEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [onClose]);

  const handleAdd = () => {
    addItem({ ...item, qty: quantity });
    if (notes.trim()) updateNotes(item.id, notes.trim());
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal-ink/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="item-detail-title"
        className="max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl bg-warm-cream px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-5 shadow-2xl sm:max-h-[88vh] sm:max-w-lg sm:rounded-3xl sm:p-6"
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-toasted-oat sm:hidden" />
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-deep-violet/65">
              {item.category || 'Mellow menu'}
            </p>
            <h2 id="item-detail-title" className="mt-1 text-2xl font-extrabold leading-tight text-deep-violet">
              {item.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close item details"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-toasted-oat bg-white text-deep-violet hover:bg-soft-lavender/30"
          >
            <span aria-hidden="true" className="text-xl leading-none">×</span>
          </button>
        </div>

        <p className="mt-3 text-sm leading-6 text-deep-violet/80">
          {item.description || item.short_description || 'Made fresh with thoughtfully layered ingredients.'}
        </p>
        <span className="mt-3 inline-flex rounded-full bg-soft-lavender px-3 py-1 text-xs font-extrabold text-deep-violet">
          {getProteinLabel(item)}
        </span>

        <div className="mt-5">
          <h3 className="text-sm font-extrabold text-deep-violet">Exploded Layer View</h3>
          <ol className="mt-3 space-y-2">
            {layers.map((layer, index) => (
              <li
                key={`${index}-${layer}`}
                className="flex min-h-11 items-center gap-3 rounded-2xl border border-toasted-oat/70 bg-white/80 px-3 py-2"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-soft-lavender text-xs font-bold text-deep-violet">
                  {index + 1}
                </span>
                <span className="text-sm font-semibold text-deep-violet">{layer}</span>
              </li>
            ))}
          </ol>
          {isCombo(item) ? (
            <p className="mt-2 inline-flex rounded-full border border-toasted-oat bg-white px-3 py-1.5 text-xs font-bold text-deep-violet">
              PB&J Sandwich
            </p>
          ) : null}
        </div>

        <label htmlFor="item-notes" className="mt-5 block text-sm font-bold text-deep-violet">
          Notes or allergies <span className="font-normal text-deep-violet/60">(optional)</span>
        </label>
        <input
          id="item-notes"
          type="text"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="e.g., no banana"
          className="mt-2 min-h-11 w-full rounded-xl border border-toasted-oat bg-white px-3 text-sm text-charcoal-ink outline-none placeholder:text-charcoal-ink/45 focus:border-deep-violet focus:ring-2 focus:ring-soft-lavender"
        />

        <div className="mt-5 flex items-center justify-between gap-4">
          <div className="inline-flex items-center gap-4 rounded-full border border-toasted-oat bg-white px-2 py-1.5">
            <button
              type="button"
              onClick={() => setQuantity((current) => Math.max(1, current - 1))}
              aria-label="Decrease quantity"
              className="flex h-8 w-8 items-center justify-center rounded-full text-lg font-bold text-deep-violet hover:bg-soft-lavender/40"
            >
              −
            </button>
            <span aria-live="polite" className="min-w-4 text-center text-sm font-extrabold text-deep-violet">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((current) => current + 1)}
              aria-label="Increase quantity"
              className="flex h-8 w-8 items-center justify-center rounded-full text-lg font-bold text-deep-violet hover:bg-soft-lavender/40"
            >
              +
            </button>
          </div>
          <span className="text-lg font-extrabold text-deep-violet">
            {formatPrice(Number(item.price) * quantity)}
          </span>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          disabled={!available}
          className="mt-4 min-h-12 w-full rounded-2xl bg-fresh-matcha px-4 py-3 text-sm font-extrabold text-charcoal-ink transition hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-charcoal-ink disabled:cursor-not-allowed disabled:bg-toasted-oat disabled:text-charcoal-ink/70"
        >
          {available ? `Add to Cart — ${formatPrice(Number(item.price) * quantity)}` : 'Sold Out'}
        </button>
      </section>
    </div>
  );
}
