'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Check, Circle } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { useCart } from '@/components/CartProvider';
import { getMenuGroup, getProductImage, isAvailable } from '@/components/menu-utils';
import styles from '@/components/AppShell.module.css';

function getComboHeroImage(bowl, sandwich) {
  const bowlName = String(bowl?.name ?? '').toLowerCase();
  const sandwichName = String(sandwich?.name ?? '').toLowerCase();

  if (bowlName.includes('fruit & nut') && sandwichName.includes('classic pbj')) return '/images/combo-fruit-classic.webp';
  if (bowlName.includes('fruit & nut') && sandwichName.includes('choco pb banana')) return '/images/combo-fruit-banana.webp';
  if (bowlName.includes('choco almond') && sandwichName.includes('classic pbj')) return '/images/combo-chocolate-classic.webp';
  if (bowlName.includes('choco almond') && sandwichName.includes('choco pb banana')) return '/images/combo-chocolate-banana.webp';
  return null;
}

function Option({ item, selected, onSelect }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onSelect(item.id)}
      className={`flex min-h-14 items-center gap-3 rounded-xl border p-2.5 text-left transition ${
        selected ? 'border-deep-violet bg-soft-lavender/60' : 'border-app-border bg-app-surface hover:bg-soft-lavender/20'
      }`}
    >
      <img src={getProductImage(item)} alt="" className="h-12 w-12 shrink-0 rounded-lg bg-app-bg object-contain p-1" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-extrabold text-app-ink">{item.name}</span>
        {item.description ? <span className="block whitespace-normal text-[0.65rem] leading-4 text-app-muted">{item.description}</span> : null}
      </span>
      {selected ? <Check size={18} className="shrink-0 text-deep-violet" /> : <Circle size={18} className="shrink-0 text-app-muted" />}
    </button>
  );
}

