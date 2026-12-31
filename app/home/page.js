'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight, Moon, Sun } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { useCart } from '@/components/CartProvider';
import { useTheme } from '@/components/ThemeProvider';
import CutoffBanner from '@/components/CutoffBanner';
import LoginModal from '@/components/LoginModal';
import { getCategoryLabel, getMenuGroup, getProductImage, getProtein, isAvailable } from '@/components/menu-utils';
import styles from '@/components/AppShell.module.css';

const CATEGORIES = [
  { name: 'All', image: '/images/bowl-fruit-home.webp' },
  { name: 'Yogurt Bowls', image: '/images/bowl-fruit-home.webp' },
  { name: 'Sandwiches', image: '/images/sandwich-pbj.webp' },
  { name: 'Combos', image: '/images/combo.webp' },
];
const PROMOS = [
  { title: 'Hit your daily protein goals.', badge: 'A delicious way to power your break.', image: '/images/combo.webp', link: '/combo', action: 'Explore Combos' },
  { title: '100% fresh, every day.', badge: 'Small-batch prep every morning.', image: '/images/bowl-chocolate.webp', link: '/how-it-works', action: 'How it works' },
  { title: 'Fixed pre-order.', badge: 'Order today. Pick up tomorrow at noon.', image: '/images/combo.webp', link: '/how-it-works', action: 'Learn more' },
  { title: 'A little goodness goes fast.', badge: 'Order before today’s window closes.', image: '/images/bowl-fruit-home.webp', link: '/cart', action: 'View your cart' },
];

function firstName(user) {
  const name = user?.user_metadata?.full_name || user?.user_metadata?.name;
  return name?.trim().split(/\s+/)[0] || user?.email?.split('@')[0] || 'there';
}

function getOffset(index, active, length) {
  let offset = index - active;
  if (offset > length / 2) offset -= length;
  if (offset < -length / 2) offset += length;
  return offset;
}

function MenuCard({ item, offset, onSelect, onAdd }) {
  const available = isAvailable(item);
  const position = offset === 0
    ? 'rotate-0 translate-y-0 scale-100 z-20 opacity-100'
    : offset < 0
      ? '-rotate-6 translate-y-4 scale-90 z-10 opacity-75'
      : 'rotate-6 translate-y-4 scale-90 z-10 opacity-75';

  return (
    <article className={`absolute top-2 w-64 -translate-x-1/2 transition-all duration-300 ease-out ${position}`} style={{ left: `calc(50% + ${offset * 96}px)` }}>
      <button type="button" onClick={() => onSelect(item, offset)} aria-label={`${offset === 0 ? 'View' : 'Center'} ${item.name}`} className="group block w-full overflow-hidden rounded-t-[999px] rounded-b-3xl bg-app-card text-left shadow-lg">
        <div className="relative flex h-48 items-center justify-center overflow-hidden rounded-t-[999px] bg-toasted-oat/35 px-5 pt-4">
          <div className="aspect-square h-40 w-40 overflow-hidden rounded-full bg-app-surface">
            <img src={getProductImage(item)} alt="" className="h-full w-full rounded-full object-cover transition duration-300 group-hover:scale-105" />
          </div>
          <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-soft-lavender px-3 py-1 text-xs font-semibold text-deep-violet shadow-sm">{getProtein(item)}</span>
        </div>
        <div className="px-4 pb-4 pt-3 text-center">
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.13em] text-app-muted">{getCategoryLabel(item)}</p>
          <h3 className="font-sans mt-1 min-h-10 text-base font-bold leading-5 text-app-ink">{item.name}</h3>
          <p className="mt-1 font-extrabold text-deep-violet">₹{Number(item.price) || 0}</p>
        </div>
      </button>
      {offset === 0 ? (
        <button type="button" onClick={() => onAdd(item)} disabled={!available} className="mt-3 min-h-10 w-full rounded-full bg-deep-violet px-4 py-2 text-xs font-extrabold tracking-wide text-white shadow-sm transition hover:brightness-110 disabled:cursor-not-allowed disabled:bg-app-border disabled:text-app-muted">
          {available ? 'BUY NOW' : 'SOLD OUT'}
        </button>
      ) : null}
    </article>
  );
}

