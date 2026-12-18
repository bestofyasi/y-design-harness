import { cx } from '@/lib/cx';

export type SummaryItem = {
  label: string;
  value: string;
  emphasis?: boolean;
};

export function SummaryList({ items }: { items: SummaryItem[] }) {
  return (
    <dl className="mt-4">
      {items.map((item) => (
        <div
          key={item.label}
          className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-border py-3"
        >
          <dt className="text-small text-ink-muted">{item.label}</dt>
          <dd className={cx('break-words text-right', item.emphasis ? 'text-body font-medium text-ink' : 'text-body text-ink')}>
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
