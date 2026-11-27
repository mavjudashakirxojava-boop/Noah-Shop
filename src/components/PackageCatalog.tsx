import { useState } from 'react';
import { Check, Plus, Server, SlidersHorizontal } from 'lucide-react';
import { PackageCategory, SERVICE_PACKAGES, ServicePackage } from '../data/catalog';

interface PackageCatalogProps {
  onAddPackage: (pkg: ServicePackage) => void;
  onCustomizePackage: (pkg: ServicePackage) => void;
}

const CATEGORY_TABS: { id: 'all' | PackageCategory; label: string }[] = [
  { id: 'all', label: 'All Services' },
  { id: 'joins', label: 'Member Joins' },
  { id: 'online', label: 'Online Presence' },
  { id: 'boosts', label: 'Server Boosts' },
];

function PackageCard({
  pkg,
  onAdd,
  onCustomize,
}: {
  pkg: ServicePackage;
  onAdd: (pkg: ServicePackage) => void;
  onCustomize: (pkg: ServicePackage) => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const handleAdd = () => {
    onAdd(pkg);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--panel)] transition-transform duration-150 hover:-translate-y-0.5 hover:border-[#34405a]">
      <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[var(--line)] bg-[#0c1019]">
        {!imgFailed ? (
          <img
            src={pkg.imageUrl}
            alt={pkg.imageAlt}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#111521] to-[#1a2236] p-6 text-center">
            <Server className="h-8 w-8 text-[var(--acc)]" aria-hidden="true" />
            <span className="mt-2 text-xs font-medium text-[var(--muted)]">{pkg.categoryLabel}</span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
          <span className="font-medium text-[var(--cyan)]">{pkg.categoryLabel}</span>
          <span aria-hidden="true">·</span>
          <span>{pkg.deliveryWindow}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{pkg.unitLabel}</span>
        </div>

        <h3 className="mt-2 font-display text-lg font-semibold leading-snug text-[var(--text)]">
          {pkg.title}
        </h3>

        <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{pkg.summary}</p>

        <ul className="mt-4 space-y-1.5 border-t border-[var(--line)] pt-4 text-xs text-[var(--muted)]">
          {pkg.highlights.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--green)]" aria-hidden="true" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <div className="mt-auto pt-5">
          <div className="flex items-baseline justify-between border-t border-[var(--line)] pt-4">
            <div>
              <span className="font-mono-tabular text-xl font-semibold text-[var(--text)]">
                ${pkg.priceUsd.toFixed(2)}
              </span>
              <span className="ml-1.5 text-xs text-[var(--muted)]">/ bundle</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onCustomize(pkg)}
                aria-label={`Customize ${pkg.title} in configurator`}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs font-medium text-[var(--muted)] transition-colors duration-150 hover:border-[#3b4764] hover:text-[var(--text)] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--acc)]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Customize</span>
              </button>

              <button
                type="button"
                onClick={handleAdd}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[var(--acc)] px-3.5 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[var(--acc-hover)] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cyan)]"
              >
                {justAdded ? (
                  <>
                    <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Added</span>
                  </>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Add to Bag</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

export function PackageCatalog({ onAddPackage, onCustomizePackage }: PackageCatalogProps) {
  const [activeCategory, setActiveCategory] = useState<'all' | PackageCategory>('all');

  const filteredPackages =
    activeCategory === 'all'
      ? SERVICE_PACKAGES
      : SERVICE_PACKAGES.filter((pkg) => pkg.category === activeCategory);

  return (
    <section id="packages" className="border-b border-[var(--line)] bg-[var(--bg)] py-16">
      <div className="mx-auto max-w-[1200px] px-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text)] sm:text-3xl text-balance">
              Standard Join &amp; Boost Packages
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">
              Pre-configured bundles ready for immediate dispatch, or open any tier in the custom
              configurator below to tune pacing and onboarding rules.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter service packages"
            className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[var(--line)] bg-[var(--panel)] p-1 self-start md:self-auto"
          >
            {CATEGORY_TABS.map((tab) => {
              const isActive = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveCategory(tab.id)}
                  className={`min-h-[36px] rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--acc)] ${
                    isActive
                      ? 'bg-[var(--acc)] text-white'
                      : 'text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredPackages.map((pkg) => (
            <PackageCard
              key={pkg.id}
              pkg={pkg}
              onAdd={onAddPackage}
              onCustomize={onCustomizePackage}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
