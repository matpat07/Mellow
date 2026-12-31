'use client';

import { usePathname } from 'next/navigation';
import AppNav from '@/components/AppNav';
import { ThemeProvider } from '@/components/ThemeProvider';

function isNavigationHidden(pathname) {
  return pathname === '/'
    || pathname === '/admin'
    || pathname === '/login'
    || pathname === '/auth/callback';
}

export default function AppShell({ children }) {
  const pathname = usePathname();
  const showNavigation = !isNavigationHidden(pathname);

  return (
    <ThemeProvider>
      <div className="relative mx-auto flex min-h-screen w-full max-w-[430px] flex-col overflow-x-hidden bg-app-bg shadow-2xl">
        {showNavigation ? <AppNav /> : null}
        <div className={`flex min-h-0 flex-1 flex-col ${showNavigation ? 'pb-24' : ''}`}>
          {children}
        </div>
      </div>
    </ThemeProvider>
  );
}
