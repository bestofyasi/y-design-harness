import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('rounded-md border border-border bg-surface p-4 md:p-6', className)}>{children}</div>;
}
