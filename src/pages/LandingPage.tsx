import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Button } from '@/components/Button';
import { PageShell } from '@/components/PageShell';
import { Panel } from '@/components/Panel';
import { SummaryList } from '@/components/SummaryList';
import { studio } from '@/data/studio';

const STEPS = [
  {
    title: '1. Pick a time',
    body: 'Choose a morning, afternoon, or full day.',
  },
  {
    title: '2. Request booking',
    body: 'The full total sits beside the button before you send it.',
  },
  {
    title: '3. Host confirms within 2 hours',
    body: 'You get an email. There is no payment on this form.',
  },
];

const QUESTIONS = [
  {
    question: 'What is the minimum booking?',
    answer: '4 hours. The total on the booking page includes the cleaning fee.',
  },
  {
    question: 'When do I pay?',
    answer: 'After your host confirms by email. This form does not ask for a card or an account.',
  },
  {
    question: 'What if I need to cancel?',
    answer: 'You can cancel the booking free of charge until 48 hours before the start time.',
  },
];

export function LandingPage() {
  const location = useLocation();

  useEffect(() => {
    document.title = 'Fieldhouse · Studio A';
  }, []);

  useEffect(() => {
    if (!location.hash) return;
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [location.hash]);

  return (
    <PageShell>
      <div className="flex flex-col gap-16">
        <section className="flex flex-col gap-6">
          <img
            src="/studio-a.jpg"
            width={1800}
            height={1201}
            alt="Daylight through a wall of windows onto a herringbone timber floor and pale walls."
            className="aspect-[4/3] w-full max-w-full rounded-md bg-surface-muted object-cover md:aspect-[16/9]"
          />
          <div className="flex max-w-2xl flex-col gap-4">
            <p className="text-label font-medium text-ink-muted">Studio A · North light</p>
            <h1 className="break-words font-display text-h1 text-ink">North light for a full afternoon.</h1>
            <p className="text-body text-ink">
              {studio.street}. {studio.area}, north-facing windows, and a {studio.minimum} minimum.
            </p>
            <div>
              <Button variant="primary" to="/book" className="w-full sm:w-auto">
                {'Check times & book'}
              </Button>
            </div>
          </div>
        </section>

        <section id="rates">
          <Panel>
            <h2 className="font-display text-h2 text-ink">Studio facts</h2>
            <SummaryList
              items={[
                { label: 'Floor area', value: studio.area },
                { label: 'Ceiling height', value: studio.ceiling },
                { label: 'Natural light', value: studio.light },
                { label: 'Hourly rate', value: studio.rate },
                { label: 'Included', value: studio.included },
              ]}
            />
          </Panel>
        </section>

        <section id="studios" className="border-t border-border pt-8">
          <h2 className="font-display text-h2 text-ink">{studio.name}</h2>
          <p className="mt-3 max-w-2xl text-body text-ink">
            North-facing daylight, a {studio.ceiling} ceiling, and a timber floor. The {studio.minimum} minimum is the
            shortest block.
          </p>
          <div className="mt-6">
            <Button variant="secondary" to="/book">
              See open times
            </Button>
          </div>
        </section>

        <section>
          <h2 className="font-display text-h2 text-ink">How booking works</h2>
          <ol className="mt-6 grid list-none grid-cols-1 gap-6 md:grid-cols-3">
            {STEPS.map((step) => (
              <li key={step.title}>
                <h3 className="font-display text-body font-medium text-ink">{step.title}</h3>
                <p className="mt-2 text-small text-ink-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="faq">
          <h2 className="font-display text-h2 text-ink">Questions</h2>
          <div className="mt-4 border-t border-border">
            {QUESTIONS.map((item) => (
              <details key={item.question} className="border-b border-border">
                <summary className="flex min-h-tap min-w-tap cursor-pointer items-center py-2 text-body font-medium text-ink">
                  {item.question}
                </summary>
                <p className="pb-4 text-small text-ink">{item.answer}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </PageShell>
  );
}