function HomeMenuContent() {
  const router = useRouter();
  const { addItem } = useCart();
  const { theme, toggleTheme } = useTheme();
  const [menuItems, setMenuItems] = useState([]);
  const [category, setCategory] = useState('All');
  const [activeIndex, setActiveIndex] = useState(0);
  const [promoIndex, setPromoIndex] = useState(0);
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const swipeStart = useRef(null);
  const promoSwipeStart = useRef(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      supabase.from('menu_items').select('*').order('sort_order', { ascending: true }),
      supabase.from('app_settings').select('is_ordering_open, daily_cutoff_hour, max_daily_bowls').eq('id', 1).maybeSingle(),
    ]).then(([menu, appSettings]) => {
      if (!active) return;
      if (menu.error) {
        console.error('Unable to load the menu.', menu.error);
        setError('We couldn’t load the menu. Please try again shortly.');
      } else setMenuItems(menu.data ?? []);
      if (appSettings.error) console.error('Unable to load ordering settings.', appSettings.error);
      setSettings(appSettings.data ?? null);
      setLoading(false);
    }).catch((loadError) => {
      console.error('Unable to load the Mellow home screen.', loadError);
      if (active) {
        setError('We couldn’t load the menu. Please try again shortly.');
        setLoading(false);
      }
    });
    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError) console.error('Unable to load the current user.', sessionError);
      setUser(data?.session?.user ?? null);
      setAuthChecked(true);
    }).catch((sessionError) => {
      console.error('Unable to load the current user.', sessionError);
      if (active) setAuthChecked(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (authChecked && !user) setLoginOpen(true);
  }, [authChecked, user]);

  useEffect(() => {
    const timer = window.setInterval(() => setPromoIndex((index) => (index + 1) % PROMOS.length), 5000);
    return () => window.clearInterval(timer);
  }, []);

  const items = useMemo(() => menuItems.filter((item) => getMenuGroup(item) !== 'Combos' && (category === 'All' || getMenuGroup(item) === category)), [category, menuItems]);
  const selectedIndex = items.length ? ((activeIndex % items.length) + items.length) % items.length : 0;
  const cards = items.map((item, index) => ({ item, offset: getOffset(index, selectedIndex, items.length) })).filter(({ offset }) => Math.abs(offset) <= 1);
  const combo = menuItems.find((item) => getMenuGroup(item) === 'Combos');
  const closed = settings?.is_ordering_open === false;

  useEffect(() => setActiveIndex(0), [category]);
  const move = (delta) => setActiveIndex((index) => items.length ? (index + delta + items.length) % items.length : 0);
  const activate = (item, offset) => {
    if (offset) setActiveIndex((index) => (index + offset + items.length) % items.length);
    else router.push(`/item/${item.id}`);
  };
  const pointerUp = (event) => {
    if (swipeStart.current === null) return;
    const delta = event.clientX - swipeStart.current;
    swipeStart.current = null;
    if (Math.abs(delta) > 40) move(delta < 0 ? 1 : -1);
  };
  const promoPointerUp = (event) => {
    if (promoSwipeStart.current === null) return;
    const distance = event.clientX - promoSwipeStart.current;
    promoSwipeStart.current = null;
    if (Math.abs(distance) >= 40) {
      setPromoIndex((index) => (index + (distance < 0 ? 1 : PROMOS.length - 1)) % PROMOS.length);
    }
  };

  return (
    <main className={`${styles.doodlePage} ${loginOpen ? 'z-[100]' : ''} px-4 pb-6 pt-5 text-app-ink`}>
      <div>
        <header className="flex items-center justify-between gap-4">
          <div><Link href="/home" className="text-sm font-extrabold tracking-tight text-deep-violet">Mellow.</Link><p className="mt-1 text-sm font-semibold text-app-muted">Welcome, <span className="font-extrabold text-app-ink">{firstName(user)}</span></p><h1 className="font-display text-3xl font-bold leading-tight text-app-ink">Let’s eat healthy!</h1></div>
          <button type="button" onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} appearance`} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-app-surface text-app-muted shadow-sm">{theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}</button>
        </header>
        {closed ? <section role="status" className="mt-5 rounded-3xl bg-app-surface p-4"><p className="font-extrabold">Ordering is paused for this batch</p><p className="mt-1 text-sm text-app-muted">Check back soon for the next lunch drop.</p></section> : null}
        <div className="mt-4"><CutoffBanner /></div>
        <section
          aria-label="Mellow highlights"
          className="relative mt-5 h-[176px] touch-pan-y overflow-hidden rounded-[2rem] bg-deep-violet text-white shadow-lg"
          onPointerDown={(event) => { promoSwipeStart.current = event.clientX; }}
          onPointerUp={promoPointerUp}
          onPointerCancel={() => { promoSwipeStart.current = null; }}
        >
          {PROMOS.map((entry, index) => (
            <article key={entry.title} aria-hidden={index !== promoIndex} className={`absolute inset-0 p-5 transition-opacity duration-300 ease-out ${index === promoIndex ? 'z-10 opacity-100' : 'pointer-events-none z-0 opacity-0'}`}>
              <div className="relative z-10 max-w-[62%]">
                <p className="text-[0.62rem] font-bold uppercase tracking-[0.15em] text-soft-lavender">A better break starts here</p>
                <h2 className="mt-1.5 text-xl font-extrabold leading-tight">{entry.title}</h2>
                <p className="mt-1.5 text-xs leading-4 text-white/90">{entry.badge}</p>
                <Link href={entry.link} tabIndex={index === promoIndex ? 0 : -1} className="mt-2 inline-flex items-center gap-1 rounded-full bg-warm-cream px-3 py-1.5 text-xs font-extrabold text-deep-violet">{entry.action} <ChevronRight size={14} /></Link>
              </div>
              <img src={entry.image} alt="" className="absolute -right-3 bottom-0 top-0 h-full w-[47%] object-contain" />
            </article>
          ))}
          <button type="button" aria-label="Previous promotion" onClick={() => setPromoIndex((index) => (index + PROMOS.length - 1) % PROMOS.length)} className="absolute left-1 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-deep-violet/50 text-white"><ChevronLeft size={17} /></button>
          <button type="button" aria-label="Next promotion" onClick={() => setPromoIndex((index) => (index + 1) % PROMOS.length)} className="absolute right-1 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-deep-violet/50 text-white"><ChevronRight size={17} /></button>
          <div className="absolute bottom-2.5 right-11 z-20 flex gap-1.5" aria-label={`Promotion ${promoIndex + 1} of ${PROMOS.length}`}>
            {PROMOS.map((entry, index) => <button type="button" key={entry.title} aria-label={`Show promotion ${index + 1}`} aria-current={index === promoIndex ? 'true' : undefined} onClick={() => setPromoIndex(index)} className={`h-1.5 rounded-full transition-all ${promoIndex === index ? 'w-5 bg-white' : 'w-1.5 bg-white/50'}`} />)}
          </div>
        </section>
        {combo ? <section className="mt-5 flex items-center justify-between gap-3 rounded-3xl bg-deep-violet px-4 py-3 text-white"><div className="min-w-0"><p className="text-[0.62rem] font-bold uppercase tracking-wider text-soft-lavender">Featured combo</p><p className="truncate text-sm font-extrabold">{combo.name} · ₹{Number(combo.price) || 0}</p></div><Link href="/combo" className="shrink-0 rounded-full bg-soft-lavender px-3 py-2 text-xs font-extrabold text-deep-violet">Explore</Link></section> : null}
        <section className="mt-7">
          <div className="flex items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.15em] text-app-muted">Find your feel-good</p><h2 className="mt-1 text-2xl font-extrabold">Menu</h2></div><span className="text-xs font-semibold text-app-muted">Swipe to explore</span></div>
          <div className="mt-4 flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {CATEGORIES.map(({ name, image }) => <button key={name} type="button" aria-pressed={category === name} onClick={() => name === 'Combos' ? router.push('/combo') : setCategory(name)} className={`flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${category === name ? 'bg-deep-violet text-white' : 'bg-toasted-oat/70 text-deep-violet'}`}><span className="aspect-square h-7 w-7 shrink-0 overflow-hidden rounded-full"><img src={image} alt="" className="h-full w-full rounded-full object-cover" /></span>{name}</button>)}
          </div>
          <div className="relative mt-3 h-[23rem] overflow-hidden touch-pan-y" onPointerDown={(event) => { swipeStart.current = event.clientX; }} onPointerUp={pointerUp} onPointerCancel={() => { swipeStart.current = null; }}>
            {loading ? <p role="status" className="py-10 text-center text-sm font-semibold text-app-muted">Loading fresh picks…</p>
              : error ? <p role="alert" className="rounded-2xl bg-app-surface p-4 text-sm font-semibold">{error}</p>
                : items.length ? <>{cards.map(({ item, offset }) => <MenuCard key={item.id} item={item} offset={offset} onSelect={activate} onAdd={addItem} />)}
                  {items.length > 1 ? <><button type="button" aria-label="Previous menu item" onClick={() => move(-1)} className="absolute left-1 top-1/2 z-30 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-app-surface/90 text-deep-violet shadow-sm"><ChevronLeft size={20} /></button><button type="button" aria-label="Next menu item" onClick={() => move(1)} className="absolute right-1 top-1/2 z-30 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-app-surface/90 text-deep-violet shadow-sm"><ChevronRight size={20} /></button></> : null}</>
                  : <div className="rounded-2xl bg-app-surface p-6 text-center"><p className="font-bold">No items in this category yet.</p><p className="mt-1 text-sm text-app-muted">Try another Mellow favorite.</p></div>}
          </div>
        </section>
      </div>
      <LoginModal
        isOpen={loginOpen}
        onClose={() => setLoginOpen(false)}
        onSuccess={(loggedInUser) => {
          setUser(loggedInUser);
          setLoginOpen(false);
        }}
      />
    </main>
  );
}

export default function HomeMenuPage() {
  return <HomeMenuContent />;
}
