export function Footer() {
  return (
    <footer className="bg-[var(--bg)] py-10">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="font-display text-base font-bold text-[var(--text)]">Noah Shop</span>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Discord Join Service · Member Presence &amp; Boost Fulfillment
          </p>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-6 text-xs text-[var(--muted)]"
        >
          <a href="#packages" className="hover:text-[var(--text)]">
            Packages
          </a>
          <a href="#configurator" className="hover:text-[var(--text)]">
            Configurator
          </a>
          <a href="#delivery" className="hover:text-[var(--text)]">
            Delivery
          </a>
          <a href="#faq" className="hover:text-[var(--text)]">
            FAQ
          </a>
        </nav>

        <p className="text-xs text-[var(--muted)]">
          &copy; {new Date().getFullYear()} Noah Shop. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
