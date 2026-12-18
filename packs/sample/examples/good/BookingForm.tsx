import React from 'react';
import { PageShell } from '@/components/PageShell';
import { Panel } from '@/components/Panel';
import { Field } from '@/components/Field';
import { SummaryList } from '@/components/SummaryList';
import { Button } from '@/components/Button';
import { Notice } from '@/components/Notice';
import { EmptyState } from '@/components/EmptyState';
import { Skeleton } from '@/components/Skeleton';

type BookingState = 'default' | 'loading' | 'empty' | 'error' | 'success';

export function BookingFormExample({ state = 'default' }: { state?: BookingState }) {
  if (state === 'loading') {
    return (
      <PageShell title="Book Studio A">
        <Skeleton rows={4} />
      </PageShell>
    );
  }

  if (state === 'empty') {
    return (
      <PageShell title="Book Studio A">
        <EmptyState
          title="No open times on this date"
          description="Studio A is booked out on 22 Dec. Try the next open day."
          actionLabel="Pick another date"
          onAction={() => {}}
        />
      </PageShell>
    );
  }

  if (state === 'success') {
    return (
      <PageShell title="Booking requested">
        <Notice
          tone="success"
          title="Request sent (FH-2048)"
          description="Your host will confirm within 2 hours by email."
        />
        <Panel>
          <SummaryList
            items={[
              { label: 'Studio', value: 'Studio A · North Daylight' },
              { label: 'Time', value: '23 Dec, 09:00–13:00 (4 hours)' },
              { label: 'Total', value: '$240' },
            ]}
          />
          <div className="mt-6">
            <Button variant="secondary">Cancel booking</Button>
          </div>
        </Panel>
      </PageShell>
    );
  }

  return (
    <PageShell title="Book Studio A">
      {state === 'error' && (
        <Notice
          tone="danger"
          title="Could not send your booking"
          description="We kept your details below. Check your connection and try again."
        />
      )}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <form className="space-y-6 lg:col-span-8">
          <Field label="Date" name="date" type="date" defaultValue="2026-12-23" />
          <Field
            label="Full name"
            name="name"
            type="text"
            error={state === 'error' ? 'Enter your name so the host knows who to expect.' : undefined}
          />
          <Field label="Email" name="email" type="email" helperText="We send your booking confirmation here." />
          <Field label="Shoot notes (optional)" name="notes" as="textarea" />
        </form>

        <aside className="lg:col-span-4">
          <Panel>
            <h2 className="font-display text-h2 text-ink">Booking summary</h2>
            <SummaryList
              items={[
                { label: 'Studio A (4 hours)', value: '$220' },
                { label: 'Cleaning fee', value: '$20' },
                { label: 'Total', value: '$240', emphasis: true },
              ]}
            />
            <div className="mt-6">
              <Button variant="primary" fullWidth>
                Request booking
              </Button>
            </div>
          </Panel>
        </aside>
      </div>
    </PageShell>
  );
}
