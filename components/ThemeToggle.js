'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  const Icon = isDark ? Sun : Moon;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} appearance`}
      title={`Switch to ${isDark ? 'light' : 'dark'} appearance`}
      className="flex h-11 w-11 items-center justify-center rounded-full border border-app-border bg-app-surface/90 text-app-muted shadow-sm transition hover:bg-soft-lavender/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-violet"
    >
      <Icon aria-hidden="true" size={20} />
    </button>
  );
}
