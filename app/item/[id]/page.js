'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, ChevronDown, Minus, Plus, Star } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { useCart } from '@/components/CartProvider';
import { getCategoryLabel, getMenuGroup, getProtein, isAvailable } from '@/components/menu-utils';
import styles from '@/components/AppShell.module.css';

function getLayerImage(item) {
  const name = String(item?.name ?? '').trim().toLowerCase();
  if (name === 'fruit & nut yogurt bowl') return '/images/layers-fruit-detail.webp';
  if (name === 'choco almond yogurt bowl') return '/images/layers-chocolate-detail.webp';
  if (name === 'classic pbj sandwich') return '/images/layers-sandwich-pbj-detail.webp';
  if (name === 'choco pb banana sandwich') return '/images/layers-sandwich-banana-detail.webp';
  return getMenuGroup(item) === 'Sandwiches'
    ? '/images/layers-sandwich.webp'
    : '/images/layers-chocolate-detail.webp';
}

function getLayers(item) {
  if (getMenuGroup(item) === 'Sandwiches') {
    return ['Whole wheat bread', 'Peanut butter barrier', 'Fruit jam or banana', 'Peanut butter barrier', 'Whole wheat bread'];
  }
  return ['Fresh fruit & berries', 'Honey drizzle', 'Chia seeds', 'Granola crunch', '200g thick curd'];
}

export default function ItemDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { addItem, items } = useCart();
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id;
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [showLayers, setShowLayers] = useState(false);

  useEffect(() => {
    if (!id) return undefined;
    let active = true;
    supabase.from('menu_items').select('*').eq('id', id).maybeSingle()
      .then(({ data, error: queryError }) => {
        if (!active) return;
        if (queryError) {
          console.error('Unable to load item details.', queryError);
          setError('We couldn’t load this menu item right now.');
        } else if (!data) {
          setError('This menu item could not be found.');
        } else {
          setItem(data);
        }
        setLoading(false);
      })
      .catch((queryError) => {
        console.error('Unable to load item details.', queryError);
        if (active) {
          setError('We couldn’t load this menu item right now.');
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, [id]);

  const goBack = useCallback(() => router.push('/home'), [router]);

  if (loading || error || !item) {
    return (
      <main className={`${styles.doodlePage} px-4 pt-8 text-app-ink`}>
        <div>
          <button type="button" onClick={goBack} className="mb-6 flex items-center gap-2 text-sm font-bold text-app-muted">
            <ArrowLeft size={19} /> Back to menu
          </button>
          <div className="rounded-3xl border border-app-border bg-app-surface p-8 text-center">
            <p role={loading ? 'status' : 'alert'} className="font-semibold text-app-ink">
              {loading ? 'Finding your Mellow pick…' : error}
            </p>
            {!loading ? <Link href="/home" className="mt-4 inline-block font-bold text-deep-violet underline">Explore the menu</Link> : null}
          </div>
        </div>
      </main>
    );
  }

  const group = getMenuGroup(item);
  const cartQty = Number(items.find((entry) => entry.id === item.id)?.qty) || 0;
  const available = isAvailable(item);
  const total = (Number(item.price) || 0) * quantity;

  return (
    <main className={`${styles.doodlePage} px-4 pt-4 text-app-ink`}>
      <div>
        <button type="button" onClick={goBack} className="mb-4 inline-flex items-center gap-2 rounded-full p-2 text-app-muted hover:bg-soft-lavender/30">
          <ArrowLeft aria-hidden="true" size={21} /><span className="text-sm font-bold">Back to menu</span>
        </button>

        <section className="grid overflow-hidden rounded-[2rem] bg-app-surface shadow-sm">
          <div className="relative min-h-[29rem] overflow-hidden bg-toasted-oat/35 p-4">
            <div className="absolute inset-0 rounded-b-[45%] bg-soft-lavender/30" />
            <div className="relative mx-auto flex w-full flex-col items-center">
              <p className="mt-3 text-xs font-extrabold uppercase tracking-[0.16em] text-app-muted">{getCategoryLabel(item)}</p>
              <h1 className="font-display mt-1 text-center text-3xl font-bold leading-tight tracking-tight text-app-ink">{item.name}</h1>
              <span className="mt-2 rounded-full bg-warm-cream px-3 py-1 text-xs font-extrabold text-deep-violet">{getProtein(item)}</span>
              <img src={getLayerImage(item)} alt={`${item.name} shown as separated ingredients`} className="relative z-10 mx-auto mt-2 h-[280px] w-full max-w-[320px] object-contain" />
            </div>
          </div>

          <div className="flex flex-col p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-app-muted">{group}</p>
                <h2 className="mt-1 text-2xl font-extrabold leading-tight text-app-ink">{item.name}</h2>
              </div>
              <span className="shrink-0 text-lg font-extrabold text-deep-violet">₹{Number(item.price) || 0}</span>
            </div>
            <p className="mt-3 text-sm leading-6 text-app-muted">{item.description}</p>
            <div className="mt-3 flex items-center gap-1 text-app-muted" aria-label="Rated 4.5 out of 5">
              {[1, 2, 3, 4, 5].map((star) => <Star key={star} size={15} fill={star === 5 ? 'none' : 'currentColor'} />)}
              <span className="ml-1 text-xs font-semibold text-app-muted">4.5</span>
            </div>

            <div className="mt-4">
              <button
                type="button"
                aria-expanded={showLayers}
                onClick={() => setShowLayers((current) => !current)}
                className="flex min-h-11 w-full items-center justify-between rounded-xl bg-app-surface px-3 text-left text-sm font-extrabold text-deep-violet shadow-sm"
              >
                A little layer by layer
                <ChevronDown size={18} className={`transition-transform ${showLayers ? 'rotate-180' : ''}`} />
              </button>
              {showLayers ? (
                <ol className="mt-3 space-y-2">
                  {getLayers(item).map((layer, index) => (
                    <li key={layer} className="flex items-center gap-3 rounded-xl bg-app-bg px-3 py-2.5 text-sm font-semibold text-app-ink">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-soft-lavender/70 text-xs font-extrabold text-deep-violet">{index + 1}</span>
                      {layer}
                    </li>
                  ))}
                </ol>
              ) : null}
            </div>

            {cartQty ? <p className="mt-4 text-xs font-semibold text-app-muted">{cartQty} currently in your cart</p> : null}
            <div className="mt-auto pt-6">
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-app-border text-app-muted hover:bg-soft-lavender/30"
                >
                  <Minus size={17} />
                </button>
                <span aria-live="polite" className="text-sm font-extrabold text-app-ink">{quantity}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((current) => current + 1)}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-app-border text-app-muted hover:bg-soft-lavender/30"
                >
                  <Plus size={17} />
                </button>
                <button
                  type="button"
                  disabled={!available}
                  onClick={() => {
                    addItem({ ...item, qty: quantity });
                    router.push('/cart');
                  }}
                  className="ml-2 min-h-12 flex-1 rounded-xl bg-deep-violet px-4 py-3 text-sm font-extrabold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:bg-app-border disabled:text-app-muted"
                >
                  {available ? `Order for ₹${total}` : 'Sold out'}
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
