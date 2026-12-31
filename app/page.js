import Link from 'next/link';
import styles from '@/components/AppShell.module.css';

export default function WelcomePage() {
  return (
    <main className={`${styles.doodlePage} flex flex-1 flex-col overflow-hidden px-5 pt-4 text-app-ink`}>
      <header className="flex items-center justify-between">
        <Link href="/" className="text-xl font-extrabold tracking-tight text-deep-violet">
          Mellow<span className="text-grey-brown">.</span>
        </Link>
        <span className="rounded-full bg-app-surface/90 px-3 py-1.5 text-xs font-semibold text-app-muted">
          Fresh lunch, made easy
        </span>
      </header>

      <div className="relative min-h-[19rem] flex-1">
        <img
          src="/images/bowl-illustration-start.webp"
          alt=""
          aria-hidden="true"
          className="absolute left-0 top-2 h-48 w-48 object-contain"
        />
        <img
          src="/images/bowl-chocolate.webp"
          alt=""
          aria-hidden="true"
          className="absolute bottom-0 right-0 h-52 w-52 object-contain"
        />
      </div>

      <section className="mt-auto pb-5">
        <h1 className="font-display text-[2.75rem] font-bold leading-[1.04] tracking-tight">
          <span className="text-soft-lavender">Eat</span> Well,
          <br />
          <span className="text-soft-lavender">Feel</span> Well,
          <br />
          <span className="text-soft-lavender">Live</span> Well.
        </h1>
        <p className="mt-3 text-sm leading-6 text-app-muted">
          Fresh bowls and sandwiches for your campus break.
        </p>
        <Link
          href="/home"
          className="mt-5 flex min-h-12 items-center justify-end gap-3 pr-1 text-base font-semibold text-app-ink transition hover:text-deep-violet"
        >
          Get started <span aria-hidden="true" className="text-2xl text-grey-brown">→</span>
        </Link>
      </section>
    </main>
  );
}
