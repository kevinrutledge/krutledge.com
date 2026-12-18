import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL, CONTACT_MAILTO } from "@/lib/contact";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Terms governing the use of writing, figures, interactive browser tools, and linked source repositories on krutledge.com.",
};

export default function TermsOfServicePage() {
  return (
    <article className="mx-auto max-w-3xl space-y-10">
      <header className="space-y-4 border-b border-[var(--border)] pb-8">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[var(--ink-muted)]">
          <Link href="/" className="transition-colors hover:text-[var(--ink)]">
            ← Home
          </Link>
          <span>/</span>
          <span className="text-[var(--ink)]">Terms of Service</span>
          <span>·</span>
          <span>Effective 2026</span>
        </div>

        <h1 className="text-3xl font-semibold leading-[1.15] tracking-tight text-[var(--ink)] sm:text-4xl">
          Terms of Service
        </h1>

        <p className="max-w-[65ch] border-l-2 border-[var(--accent)] pl-4 text-lg leading-relaxed text-[var(--ink)]">
          Everything on this site is provided for informational and technical-evaluation purposes on
          an &ldquo;as is&rdquo; basis. Linked open-source repositories follow their own repository
          licenses.
        </p>
      </header>

      <div className="article-prose">
        <h2>1. Informational scope</h2>
        <p>
          <code>krutledge.com</code> publishes engineering case studies, essays, field notes,
          slide decks, and client-side interactive demonstrations. All content and browser tools are
          provided &ldquo;as is&rdquo; without warranties of accuracy, availability, or fitness for
          a particular purpose.
        </p>

        <h2>2. Content and code licensing</h2>
        <p>
          Original prose, case-study write-ups, figures, and brand marks on this site are
          © 2026 Kevin Rutledge, all rights reserved unless stated otherwise. You may quote brief
          passages with clear attribution and a link to the original page.
        </p>
        <p>
          Public source repositories linked from this site on{" "}
          <a href="https://github.com/kevinrutledge" target="_blank" rel="noopener noreferrer">
            github.com/kevinrutledge
          </a>{" "}
          are governed by the <code>LICENSE</code> file inside each respective repository.
        </p>

        <h2>3. Interactive browser apps and benchmarks</h2>
        <p>
          Interactive explorers and calculators on this site visualize fixed benchmark artifacts or
          compute deterministic metrics locally in your browser. They are intended for inspection
          and demonstration, not as production decision systems or professional advice.
        </p>

        <h2>4. Third-party names and public datasets</h2>
        <p>
          References to public datasets, benchmarks, hardware vendors, software tools, or games
          (such as Backblaze Drive Stats, SWE-bench, SDSC Expanse, or Final Fantasy XIV) identify
          the underlying data sources or problem domains. All third-party trademarks belong to their
          respective owners and imply no affiliation or endorsement.
        </p>

        <h2>5. Limitation of liability</h2>
        <p>
          To the fullest extent permitted by law, Kevin Rutledge is not liable for any direct or
          indirect damages arising from your use of this site, its interactive tools, or code
          examples referenced here.
        </p>

        <h2>6. Contact</h2>
        <p>
          Questions regarding these terms or permissions can be sent to{" "}
          <a href={CONTACT_MAILTO}>{CONTACT_EMAIL}</a>.
        </p>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-8 text-sm font-medium">
        <Link href="/" className="text-[var(--ink-muted)] hover:text-[var(--ink)] hover:underline">
          ← Back to Home
        </Link>
        <Link href="/privacy/" className="text-[var(--accent)] hover:underline">
          Privacy Policy →
        </Link>
      </footer>
    </article>
  );
}
