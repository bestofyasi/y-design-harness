import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';

export function Stack({
  direction = 'vertical',
  children,
  className,
}: {
  direction?: 'vertical' | 'horizontal';
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx(direction === 'horizontal' ? 'flex flex-wrap items-center gap-3' : 'flex flex-col gap-4', className)}>
      {children}
    </div>
  );
}
