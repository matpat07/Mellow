'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ClipboardList, Home, Settings, ShoppingCart, UserRound } from 'lucide-react';
import { useCart } from '@/components/CartProvider';

const NAV_ITEMS = [
  { href: '/profile', label: 'Profile', Icon: UserRound },
  { href: '/settings', label: 'Settings', Icon: Settings },
  { href: '/home', label: 'Home', Icon: Home },
  { href: '/orders', label: 'Orders', Icon: ClipboardList },
  { href: '/cart', label: 'Cart', Icon: ShoppingCart },
];

export default function AppNav() {
  const pathname = usePathname();
  const { getItemCount } = useCart();
  const itemCount = getItemCount();

  return (
    <nav
      aria-label="App navigation"
      className="no-print fixed bottom-0 left-1/2 z-50 w-full max-w-[430px] -translate-x-1/2 border-t border-app-border bg-app-surface/95 px-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-2 shadow-[0_-8px_24px_rgba(28,28,30,0.08)] backdrop-blur"
    >
      <div className="mx-auto flex items-center justify-between gap-1">
        {NAV_ITEMS.map(({ href, label, Icon }) => {
          const active = pathname === href || (href !== '/home' && pathname.startsWith(`${href}/`));
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={`relative flex min-h-12 min-w-14 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-2 text-[0.62rem] font-semibold transition-colors ${
                active
                  ? 'bg-soft-lavender/45 text-deep-violet'
                  : 'text-app-muted hover:bg-soft-lavender/25 hover:text-app-ink'
              }`}
            >
              <span className="relative">
                <Icon aria-hidden="true" size={20} strokeWidth={active ? 2.4 : 1.8} />
                {href === '/cart' && itemCount > 0 ? (
                  <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-grey-brown px-1 text-[0.6rem] font-bold text-white">
                    {itemCount > 99 ? '99+' : itemCount}
                  </span>
                ) : null}
              </span>
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
