'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowRight, Award, Clock3, PackageCheck } from 'lucide-react';
import ThemeToggle from '@/components/ThemeToggle';
import { ThemeProvider } from '@/components/ThemeProvider';
import styles from '@/components/AppShell.module.css';

const DETAILS = [
  {
    title: 'Limited Daily Orders',
    detail: 'Once they’re gone, we close for the day.',
    Icon: Award,
  },
  {
    title: 'Order Window · 1 PM – 12 AM',
    detail: 'All orders are pre-orders for the next day.',
    Icon: Clock3,
  },
  {
    title: 'Delivered at 12 PM',
    detail: 'Fresh lunch delivery, Monday to Friday.',
    Icon: PackageCheck,
  },
];

function HowItWorksContent() {
  return (
    <main className={`${styles.doodlePage} px-5 pb-10 pt-5 text-app-ink`}>
      <div className="flex w-full items-center justify-between">
        <Link href="/" aria-label="Back to welcome" className="rounded-full p-2 text-app-muted hover:bg-soft-lavender/30">
          <ArrowLeft aria-hidden="true" size={22} />
        </Link>
        <ThemeToggle />
      </div>
      <section className="mt-8 w-full">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-app-muted">A little heads-up</p>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-app-ink">Before You Order</h1>
        <p className="mt-2 text-app-muted">Here’s how our daily lunch drop works.</p>

        <div className="mt-7 space-y-3">
          {DETAILS.map(({ title, detail, Icon }, index) => (
            <article key={title} className="flex gap-4 rounded-3xl border border-app-border bg-app-card p-5 shadow-sm">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-soft-lavender/70 text-deep-violet">
                <Icon aria-hidden="true" size={23} />
              </span>
              <div>
                <p className="text-xs font-bold text-app-muted">0{index + 1}</p>
                <h2 className="mt-0.5 font-extrabold text-app-ink">{title}</h2>
                <p className="mt-1 text-sm leading-5 text-app-muted">{detail}</p>
              </div>
            </article>
          ))}
        </div>

        <Link
          href="/home"
          className="mt-7 inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-2xl bg-grey-brown px-5 py-3 font-bold text-white shadow-lg transition hover:bg-deep-violet focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-violet"
        >
          Explore Menu <ArrowRight aria-hidden="true" size={20} />
        </Link>
        <Link href="/home" className="mt-4 flex justify-center py-2 text-sm font-semibold text-app-muted underline decoration-app-border underline-offset-4">
          Skip
        </Link>
      </section>
    </main>
  );
}

export default function HowItWorksPage() {
  return <ThemeProvider><HowItWorksContent /></ThemeProvider>;
}
