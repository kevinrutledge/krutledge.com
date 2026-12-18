import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL, CONTACT_MAILTO } from "@/lib/contact";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How krutledge.com handles browser storage, local interactive tools, Cloudflare hosting, and external links.",
};

export default function PrivacyPolicyPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-10">
      <header className="space-y-4 border-b border-[var(--border)] pb-8">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[var(--ink-muted)]">
          <Link href="/" className="transition-colors hover:text-[var(--ink)]">
            ← Home
          </Link>
          <span>/</span>
          <span className="text-[var(--ink)]">Privacy Policy</span>
          <span>·</span>
          <span>Effective 2026</span>
        </div>

        <h1 className="text-3xl font-semibold leading-[1.15] tracking-tight text-[var(--ink)] sm:text-4xl">
          Privacy Policy
        </h1>

        <p className="max-w-[65ch] border-l-2 border-[var(--accent)] pl-4 text-lg leading-relaxed text-[var(--ink)]">
          This is a static engineering portfolio. I do not run analytics trackers, advertising
          cookies, or user accounts, and I do not collect, sell, or share personal browsing data.
        </p>
      </header>

      <div className="article-prose">
        <h2>1. Local-only interactive apps</h2>
        <p>
          Every interactive browser app on this site, including the stylometry workspace at{" "}
          <Link href="/apps/tagmeme/">/apps/tagmeme/</Link>, runs entirely inside your browser over
          bundled static data. Any draft text you type or paste, slider positions, and filter
          selections stay in local memory and are never uploaded to a server.
        </p>

        <h2>2. Browser storage and clipboard</h2>
        <p>
          This site sets zero cookies and does not use <code>sessionStorage</code> or{" "}
          <code>IndexedDB</code>. When you manually override your operating system&apos;s light or
          dark appearance with the theme control, the site stores a single functional key,{" "}
          <code>krutledge-theme</code>, in your browser&apos;s <code>localStorage</code>.
          Switching back to match your operating system removes that key automatically.
        </p>
        <p>
          Clicking a <strong>Copy</strong> button on a command bar calls{" "}
          <code>navigator.clipboard.writeText</code> solely to copy that command to your clipboard.
          The site never reads your clipboard.
        </p>

        <h2>3. Hosting and font delivery</h2>
        <p>
          This site is served as static files through Cloudflare Pages. Cloudflare processes
          standard network request metadata (such as IP address, requested path, and user agent) at
          the edge to route traffic, serve cached assets, and mitigate abuse.
        </p>
        <p>
          In production on Cloudflare Pages, web fonts (<code>Geist</code>, <code>Geist Mono</code>,
          and <code>Newsreader</code>) are proxied through Cloudflare Fonts from this domain under{" "}
          <code>/cf-fonts/</code> so your browser fetches font files without contacting Google&apos;s
          font servers directly. Local development previews outside Cloudflare load stylesheets from{" "}
          <code>fonts.googleapis.com</code>.
        </p>

        <h2>4. External links and email</h2>
        <p>
          Links to GitHub, LinkedIn, and external project demos leave{" "}
          <code>krutledge.com</code> and are governed by those services&apos; own privacy
          policies. If you send an email to{" "}
          <a href={CONTACT_MAILTO}>{CONTACT_EMAIL}</a>, I use your
          message and address only to reply.
        </p>

        <h2>5. Contact</h2>
        <p>
          Questions about how this site operates can be sent to{" "}
          <a href={CONTACT_MAILTO}>{CONTACT_EMAIL}</a>.
        </p>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-8 text-sm font-medium">
        <Link href="/" className="text-[var(--ink-muted)] hover:text-[var(--ink)] hover:underline">
          ← Back to Home
        </Link>
        <Link href="/terms/" className="text-[var(--accent)] hover:underline">
          Terms of Service →
        </Link>
      </footer>
    </article>
  );
}
