import { useState } from 'react';
import { ArrowRight, Layers } from 'lucide-react';

const HERO_METRICS = [
  { value: '50 – 450', label: 'Role-tiered join quotas', note: 'Free · Booster · VIP · Premium' },
  { value: '99.4%', label: '30-day member retention', note: 'Auto-refill backed' },
  { value: '15–180/hr', label: 'Configurable join pacing', note: 'Anti-raid safe curves' },
  { value: '< 15 min', label: 'Median queue start', note: 'Automated OAuth dispatch' },
];

export function Hero() {
  const [imgError, setImgError] = useState(false);

  return (
    <section id="top" className="border-b border-[var(--line)] bg-[var(--bg)]">
      <div className="mx-auto max-w-[1200px] px-6 py-12 lg:py-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch lg:gap-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-sm font-medium text-[var(--muted)]">
              Discord Join Service · OAuth Member Portal &amp; Boosts
            </p>

            <h1 className="mt-4 font-display text-[clamp(2.25rem,4vw,3.35rem)] font-bold leading-[1.08] tracking-tight text-[var(--text)] text-balance">
              Verified Discord server joins with role-tiered quota control.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--muted)]">
              Authorize with Discord to access your Noah Shop member quota, or configure paced
              member joins, online presence, and Level 3 server boosts backed by 30-day retention
              coverage.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href="#oauth-portal"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--acc)] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[var(--acc-hover)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cyan)]"
              >
                <span>Open Join Portal</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>

              <a
                href="#configurator"
                className="inline-flex min-h-[44px] items-center rounded-lg border border-[var(--line)] bg-[var(--panel)] px-5 py-2.5 text-sm font-medium text-[var(--text)] transition-colors duration-150 hover:border-[#37435c] hover:bg-[var(--panel-elevated)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--acc)]"
              >
                Configure Custom Order
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[280px] overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--panel)] lg:min-h-[360px]">
              {!imgError ? (
                <img
                  src="/src/assets/images/hero_discord_network_1795800100142.jpg"
                  alt="Architectural dark obsidian network structure with cobalt fiber pathways representing Discord member routing"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full min-h-[300px] w-full flex-col items-center justify-center bg-gradient-to-br from-[#111521] via-[#0c101b] to-[#19213a] p-8 text-center">
                  <Layers className="h-10 w-10 text-[var(--acc)]" aria-hidden="true" />
                  <p className="mt-3 font-display text-base font-semibold text-[var(--text)]">
                    Noah Shop Fulfillment Infrastructure
                  </p>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    Discord OAuth2 join routing &amp; 30-day retention coverage
                  </p>
                </div>
              )}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--bg)]/85 via-transparent to-transparent"
              />
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-4 px-5 py-4 text-xs text-[var(--muted)]">
                <span className="font-medium text-[var(--text)]">
                  OAuth2 Guild Join · Role Quota Detection
                </span>
                <span className="font-mono-tabular text-[var(--cyan)]">30d Coverage</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-4 border-t border-[var(--line)] pt-8 lg:grid-cols-4 lg:gap-8">
          {HERO_METRICS.map((metric) => (
            <div key={metric.label} className="space-y-1">
              <div className="font-display text-2xl font-bold text-[var(--text)] tabular-nums">
                {metric.value}
              </div>
              <div className="text-sm font-medium text-[var(--text)]/90">{metric.label}</div>
              <div className="text-xs text-[var(--muted)]">{metric.note}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
