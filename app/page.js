'use client';

import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useCart } from '@/components/CartProvider';
import CartBar from '@/components/CartBar';
import CutoffBanner from '@/components/CutoffBanner';
import MenuCard from '@/components/MenuCard';

const CATEGORIES = ['All', 'Combos', 'Curd Bowls', 'PB&J'];

function getItemGroup(item) {
  const name = String(item.name ?? '').toLowerCase();
  const category = String(item.category ?? '').toLowerCase();
  const value = `${name} ${category}`;

  if (value.includes('combo')) return 'Combos';
  if (value.includes('sandwich') || value.includes('pb&j') || value.includes('pbj')) return 'PB&J';
  if (value.includes('curd') || value.includes('bowl')) return 'Curd Bowls';
  return '';
}

function isCombo(item) {
  return getItemGroup(item) === 'Combos';
}

export default function HomePage() {
  const { addItem } = useCart();
  const [menuItems, setMenuItems] = useState([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let isMounted = true;

    supabase
      .from('menu_items')
      .select('*')
      .order('sort_order', { ascending: true })
      .then(({ data, error }) => {
        if (error) {
          console.error('Unable to load the Mellow menu.', error);
          if (isMounted) {
            setLoadError('We couldn’t load the menu. Please try again shortly.');
            setIsLoading(false);
          }
          return;
        }
        if (isMounted) {
          setMenuItems(data ?? []);
          setIsLoading(false);
        }
      })
      .catch((error) => {
        console.error('Unable to load the Mellow menu.', error);
        if (isMounted) {
          setLoadError('We couldn’t load the menu. Please try again shortly.');
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const visibleItems = useMemo(() => (
    activeCategory === 'All'
      ? menuItems
      : menuItems.filter((item) => getItemGroup(item) === activeCategory)
  ), [activeCategory, menuItems]);
  const comboItem = menuItems.find(isCombo);
  const comboAvailable = comboItem && comboItem.is_available !== false;

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-warm-cream px-4 pb-32 pt-5 text-deep-violet sm:pt-8">
      <div className="mx-auto w-full max-w-4xl">
        <CutoffBanner />

        <section
          aria-labelledby="featured-combo-title"
          className="mt-5 overflow-hidden rounded-3xl border border-soft-lavender bg-soft-lavender/70 p-5 shadow-sm sm:mt-7 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-7"
        >
          <div className="max-w-xl">
            <span className="inline-flex rounded-full bg-deep-violet px-3 py-1 text-[0.68rem] font-extrabold uppercase tracking-[0.14em] text-white">
              Best value · 32g protein
            </span>
            <h1 id="featured-combo-title" className="mt-3 text-2xl font-extrabold leading-tight text-deep-violet sm:text-3xl">
              Curd Bowl + PB&J Combo
            </h1>
            <p className="mt-2 text-sm font-semibold text-deep-violet/80 sm:text-base">
              ₹180 <span className="mx-1 opacity-50">·</span> Save ₹15 <span className="mx-1 opacity-50">·</span> 32g Protein
            </p>
          </div>
          <button
            type="button"
            disabled={!comboAvailable}
            onClick={() => {
              if (comboItem) addItem(comboItem);
            }}
            className="mt-5 min-h-12 w-full rounded-2xl bg-fresh-matcha px-5 py-3 text-sm font-extrabold text-charcoal-ink transition hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-charcoal-ink disabled:cursor-not-allowed disabled:bg-toasted-oat disabled:text-charcoal-ink/70 sm:mt-0 sm:w-auto sm:shrink-0"
          >
            {comboAvailable ? '+ Add Combo' : comboItem ? 'Sold Out' : 'Combo unavailable'}
          </button>
        </section>

        <section aria-label="Menu" className="mt-7">
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-deep-violet/60">Made fresh for you</p>
              <h2 className="mt-1 text-2xl font-extrabold text-deep-violet">Today’s menu</h2>
            </div>
          </div>

          <div
            role="group"
            aria-label="Filter menu by category"
            className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-3 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
          >
            {CATEGORIES.map((category) => {
              const isActive = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setActiveCategory(category)}
                  className={`min-h-10 shrink-0 rounded-full border px-4 py-2 text-sm font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-violet ${
                    isActive
                      ? 'border-deep-violet bg-deep-violet text-white'
                      : 'border-toasted-oat bg-white/70 text-deep-violet hover:bg-soft-lavender/40'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          {loadError ? (
            <p role="alert" className="mt-3 rounded-2xl border border-toasted-oat bg-white/80 p-4 text-sm font-semibold text-deep-violet">
              {loadError}
            </p>
          ) : isLoading ? (
            <p role="status" className="mt-3 py-8 text-center text-sm font-semibold text-deep-violet/70">
              Loading the fresh menu…
            </p>
          ) : visibleItems.length > 0 ? (
            <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
              {visibleItems.map((item) => <MenuCard key={item.id} item={item} />)}
            </div>
          ) : (
            <p className="mt-3 rounded-2xl border border-toasted-oat bg-white/70 p-5 text-center text-sm font-semibold text-deep-violet/75">
              No items in this category just yet.
            </p>
          )}
        </section>
      </div>

      <CartBar />
    </main>
  );
}
