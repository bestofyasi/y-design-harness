import { useId } from 'react';
import type { ChangeEvent } from 'react';
import { cx } from '@/lib/cx';

type FieldProps = {
  label: string;
  name: string;
  type?: 'text' | 'email' | 'date';
  as?: 'input' | 'textarea';
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  onBlur?: () => void;
  helperText?: string;
  error?: string;
  optional?: boolean;
  autoComplete?: string;
};

export function Field({
  label,
  name,
  type = 'text',
  as = 'input',
  value,
  defaultValue,
  onChange,
  onBlur,
  helperText,
  error,
  optional = false,
  autoComplete,
}: FieldProps) {
  const id = useId();
  const helperId = `${id}-helper`;
  const errorId = `${id}-error`;
  const describedBy = [helperText ? helperId : null, error ? errorId : null].filter(Boolean).join(' ') || undefined;
  const valueProps = value !== undefined ? { value } : defaultValue !== undefined ? { defaultValue } : {};

  const shared = {
    id,
    name,
    autoComplete,
    onBlur,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': describedBy,
    'aria-required': optional ? undefined : true,
    className: cx(
      'w-full rounded-md border bg-surface px-3 text-body text-ink',
      as === 'textarea' ? 'min-h-24 py-3' : 'min-h-tap',
      error ? 'border-danger' : 'border-border',
    ),
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange?.(event.target.value),
    ...valueProps,
  };

  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-label font-medium text-ink">
        {label}
        {optional ? <span className="font-normal text-ink-muted"> (optional)</span> : null}
      </label>
      {as === 'textarea' ? <textarea {...shared} rows={4} /> : <input {...shared} type={type} />}
      {helperText ? (
        <p id={helperId} className="mt-2 text-small text-ink-muted">
          {helperText}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="mt-2 text-small text-danger">
          <span className="font-medium">Error:</span> {error}
        </p>
      ) : null}
    </div>
  );
}
