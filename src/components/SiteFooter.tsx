import Link from "next/link";
import { CONTACT_MAILTO } from "@/lib/contact";
import { BrandMark } from "./BrandMark";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-[var(--border)] bg-[var(--surface-subtle)] pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        {/* Tier 1: Identity & Core 3 Outreach */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/"
            className="inline-flex w-fit items-center gap-2.5 text-sm font-semibold tracking-tight text-[var(--ink)] transition-colors hover:text-[var(--accent)]"
          >
            <BrandMark size={20} />
            <span>Kevin Rutledge</span>
          </Link>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[var(--ink-muted)]">
            <a
              href="https://github.com/kevinrutledge"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-[var(--ink)] hover:underline"
            >
              <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
              </svg>
              <span>GitHub</span>
            </a>
            <a
              href="https://www.linkedin.com/in/kevin-s-rutledge"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-[var(--ink)] hover:underline"
            >
              <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <path d="M13.6 1H2.4C1.63 1 1 1.63 1 2.4v11.2c0 .77.63 1.4 1.4 1.4h11.2c.77 0 1.4-.63 1.4-1.4V2.4c0-.77-.63-1.4-1.4-1.4ZM5.24 13H3.12V6.34h2.12V13ZM4.18 5.44a1.23 1.23 0 1 1 0-2.46 1.23 1.23 0 0 1 0 2.46ZM13 13h-2.12V9.76c0-.77-.02-1.77-1.08-1.77-1.08 0-1.24.84-1.24 1.71V13H6.44V6.34h2.03v.91h.03c.28-.54.98-1.1 2.01-1.1 2.15 0 2.55 1.41 2.55 3.25V13Z" />
              </svg>
              <span>LinkedIn</span>
            </a>
            <a
              href={CONTACT_MAILTO}
              className="inline-flex items-center gap-1.5 transition-colors hover:text-[var(--ink)] hover:underline"
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="1.75" y="3" width="12.5" height="10" rx="1.75" />
                <path d="m2.5 4.2 5.5 4.3 5.5-4.3" />
              </svg>
              <span>Email</span>
            </a>
          </div>
        </div>

        {/* Tier 2: Quiet Legal & Syndication Sub-Bar */}
        <div className="mt-6 flex flex-col gap-2 border-t border-[var(--border)] pt-5 text-xs text-[var(--ink-muted)] sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Kevin Rutledge</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Link href="/privacy/" className="transition-colors hover:text-[var(--ink)] hover:underline">
              Privacy
            </Link>
            <span aria-hidden="true" className="text-[var(--border-strong)]">
              ·
            </span>
            <Link href="/terms/" className="transition-colors hover:text-[var(--ink)] hover:underline">
              Terms
            </Link>
            <span aria-hidden="true" className="text-[var(--border-strong)]">
              ·
            </span>
            <a href="/feed.xml" className="transition-colors hover:text-[var(--ink)] hover:underline">
              RSS
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
