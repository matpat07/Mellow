import Link from 'next/link';

export default function WelcomePage() {
  return (
    <main className="mellow-pattern flex min-h-[100svh] flex-col overflow-hidden bg-app-bg px-6 pb-10 pt-8 text-app-ink">
      <header className="flex w-full items-center justify-between">
        <Link href="/" className="text-xl font-extrabold tracking-tight text-deep-violet">
          Mellow<span className="text-grey-brown">.</span>
        </Link>
        <span className="rounded-full border border-app-border bg-app-surface/80 px-3 py-1.5 text-xs font-semibold text-app-muted">
          Fresh lunch, made easy
        </span>
      </header>

      <section className="flex w-full flex-1 flex-col items-stretch gap-8 py-10">
        <div className="relative z-10">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-soft-lavender/70 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-deep-violet">
            Thick curd · Real fruit · Good days
          </p>
          <h1 className="text-5xl font-extrabold leading-[1.02] tracking-tight text-app-ink">
            Eat Well,
            <br />
            <span className="text-deep-violet">Feel Well,</span>
            <br />
            Live Well.
          </h1>
          <p className="mt-5 text-base leading-7 text-app-muted">
            A little more goodness in your day. Fresh yogurt bowls and feel-good sandwiches, ready for your next campus break.
          </p>
          <Link
            href="/home"
            className="mt-8 inline-flex min-h-14 items-center justify-center gap-3 rounded-2xl bg-grey-brown px-6 py-3 text-base font-bold text-white shadow-lg shadow-charcoal-ink/15 transition hover:-translate-y-0.5 hover:bg-deep-violet focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-violet"
          >
            Get started <span aria-hidden="true" className="text-xl">→</span>
          </Link>
          <p className="mt-4 text-xs font-medium text-app-muted">Pre-order today · Pick up tomorrow at PCCOE Gate 3</p>
        </div>

        <div className="relative mx-auto w-full">
          <div className="absolute -left-4 top-4 h-40 w-40 rounded-full bg-soft-lavender/60 blur-3xl" />
          <div className="relative rotate-2 overflow-hidden rounded-[2rem] border border-app-border/80 bg-app-surface/80 p-3 shadow-2xl shadow-charcoal-ink/10">
            <img
              src="/images/bowl-chocolate.webp"
              alt="Chocolate yogurt bowl topped with banana, berries and granola"
              className="h-[20rem] w-full rounded-[1.5rem] object-cover"
            />
            <div className="absolute bottom-7 left-7 right-7 rounded-2xl border border-white/60 bg-warm-cream/95 p-4 shadow-lg">
              <p className="text-xs font-bold uppercase tracking-wide text-grey-brown">A feel-good favorite</p>
              <p className="mt-1 text-lg font-extrabold text-deep-violet">Choco Almond Yogurt Bowl</p>
              <div className="mt-2 flex items-center justify-between text-sm font-bold text-charcoal-ink">
                <span>20g+ protein</span><span>₹150</span>
              </div>
            </div>
          </div>
          <span className="absolute -right-2 top-10 rotate-6 rounded-full bg-soft-lavender px-4 py-2 text-sm font-extrabold text-deep-violet shadow-md">
            Made fresh daily
          </span>
        </div>
      </section>
    </main>
  );
}
