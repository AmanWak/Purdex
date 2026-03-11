import Link from "next/link";

export function Nav() {
  return (
    <header className="sticky top-0 z-50 border-b-2 border-gold bg-[oklch(0.10_0.005_85)]">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2">
          <span className="font-serif text-xl uppercase tracking-[0.15em] text-gold">
            Purdex
          </span>
        </Link>

        <nav className="flex items-center gap-2">
          <NavLink href="/">Events</NavLink>
          <span className="text-gold-dim/40 select-none">&middot;</span>
          <NavLink href="/calendar">Calendar</NavLink>
        </nav>
      </div>
    </header>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="relative px-2 py-1 text-sm font-medium text-white/70 transition-colors hover:text-gold after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-0 after:bg-gold after:transition-all after:duration-200 hover:after:w-full"
    >
      {children}
    </Link>
  );
}
