import { cx } from '@/lib/cx';

export function Skeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-4" aria-hidden="true">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className={cx('h-tap rounded-md bg-surface-muted', index === rows - 1 ? 'w-2/3' : 'w-full')} />
      ))}
    </div>
  );
}