export default function ComboPage() {
  const router = useRouter();
  const { addItem } = useCart();
  const [menuItems, setMenuItems] = useState([]);
  const [bowlId, setBowlId] = useState('');
  const [sandwichId, setSandwichId] = useState('');
  const [heroImageFailed, setHeroImageFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    supabase.from('menu_items').select('*').order('sort_order', { ascending: true })
      .then(({ data, error: queryError }) => {
        if (!active) return;
        if (queryError) {
          console.error('Unable to load combo options.', queryError);
          setError('Combo options are temporarily unavailable.');
        } else {
          const available = (data ?? []).filter(isAvailable);
          setMenuItems(data ?? []);
          const firstBowl = available.find((item) => getMenuGroup(item) === 'Yogurt Bowls');
          const firstSandwich = available.find((item) => getMenuGroup(item) === 'Sandwiches');
          setBowlId(firstBowl?.id || '');
          setSandwichId(firstSandwich?.id || '');
        }
        setLoading(false);
      })
      .catch((queryError) => {
        console.error('Unable to load combo options.', queryError);
        if (active) {
          setError('Combo options are temporarily unavailable.');
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, []);

  const bowls = useMemo(() => menuItems.filter((item) => getMenuGroup(item) === 'Yogurt Bowls' && isAvailable(item)), [menuItems]);
  const sandwiches = useMemo(() => menuItems.filter((item) => getMenuGroup(item) === 'Sandwiches' && isAvailable(item)), [menuItems]);
  const comboItem = menuItems.find((item) => getMenuGroup(item) === 'Combos');
  const selectedBowl = bowls.find((item) => item.id === bowlId);
  const selectedSandwich = sandwiches.find((item) => item.id === sandwichId);
  const heroImage = getComboHeroImage(selectedBowl, selectedSandwich);
  const comboPrice = Number(comboItem?.price) || 190;
  const showCompositeFallback = (!heroImage || heroImageFailed) && selectedBowl && selectedSandwich;

  useEffect(() => setHeroImageFailed(false), [heroImage]);

  const orderCombo = () => {
    if (!comboItem || !isAvailable(comboItem) || !selectedBowl || !selectedSandwich) return;
    addItem({
      ...comboItem,
      notes: `Bowl: ${selectedBowl.name}; Sandwich: ${selectedSandwich.name}`,
      qty: 1,
    });
    router.push('/cart');
  };

  return (
    <main className={`${styles.doodlePage} px-4 pt-4 text-app-ink`}>
      <div>
        <Link href="/home" className="inline-flex items-center gap-2 rounded-full p-2 text-app-muted hover:bg-soft-lavender/30">
          <ArrowLeft size={20} /><span className="text-sm font-bold">Menu</span>
        </Link>
        <section className="mt-4 grid overflow-hidden rounded-[2rem] border border-app-border bg-app-surface shadow-sm">
          <div className="relative flex h-64 items-center justify-center bg-toasted-oat/30 p-4">
            {showCompositeFallback ? (
              <div className="flex h-full w-full items-center justify-center gap-1">
                <img src={getProductImage(selectedBowl)} alt={selectedBowl.name} className="h-full w-1/2 object-contain" />
                <img src={getProductImage(selectedSandwich)} alt={selectedSandwich.name} className="h-full w-1/2 object-contain" />
              </div>
            ) : (
              <img
                key={heroImage || 'combo-default'}
                src={heroImage || '/images/combo.webp'}
                alt={selectedBowl && selectedSandwich ? `${selectedBowl.name} with ${selectedSandwich.name}` : 'A Mellow bowl and sandwich combo'}
                onError={() => setHeroImageFailed(true)}
                className="h-full w-full object-contain"
              />
            )}
            <div className="absolute left-4 top-4 rounded-full bg-soft-lavender px-3 py-1 text-sm font-semibold text-deep-violet">30g+ Protein</div>
          </div>
          <div className="p-5">
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-app-muted">Yogurt bowl + sandwich</p>
            <h1 className="mt-1 text-3xl font-extrabold leading-tight text-app-ink">Build Your Combo</h1>
            <p className="mt-2 text-sm leading-5 text-app-muted">Choose one bowl and one sandwich for a balanced, feel-good lunch.</p>
            <div className="mt-5">
              <h2 className="mb-2 text-sm font-extrabold text-app-ink">1. Choose a yogurt bowl</h2>
              <div className="grid gap-2">
                {bowls.map((item) => <Option key={item.id} item={item} selected={bowlId === item.id} onSelect={setBowlId} />)}
              </div>
            </div>
            <div className="mt-4">
              <h2 className="mb-2 text-sm font-extrabold text-app-ink">2. Choose a sandwich</h2>
              <div className="grid gap-2">
                {sandwiches.map((item) => <Option key={item.id} item={item} selected={sandwichId === item.id} onSelect={setSandwichId} />)}
              </div>
            </div>
            {!loading && !comboItem ? (
              <p role="status" className="mt-4 rounded-xl bg-soft-lavender/40 p-3 text-xs font-semibold text-deep-violet">
                Combo ordering is not available yet. Please add a bowl and sandwich separately.
              </p>
            ) : null}
            {error ? <p role="alert" className="mt-4 text-sm font-semibold text-grey-brown">{error}</p> : null}
            <button
              type="button"
              onClick={orderCombo}
              disabled={loading || !comboItem || !isAvailable(comboItem) || !selectedBowl || !selectedSandwich}
                className="mt-5 min-h-12 w-full rounded-xl border-0 bg-deep-violet px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:brightness-110 disabled:cursor-not-allowed disabled:bg-app-border disabled:text-app-muted"
            >
              {loading ? 'Loading combo…' : comboItem && !isAvailable(comboItem)
                ? 'Combo sold out'
                : comboItem
                      ? `Order Combo — ₹${comboPrice}`
                  : 'Combo unavailable'}
            </button>
            <p className="mt-2 text-center text-[0.68rem] text-app-muted">Final amount follows the active Mellow menu price.</p>
          </div>
        </section>
      </div>
    </main>
  );
}
