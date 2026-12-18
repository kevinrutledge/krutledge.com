"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark } from "./BrandMark";
import { ThemeToggle } from "./ThemeToggle";

const NAV_LINKS = [
  { href: "/projects/", label: "Projects", matchPrefixes: ["/projects/"] },
  { href: "/apps/", label: "Apps", matchPrefixes: ["/apps/"] },
  { href: "/writing/", label: "Writing", matchPrefixes: ["/writing/", "/notes/"] },
] as const;

export function SiteHeader() {
  const pathname = usePathname() ?? "/";

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-3.5 sm:gap-4 sm:px-6 sm:py-4">
        <Link
          href="/"
          aria-label="Kevin Rutledge, Home"
          className="flex shrink-0 items-center gap-2 whitespace-nowrap text-sm font-semibold tracking-tight text-[var(--ink)] transition-colors hover:text-[var(--accent)]"
        >
          <BrandMark size={22} />
          <span className="hidden min-[420px]:inline">Kevin Rutledge</span>
        </Link>
        <nav aria-label="Primary navigation" className="flex items-center gap-3 sm:gap-5">
          {NAV_LINKS.map((item) => {
            const active = item.matchPrefixes.some(
              (prefix) => pathname === prefix || pathname.startsWith(prefix),
            );
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`shrink-0 whitespace-nowrap py-1 text-sm transition-colors ${
                  active
                    ? "font-semibold text-[var(--accent)]"
                    : "font-medium text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <a
            href="https://github.com/kevinrutledge"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden text-sm font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)] sm:inline"
          >
            GitHub ↗
          </a>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
