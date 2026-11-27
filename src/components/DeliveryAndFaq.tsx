import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { FAQ_ITEMS } from '../data/catalog';

const DELIVERY_STEPS = [
  {
    number: '01.',
    title: 'Invite & Screening Verification',
    detail:
      'Every order begins with automated invite validation. Accounts respect Discord member screening rules and optional welcome button prompts without requiring server admin permissions.',
  },
  {
    number: '02.',
    title: 'Adaptive Rate Pacing',
    detail:
      'Rather than flooding your invite endpoint at once, our dispatch queue spaces joins across your chosen hourly cadence (15–40/hr drip or 7-day spread) to blend seamlessly with organic traffic.',
  },
  {
    number: '03.',
    title: '30-Day Retention Coverage',
    detail:
      'Delivered member counts and server boosts are monitored for 30 calendar days. Any unexpected drop triggers automatic queue replacement at zero cost.',
  },
];

export function DeliveryAndFaq() {
  const [openFaqId, setOpenFaqId] = useState<string>(FAQ_ITEMS[0].id);

  return (
    <>
      <section id="delivery" className="border-b border-[var(--line)] bg-[var(--bg)] py-16">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text)] sm:text-3xl text-balance">
                How Delivery &amp; Retention Work
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
                Built around predictable queue pacing, verified account profiles, and verifiable
                post-delivery coverage so your server stays stable after launch.
              </p>

              <dl className="mt-8 grid grid-cols-2 gap-6 border-t border-[var(--line)] pt-6">
                <div>
                  <dt className="text-xs text-[var(--muted)]">Median Queue Start</dt>
                  <dd className="mt-1 font-mono-tabular text-2xl font-bold text-[var(--text)]">
                    14 min
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--muted)]">Refill Coverage</dt>
                  <dd className="mt-1 font-mono-tabular text-2xl font-bold text-[var(--text)]">
                    30 days
                  </dd>
                </div>
              </dl>
            </div>

            <div className="divide-y divide-[var(--line)] border-t border-b border-[var(--line)] lg:col-span-7">
              {DELIVERY_STEPS.map((step) => (
                <div key={step.number} className="py-6 first:pt-4 last:pb-4">
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono-tabular text-sm font-semibold text-[var(--cyan)]">
                      {step.number}
                    </span>
                    <h3 className="font-display text-lg font-semibold text-[var(--text)]">
                      {step.title}
                    </h3>
                  </div>
                  <p className="mt-2 pl-8 text-sm leading-relaxed text-[var(--muted)]">
                    {step.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="faq" className="border-b border-[var(--line)] bg-[var(--bg)] py-16">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text)] sm:text-3xl text-balance">
                Frequently Asked Questions
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
                Quick answers on invite permissions, AutoMod compatibility, delivery timing, and
                automatic retention refills.
              </p>
            </div>

            <div className="space-y-3 lg:col-span-7">
              {FAQ_ITEMS.map((item) => {
                const isOpen = openFaqId === item.id;
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[var(--line)] bg-[var(--panel)]"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqId(isOpen ? '' : item.id)}
                      className="flex min-h-[52px] w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[var(--text)] transition-colors hover:text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--acc)]"
                    >
                      <span>{item.question}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[var(--muted)] transition-transform duration-150 ${
                          isOpen ? 'rotate-180 text-[var(--text)]' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-[var(--line)] px-5 py-4 text-sm leading-relaxed text-[var(--muted)]">
                        {item.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
