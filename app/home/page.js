'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Moon, Sun } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { useCart } from '@/components/CartProvider';
import { useTheme } from '@/components/ThemeProvider';
import CutoffBanner from '@/components/CutoffBanner';
import { getCategoryLabel, getMenuGroup, getProductImage, getProtein, isAvailable } from '@/components/menu-utils';

const CATEGORY_FILTERS = ['All', 'Yogurt Bowls', 'Sandwiches', 'Combos'];
const PROMOS = [
  { title: 'Hit your daily protein goals.', badge: 'A delicious way to power your break.', image: '/images/bowl-fruit.webp', link: '/combo', action: 'Explore Combos' },
  { title: '100% fresh, every day.', badge: 'Small-batch prep every morning.', image: '/images/bowl-chocolate.webp', link: '/how-it-works', action: 'How it works' },
  { title: 'Fixed pre-order.', badge: 'Order today. Pick up tomorrow at noon.', image: '/images/combo.webp', link: '/how-it-works', action: 'Learn more' },
  { title: 'A little goodness goes fast.', badge: 'Order before today’s window closes.', image: '/images/layers-fruit.webp', link: '/cart', action: 'View your cart' },
];

function getFirstName(user) {
  const displayName = user?.user_metadata?.full_name || user?.user_metadata?.name;
  if (displayName) return displayName.trim().split(/\s+/)[0];
  if (user?.email) return user.email.split('@')[0];
  return 'there';
}

function MenuTile({ item, onAdd }) {
  const combo = getMenuGroup(item) === 'Combos';
  const available = isAvailable(item);
  return (
    <article className="group relative flex w-64 shrink-0 flex-col overflow-hidden rounded-[2rem] border border-app-border bg-app-card shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
      <Link href={combo ? '/combo' : `/item/${item.id}`} className="block">
        <div className="relative h-60 overflow-hidden rounded-t-[9rem] bg-toasted-oat/45 p-2 pt-5">
          <img
            src={getProductImage(item)}
            alt={item.name}
            className="h-full w-full rounded-t-[8rem] object-cover transition duration-500 group-hover:scale-105"
          />
          <span className="absolute bottom-3 left-3 rounded-full bg-warm-cream/95 px-3 py-1.5 text-xs font-extrabold text-deep-violet shadow">
            {getProtein(item)}
          </span>
        </div>
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.13em] text-app-muted">{getCategoryLabel(item)}</p>
            <Link href={combo ? '/combo' : `/item/${item.id}`} className="mt-1 block font-extrabold leading-snug text-app-ink hover:text-deep-violet">
              {item.name}
            </Link>
          </div>
          <span className="shrink-0 font-extrabold text-app-ink">₹{Number(item.price) || 0}</span>
        </div>
        <p className="mt-2 line-clamp-2 min-h-10 text-xs leading-5 text-app-muted">
          {item.description || 'Freshly prepared with creamy curd, real ingredients and a little Mellow goodness.'}
        </p>
        <button
          type="button"
          onClick={() => onAdd(item)}
          disabled={!available}
          className="mt-4 min-h-10 rounded-xl bg-grey-brown px-4 py-2 text-xs font-extrabold uppercase tracking-wide text-white transition hover:bg-deep-violet focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-violet disabled:cursor-not-allowed disabled:bg-app-border disabled:text-app-muted"
        >
          {available ? 'Buy now' : 'Sold out'}
        </button>
      </div>
    </article>
  );
}

