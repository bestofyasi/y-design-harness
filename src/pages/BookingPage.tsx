import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { Field } from '@/components/Field';
import { Notice } from '@/components/Notice';
import { PageShell } from '@/components/PageShell';
import { Panel } from '@/components/Panel';
import { Skeleton } from '@/components/Skeleton';
import { Stack } from '@/components/Stack';
import { SummaryList } from '@/components/SummaryList';
import { summaryFor, timeBlocks, type TimeBlockId } from '@/data/studio';
import { cx } from '@/lib/cx';

type BookingState = 'default' | 'loading' | 'empty' | 'error' | 'success';

const NAME_ERROR = 'Enter your name so the host knows who to expect.';
const EMAIL_ERROR = 'Enter an email address so we can send your booking confirmation.';

function readState(value: string | null): BookingState {
  if (value === 'loading' || value === 'empty' || value === 'error' || value === 'success') return value;
  return 'default';
}

function validEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function BookingPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const status = readState(params.get('state'));
  const previewError = status === 'error';

  const [date, setDate] = useState('2026-12-23');
  const [blockId, setBlockId] = useState<TimeBlockId>('morning');
  const [name, setName] = useState('');
  const [email, setEmail] = useState(previewError ? 'sam@' : '');
  const [notes, setNotes] = useState(previewError ? 'Product photos for a ceramic line.' : '');
  const [nameError, setNameError] = useState(previewError ? NAME_ERROR : '');
  const [emailError, setEmailError] = useState(previewError ? EMAIL_ERROR : '');

  useEffect(() => {
    document.title = status === 'success' ? 'Booking requested · Fieldhouse' : 'Book Studio A · Fieldhouse';
  }, [status]);

  const summary = summaryFor(blockId);
  const title = status === 'success' ? 'Booking requested' : 'Book Studio A';

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextName = name.trim() ? '' : NAME_ERROR;
    const nextEmail = validEmail(email) ? '' : EMAIL_ERROR;
    setNameError(nextName);
    setEmailError(nextEmail);
    if (nextName || nextEmail) return;
    navigate('/book?state=success');
  }

  return (
    <PageShell title={title}>
      {status === 'loading' ? <LoadingState /> : null}
      {status === 'empty' ? (
        <EmptyState
          title="No open times on this date"
          description="Studio A has no open time blocks on 22 Dec. Try the next open day."
          actionLabel="Pick another date"
          onAction={() => navigate('/book')}
        />
      ) : null}
      {status === 'success' ? <SuccessState /> : null}
      {status === 'default' || status === 'error' ? (
        <form noValidate onSubmit={onSubmit} className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-8">
            <Stack>
              {status === 'error' ? (
                <Notice
                  tone="danger"
                  title="Could not send your booking"
                  description="We kept your details below. Check your connection and try again."
                />
              ) : null}
              <Field label="Date" name="date" type="date" value={date} onChange={setDate} autoComplete="off" />
              <TimeBlockPicker value={blockId} onChange={setBlockId} />
              <Field
                label="Full name"
                name="name"
                type="text"
                autoComplete="name"
                value={name}
                error={nameError || undefined}
                onChange={(value) => {
                  setName(value);
                  if (nameError) setNameError(value.trim() ? '' : NAME_ERROR);
                }}
                onBlur={() => setNameError(name.trim() ? '' : NAME_ERROR)}
              />
              <Field
                label="Email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                helperText="We send your booking confirmation here."
                error={emailError || undefined}
                onChange={(value) => {
                  setEmail(value);
                  if (emailError) setEmailError(validEmail(value) ? '' : EMAIL_ERROR);
                }}
                onBlur={() => setEmailError(validEmail(email) ? '' : EMAIL_ERROR)}
              />
              <Field
                label="Shoot notes"
                name="notes"
                as="textarea"
                optional
                value={notes}
                onChange={setNotes}
              />
            </Stack>
          </div>
          <div className="min-w-0 lg:col-span-4 lg:sticky lg:top-6 lg:self-start">
            <Panel>
              <h2 className="font-display text-h2 text-ink">Booking summary</h2>
              <SummaryList items={summary.items} />
              <div className="mt-6">
                <Button variant="primary" type="submit" fullWidth>
                  Request booking
                </Button>
              </div>
            </Panel>
          </div>
        </form>
      ) : null}
    </PageShell>
  );
}

function LoadingState() {
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <div className="min-w-0 lg:col-span-8">
        <p role="status" className="mb-4 text-body text-ink">
          Checking open times.
        </p>
        <Skeleton rows={4} />
      </div>
      <div className="min-w-0 lg:col-span-4">
        <Panel>
          <h2 className="font-display text-h2 text-ink">Booking summary</h2>
          <Skeleton rows={3} />
          <div className="mt-6">
            <Button variant="primary" fullWidth disabled>
              Checking times...
            </Button>
          </div>
        </Panel>
      </div>
    </div>
  );
}

function SuccessState() {
  return (
    <Stack>
      <Notice
        tone="success"
        title="Request sent (FH-2048)"
        description="Your host will confirm within 2 hours by email."
      />
      <Panel>
        <h2 className="font-display text-h2 text-ink">Booking summary</h2>
        <SummaryList
          items={[
            { label: 'Studio', value: 'Studio A · North daylight' },
            { label: 'Time', value: '23 Dec, 09:00–13:00 (4 hours)' },
            { label: 'Total', value: '$240', emphasis: true },
          ]}
        />
        <p className="mt-4 text-small text-ink">
          Reference <span className="font-mono">FH-2048</span>
        </p>
        <div className="mt-6">
          <Button variant="secondary" to="/book" fullWidth>
            Change or cancel booking
          </Button>
        </div>
      </Panel>
    </Stack>
  );
}

function TimeBlockPicker({ value, onChange }: { value: TimeBlockId; onChange: (id: TimeBlockId) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 text-label font-medium text-ink">Time block</legend>
      <div className="flex flex-col gap-3">
        {timeBlocks.map((block) => {
          const selected = value === block.id;
          const total = block.base + block.fee;
          return (
            <label
              key={block.id}
              className={cx(
                'relative flex min-h-tap cursor-pointer items-center gap-3 rounded-md border px-4 py-2',
                selected ? 'border-ink bg-surface-muted' : 'border-border bg-surface',
                'focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink',
              )}
            >
              <input
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                type="radio"
                name="timeBlock"
                value={block.id}
                checked={value === block.id}
                onChange={() => onChange(block.id)}
              />
              <span
                aria-hidden="true"
                className={cx('h-4 w-4 shrink-0 rounded-full border', selected ? 'border-ink bg-ink' : 'border-border bg-surface')}
              />
              <span className="flex w-full flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <span className="text-body text-ink">
                  {block.label}
                  <span className="mt-1 block text-small text-ink-muted">{block.window}</span>
                </span>
                <span className="text-small text-ink">${total}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
