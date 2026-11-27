import { ShoppingBag } from 'lucide-react';

interface NavbarProps {
  bagCount: number;
  onOpenBag: () => void;
}

export function Navbar({ bagCount, onOpenBag }: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[var(--bg)]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-8 px-6 py-4">
        <a
          href="#top"
          className="font-display text-lg font-bold tracking-tight text-[var(--text)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--acc)]"
        >
          Noah Shop
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--muted)]"
        >
          <a
            href="#oauth-portal"
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[var(--text)] hover:underline underline-offset-8 decoration-[var(--acc)]"
          >
            Join Portal
          </a>
          <a
            href="#packages"
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[var(--text)] hover:underline underline-offset-8 decoration-[var(--acc)]"
          >
            Packages
          </a>
          <a
            href="#configurator"
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[var(--text)] hover:underline underline-offset-8 decoration-[var(--acc)]"
          >
            Configurator
          </a>
          <a
            href="#faq"
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[var(--text)] hover:underline underline-offset-8 decoration-[var(--acc)]"
          >
            FAQ
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenBag}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[var(--acc)] px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[var(--acc-hover)] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cyan)]"
          >
            <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Order Bag</span>
            <span className="font-mono-tabular text-xs opacity-90">({bagCount})</span>
          </button>
        </div>
      </div>
    </header>
  );
}