export default function HomeMenuPage() {
  const { addItem } = useCart();
  const { theme, toggleTheme } = useTheme();
  const [menuItems, setMenuItems] = useState([]);
  const [category, setCategory] = useState('All');
  const [promoIndex, setPromoIndex] = useState(0);
  const [user, setUser] = useState(null);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      supabase.from('menu_items').select('*').order('sort_order', { ascending: true }),
      supabase.from('app_settings').select('is_ordering_open, daily_cutoff_hour, max_daily_bowls').eq('id', 1).maybeSingle(),
      supabase.auth.getSession(),
    ]).then(([menuResult, settingsResult, sessionResult]) => {
      if (!active) return;
      if (menuResult.error) {
        console.error('Unable to load the menu.', menuResult.error);
        setError('We couldn’t load the menu. Please try again shortly.');
      } else {
        setMenuItems(menuResult.data ?? []);
      }
      if (settingsResult.error) console.error('Unable to load ordering settings.', settingsResult.error);
      setSettings(settingsResult.data ?? null);
      if (sessionResult.error) console.error('Unable to load the current user.', sessionResult.error);
      setUser(sessionResult.data?.session?.user ?? null);
      setLoading(false);
    }).catch((loadError) => {
      console.error('Unable to load the Mellow home screen.', loadError);
      if (active) {
        setError('We couldn’t load the menu. Please try again shortly.');
        setLoading(false);
      }
    });

    return () => { active = false; };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setPromoIndex((current) => (current + 1) % PROMOS.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, []);

  const visibleItems = useMemo(() => (
    category === 'All' ? menuItems : menuItems.filter((item) => getMenuGroup(item) === category)
  ), [category, menuItems]);
  const promo = PROMOS[promoIndex];
  const closed = settings?.is_ordering_open === false;

  return (
    <main className="mellow-pattern min-h-[100svh] bg-app-bg px-4 pb-8 pt-5 text-app-ink">
      <div>
        <header className="flex items-center justify-between gap-4">
          <div>
            <Link href="/home" className="text-sm font-extrabold tracking-tight text-deep-violet">Mellow.</Link>
            <p className="mt-1 text-sm font-semibold text-app-muted">Welcome, <span className="font-extrabold text-app-ink">{getFirstName(user)}</span></p>
            <h1 className="text-3xl font-extrabold leading-tight text-app-ink">Let’s eat healthy!</h1>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} appearance`}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-app-border bg-app-surface text-app-muted shadow-sm"
          >
            {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </header>

        {closed ? (
          <section role="status" className="mt-5 rounded-3xl border border-app-border bg-app-surface p-4">
            <p className="font-extrabold text-app-ink">Ordering is paused for this batch</p>
            <p className="mt-1 text-sm text-app-muted">Check back soon for the next lunch drop.</p>
          </section>
        ) : null}
        <CutoffBanner />

        <section aria-label="Mellow highlights" className="relative mt-5 min-h-48 overflow-hidden rounded-[2rem] bg-deep-violet p-5 text-white shadow-lg">
          <div className="relative z-10 max-w-[62%]">
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.17em] text-soft-lavender">A better break starts here</p>
            <h2 className="mt-2 text-2xl font-extrabold leading-tight">{promo.title}</h2>
            <p className="mt-2 text-sm leading-5 text-white/80">{promo.badge}</p>
            <Link href={promo.link} className="mt-4 inline-flex items-center gap-1 rounded-full bg-warm-cream px-4 py-2 text-xs font-extrabold text-deep-violet hover:bg-soft-lavender">
              {promo.action} <ChevronRight size={15} />
            </Link>
          </div>
          <img src={promo.image} alt="" className="absolute -right-3 bottom-0 top-0 h-full w-[47%] object-contain mix-blend-screen" />
          <div className="absolute bottom-3 right-5 z-10 flex gap-1.5" aria-label={`Promotion ${promoIndex + 1} of ${PROMOS.length}`}>
            {PROMOS.map((entry, index) => (
              <button
                type="button"
                key={entry.title}
                aria-label={`Show promotion ${index + 1}`}
                onClick={() => setPromoIndex(index)}
                className={`h-1.5 rounded-full transition-all ${promoIndex === index ? 'w-5 bg-white' : 'w-1.5 bg-white/50'}`}
              />
            ))}
          </div>
        </section>

        <section className="mt-7">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.15em] text-app-muted">Find your feel-good</p>
              <h2 className="mt-1 text-2xl font-extrabold text-app-ink">Categories</h2>
            </div>
            <Link href="/combo" className="text-xs font-bold text-deep-violet underline decoration-app-border underline-offset-4">Explore combos</Link>
          </div>
          <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-2">
            {CATEGORY_FILTERS.map((filter) => (
              <button
                key={filter}
                type="button"
                aria-pressed={category === filter}
                onClick={() => setCategory(filter)}
                className={`shrink-0 rounded-full border px-4 py-2 text-xs font-bold transition ${
                  category === filter
                    ? 'border-deep-violet bg-deep-violet text-white'
                    : 'border-app-border bg-app-surface text-app-muted hover:bg-soft-lavender/30'
                }`}
              >
                {filter}
              </button>
            ))}
          </div>

          <div className="-mx-4 mt-3 flex gap-4 overflow-x-auto px-4 pb-4">
            {loading ? (
              <p role="status" className="w-full py-10 text-center text-sm font-semibold text-app-muted">Loading fresh picks…</p>
            ) : error ? (
              <p role="alert" className="w-full rounded-2xl border border-app-border bg-app-surface p-4 text-sm font-semibold text-app-ink">{error}</p>
            ) : visibleItems.length ? (
              visibleItems.map((item) => <MenuTile key={item.id} item={item} onAdd={addItem} />)
            ) : (
              <div className="w-full rounded-2xl border border-app-border bg-app-surface p-6 text-center">
                <p className="font-bold text-app-ink">No items in this category yet.</p>
                <p className="mt-1 text-sm text-app-muted">Try another Mellow favorite.</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
