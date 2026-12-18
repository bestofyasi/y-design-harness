import { cx } from '@/lib/cx';

type NoticeTone = 'info' | 'success' | 'warning' | 'danger';

const tones: Record<NoticeTone, string> = {
  info: 'border-border bg-surface-muted',
  success: 'border-success bg-success-surface',
  warning: 'border-warning bg-warning-surface',
  danger: 'border-danger bg-danger-surface',
};

const iconTones: Record<NoticeTone, string> = {
  info: 'text-ink',
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
};

export function Notice({
  tone,
  title,
  description,
}: {
  tone: NoticeTone;
  title: string;
  description?: string;
}) {
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className={cx('flex gap-3 rounded-md border p-4', tones[tone])}>
      <StatusIcon tone={tone} />
      <div>
        <p className="text-body font-medium text-ink">{title}</p>
        {description ? <p className="mt-1 text-small text-ink">{description}</p> : null}
      </div>
    </div>
  );
}

function StatusIcon({ tone }: { tone: NoticeTone }) {
  const path = {
    info: 'M12 8h.01M11 12h1v4h1',
    success: 'M8 12.5l2.5 2.5L16 9.5',
    warning: 'M12 8v5m0 3h.01',
    danger: 'M9 9l6 6m0-6l-6 6',
  }[tone];

  return (
    <svg
      viewBox="0 0 24 24"
      className={cx('mt-0.5 h-5 w-5 shrink-0', iconTones[tone])}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
    >
      <circle cx="12" cy="12" r="9" />
      <path d={path} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
