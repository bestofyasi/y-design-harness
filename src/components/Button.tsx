import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cx } from '@/lib/cx';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'xs' | 'md' | 'lg';

type ButtonProps = {
  variant?: Variant;
  size?: Size;
  tone?: 'positive' | 'neutral';
  fullWidth?: boolean;
  disabled?: boolean;
  type?: 'button' | 'submit';
  to?: string;
  onClick?: () => void;
  children: ReactNode;
  className?: string;
};

const variants: Record<Variant, string> = {
  primary: 'bg-accent text-accent-ink hover:bg-accent-hover',
  secondary: 'border border-border bg-surface text-ink hover:bg-surface-muted',
  ghost: 'bg-transparent text-ink hover:bg-surface-muted',
  danger: 'bg-danger text-accent-ink',
};

const sizes: Record<Size, string> = {
  xs: 'min-h-8 min-w-8 px-2 text-small',
  md: 'min-h-tap min-w-tap px-4 text-small',
  lg: 'min-h-tap min-w-tap px-6 text-body',
};

export function Button({
  variant = 'secondary',
  size = 'md',
  tone,
  fullWidth = false,
  disabled = false,
  type = 'button',
  to,
  onClick,
  children,
  className,
}: ButtonProps) {
  const classes = cx(
    'inline-flex max-w-full items-center justify-center whitespace-normal rounded-md text-center font-body font-medium',
    sizes[size],
    disabled
      ? 'cursor-not-allowed border border-border bg-surface-muted text-ink-muted'
      : variants[variant],
    fullWidth && 'w-full',
    className,
  );

  if (to && !disabled) {
    return (
      <Link to={to} data-variant={variant} data-tone={tone} className={classes} onClick={onClick}>
        {children}
      </Link>
    );
  }

  return (
    <button
      type={type}
      data-variant={variant}
      data-tone={tone}
      className={classes}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
