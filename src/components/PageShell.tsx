import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { studio } from '@/data/studio';

const NAV = [
  { href: '/#studios', label: 'Studios' },
  { href: '/#rates', label: 'Rates' },
  { href: '/#faq', label: 'FAQ' },
];

export function PageShell({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:inline-flex focus:min-h-tap focus:min-w-tap focus:items-center focus:rounded-md focus:bg-surface focus:px-4 focus:text-ink"
      >
        Skip to content
      </a>
      <header className="border-b border-border">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-4 px-4">
          <Link to="/" className="inline-flex min-h-tap min-w-tap items-center font-display text-h2 font-medium text-ink">
            Fieldhouse
          </Link>
          <nav aria-label="Primary" className="flex flex-wrap items-center">
            {NAV.map((item) => (
              <Link
                key={item.href}
                to={item.href}
                className="inline-flex min-h-tap min-w-tap items-center px-3 text-small text-ink"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-5xl px-4 py-8">
        {title ? <h1 className="mb-8 break-words font-display text-h1 text-ink">{title}</h1> : null}
        {children}
      </main>
      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-1 px-4 py-8 text-small text-ink">
          <p className="font-medium">
            Fieldhouse · {studio.street}
          </p>
          <p className="text-ink-muted">Daylight hours {studio.hours}</p>
          <a className="inline-flex min-h-tap min-w-tap items-center underline" href={`mailto:${studio.email}`}>
            {studio.email}
          </a>
          <Link className="inline-flex min-h-tap min-w-tap items-center underline" to="/#faq">
            Cancellation policy
          </Link>
          <a className="inline-flex min-h-tap min-w-tap items-center underline" href="https://unsplash.com">
            Window photo via Unsplash
          </a>
        </div>
      </footer>
    </div>
  );
}
