"use client";

import { useState } from "react";

interface PrfcPanelProps {
  mode?: "full" | "deck" | "article";
}

const FONT_SANS = "var(--font-sans, system-ui, sans-serif)";
const FONT_MONO = "var(--font-mono, ui-monospace, monospace)";

const PRISMA_MODELS = [
  { name: "ContactGroup", kind: "relational" },
  { name: "ContactGroupMember", kind: "relational" },
  { name: "Message", kind: "relational" },
  { name: "MessageGroup", kind: "relational" },
  { name: "MessageRecipient", kind: "status='queued'" },
  { name: "Event", kind: "relational" },
  { name: "EventInvitee", kind: "relational" },
  { name: "EventRsvp", kind: "relational" },
  { name: "Referral", kind: "AES-256-GCM" },
  { name: "SmsConsent", kind: "AES + phone_hash" },
  { name: "EmailSuppression", kind: "AES + email_hash" },
  { name: "UserPreference", kind: "keyed by memberId" },
] as const;

export function PrfcPanel({ mode = "full" }: PrfcPanelProps) {
  const [activeTab, setActiveTab] = useState<"auth" | "schema" | "queue">("auth");
  const [redirectCode, setRedirectCode] = useState<"307" | "303">("303");

  const isDeck = mode === "deck";
  const isFixed = redirectCode === "303";
  const statusColor = isFixed ? "var(--positive)" : "var(--danger)";
  const statusSoft = isFixed ? "var(--positive-soft)" : "var(--danger-soft)";

  return (
    <div className={`rounded-xl border border-[var(--border)] bg-[var(--surface)] ${isDeck ? "p-4" : "p-4 sm:p-6"}`}>
      <div className={`${isDeck ? "mb-4" : "mb-5"} flex flex-wrap items-center justify-between gap-3`}>
        <div className="inline-flex max-w-full flex-wrap gap-1 rounded-lg bg-[var(--control-track)] p-1">
          {(
            [
              { id: "auth", label: "307 vs 303 Auth Trace" },
              { id: "schema", label: "Split MariaDB & Crypto" },
              { id: "queue", label: "300/Day Blast Queue" },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-md px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
                  active
                    ? "bg-[var(--surface)] text-[var(--ink)]"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
                style={{
                  boxShadow: active ? "inset 0 0 0 1px var(--border-strong)" : "none",
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <span className="font-mono text-xs text-[var(--ink-muted)]">
          MariaDB 5.5 · Next.js · Brevo
        </span>
      </div>

      {activeTab === "auth" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-[65ch] text-sm leading-relaxed text-[var(--ink-muted)]">
              Switch the redirect status returned by{" "}
              <code className="font-mono text-[var(--ink)]">POST /api/auth/callback</code> to see
              why browsers dropped the session cookie on the live PHP handoff.
            </p>
            <div className="inline-flex gap-1 rounded-lg bg-[var(--control-track)] p-1">
              <button
                type="button"
                aria-pressed={!isFixed}
                onClick={() => setRedirectCode("307")}
                className={`rounded-md px-2.5 py-1 font-mono text-xs font-semibold transition-colors ${
                  !isFixed
                    ? "bg-[var(--surface)] text-[var(--danger)]"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
                style={{
                  boxShadow: !isFixed ? "inset 0 0 0 1px var(--border-strong)" : "none",
                }}
              >
                307 Broken
              </button>
              <button
                type="button"
                aria-pressed={isFixed}
                onClick={() => setRedirectCode("303")}
                className={`rounded-md px-2.5 py-1 font-mono text-xs font-semibold transition-colors ${
                  isFixed
                    ? "bg-[var(--surface)] text-[var(--positive)]"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
                style={{
                  boxShadow: isFixed ? "inset 0 0 0 1px var(--border-strong)" : "none",
                }}
              >
                303 Fixed
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-3 sm:p-4">
            <svg
              viewBox="0 0 760 278"
              className="h-auto w-full min-w-[600px]"
              role="img"
              aria-label={`Three-swimlane authentication sequence diagram showing ${
                isFixed
                  ? "303 See Other converting POST to GET so the SameSite=Lax session cookie arrives cleanly"
                  : "307 Temporary Redirect preserving cross-site POST so the browser strips the SameSite=Lax cookie"
              }`}
            >
              <defs>
                <marker id="prfc-arr-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--ink-muted)" />
                </marker>
                <marker id="prfc-arr-state" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill={statusColor} />
                </marker>
              </defs>

              {/* Swimlane headers */}
              {[
                { x: 110, label: "Browser" },
                { x: 380, label: "Next.js /api/auth/callback" },
                { x: 650, label: "Legacy PHP Portal" },
              ].map((lane) => (
                <g key={lane.label}>
                  <rect x={lane.x - 95} y="8" width="190" height="32" rx="6" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1.25" />
                  <text x={lane.x} y="28" textAnchor="middle" fill="var(--ink)" fontFamily={FONT_MONO} fontSize="11" fontWeight="600">
                    {lane.label}
                  </text>
                  <line x1={lane.x} y1="40" x2={lane.x} y2="262" stroke="var(--border-strong)" strokeWidth="1.25" strokeDasharray="4 4" />
                </g>
              ))}

              {/* Step 1: Browser -> Next.js */}
              <line x1="110" y1="74" x2="372" y2="74" stroke="var(--ink-muted)" strokeWidth="1.5" markerEnd="url(#prfc-arr-muted)" />
              <text x="245" y="66" textAnchor="middle" fill="var(--ink)" fontFamily={FONT_SANS} fontSize="12">
                1. Cross-site POST with base64-comma token
              </text>

              {/* Step 2: Next.js <-> PHP Portal */}
              <line x1="380" y1="112" x2="642" y2="112" stroke="var(--ink-muted)" strokeWidth="1.5" markerEnd="url(#prfc-arr-muted)" />
              <text x="515" y="104" textAnchor="middle" fill="var(--ink)" fontFamily={FONT_SANS} fontSize="12">
                2. validatetoken (8s timeout)
              </text>

              {/* Step 3: Next.js -> Browser redirect + cookie */}
              <line x1="380" y1="156" x2="118" y2="156" stroke={statusColor} strokeWidth="2" markerEnd="url(#prfc-arr-state)" />
              <text x="245" y="148" textAnchor="middle" fill={statusColor} fontFamily={FONT_MONO} fontSize="11" fontWeight="600">
                {isFixed
                  ? "3. Set-Cookie prfc_auth (SameSite=Lax) + 303 See Other"
                  : "3. Set-Cookie prfc_auth (SameSite=Lax) + 307 Redirect"}
              </text>

              {/* Step 4: Browser follow-up request */}
              <line x1="110" y1="202" x2="372" y2="202" stroke={statusColor} strokeWidth="2" markerEnd="url(#prfc-arr-state)" />
              <text x="245" y="194" textAnchor="middle" fill="var(--ink)" fontFamily={FONT_SANS} fontSize="12" fontWeight="600">
                {isFixed
                  ? "4. Top-level GET /dashboard + prfc_auth cookie attached"
                  : "4. Cross-site POST /dashboard (cookie stripped by browser)"}
              </text>

              {/* Step 5: Outcome box */}
              <rect x="255" y="220" width="250" height="44" rx="8" fill={statusSoft} stroke={statusColor} strokeWidth="1.5" />
              <text x="380" y="239" textAnchor="middle" fill={statusColor} fontFamily={FONT_MONO} fontSize="11" fontWeight="600">
                {isFixed ? "5. proxy.ts + dal.ts PASS" : "5. SESSION MISSING"}
              </text>
              <text x="380" y="255" textAnchor="middle" fill="var(--ink)" fontFamily={FONT_SANS} fontSize="12">
                {isFixed ? "CVE-2025-29927 safe session" : "Infinite redirect back to login"}
              </text>
            </svg>
          </div>
        </div>
      )}

      {activeTab === "schema" && (
        <div className="space-y-4">
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-3 sm:p-4">
            <svg
              viewBox="0 0 700 356"
              className={`mx-auto h-auto w-full ${isDeck ? "max-w-[540px]" : "max-w-[700px]"}`}
              role="img"
              aria-label="Top-to-bottom split data ownership diagram showing read-only HTTP reads from legacy MariaDB 5.5 tblowner joined by memberId to 12 outreach models with AES-256-GCM encryption and HMAC blind indexes"
            >
              <defs>
                <marker id="prfc-arr-accent" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent)" />
                </marker>
              </defs>

              {/* Top zone: Legacy MariaDB */}
              <rect x="20" y="14" width="660" height="106" rx="10" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1.5" />
              <text x="40" y="38" fill="var(--ink-muted)" fontFamily={FONT_MONO} fontSize="11" fontWeight="600">
                LEGACY CO-OP MARIADB 5.5.62
              </text>
              <text x="40" y="61" fill="var(--ink)" fontFamily={FONT_SANS} fontSize="14" fontWeight="600">
                Authoritative tblowner (about 400 member-owners)
              </text>
              <text x="40" y="84" fill="var(--ink-muted)" fontFamily={FONT_SANS} fontSize="12">
                Zero copied emails, names, or phones
              </text>
              <text x="40" y="103" fill="var(--ink-muted)" fontFamily={FONT_MONO} fontSize="11">
                Per-request React cache() only · no cross-request Redis PII cache
              </text>

              {/* Boundary arrow + pill */}
              <line x1="350" y1="120" x2="350" y2="178" stroke="var(--accent)" strokeWidth="2" markerEnd="url(#prfc-arr-accent)" />
              <rect x="205" y="135" width="290" height="28" rx="14" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="1.25" />
              <text x="350" y="153" textAnchor="middle" fill="var(--accent)" fontFamily={FONT_MONO} fontSize="11" fontWeight="600">
                8s HTTP read · join on memberId
              </text>

              {/* Bottom zone: Outreach DB */}
              <rect x="20" y="182" width="660" height="160" rx="10" fill="var(--surface)" stroke="var(--accent)" strokeWidth="1.5" />
              <text x="40" y="206" fill="var(--accent)" fontFamily={FONT_MONO} fontSize="11" fontWeight="600">
                OUTREACH DATABASE (12 PRISMA MODELS)
              </text>
              <text x="40" y="229" fill="var(--ink)" fontFamily={FONT_SANS} fontSize="14" fontWeight="600">
                Relational Outreach + Encrypted PII
              </text>

              <rect x="40" y="246" width="302" height="78" rx="8" fill="var(--surface-subtle)" stroke="var(--border)" strokeWidth="1.25" />
              <text x="54" y="269" fill="var(--ink)" fontFamily={FONT_MONO} fontSize="11" fontWeight="600">
                8 Relational Tables
              </text>
              <text x="54" y="290" fill="var(--ink-muted)" fontFamily={FONT_SANS} fontSize="11.5">
                ContactGroups, Messages, Events &amp; RSVPs
              </text>
              <text x="54" y="309" fill="var(--ink-muted)" fontFamily={FONT_MONO} fontSize="10.5">
                Joined only by memberId key
              </text>

              <rect x="358" y="246" width="302" height="78" rx="8" fill="var(--positive-soft)" stroke="var(--positive)" strokeWidth="1.25" />
              <text x="372" y="269" fill="var(--positive)" fontFamily={FONT_MONO} fontSize="11" fontWeight="600">
                AES-256-GCM + HMAC BLIND INDEXES
              </text>
              <text x="372" y="290" fill="var(--ink)" fontFamily={FONT_SANS} fontSize="11.5">
                Referrals, SmsConsent, EmailSuppression
              </text>
              <text x="372" y="309" fill="var(--ink-muted)" fontFamily={FONT_MONO} fontSize="10.5">
                Exact phone_hash &amp; email_hash lookups
              </text>
            </svg>
          </div>

          <div className="grid gap-x-4 gap-y-2 sm:grid-cols-3 lg:grid-cols-4">
            {PRISMA_MODELS.map((model) => (
              <div key={model.name} className="min-w-0 border-b border-[var(--border)] pb-1.5">
                <p className="truncate font-mono text-xs font-semibold text-[var(--ink)]">{model.name}</p>
                <p className="text-xs text-[var(--ink-muted)]">{model.kind}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "queue" && (
        <div className="space-y-4">
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-3 sm:p-4">
            <svg
              viewBox="0 0 680 426"
              className={`mx-auto h-auto w-full ${isDeck ? "max-w-[520px]" : "max-w-[680px]"}`}
              role="img"
              aria-label="Top-to-bottom free-tier email blast split flow filtering about 400 owners through HMAC suppression checks, sending 300 via Brevo REST batches, and queueing the remaining 100 for the 01:00 UTC Vercel cron"
            >
              <defs>
                <marker id="prfc-q-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--ink-muted)" />
                </marker>
                <marker id="prfc-q-pos" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--positive)" />
                </marker>
                <marker id="prfc-q-warn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--warning)" />
                </marker>
              </defs>

              {/* Step 1: Blast */}
              <rect x="180" y="14" width="320" height="64" rx="10" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1.5" />
              <text x="340" y="36" textAnchor="middle" fill="var(--ink-muted)" fontFamily={FONT_MONO} fontSize="11" fontWeight="600">
                ALL-MEMBER BLAST · $0/MO CEILING
              </text>
              <text x="340" y="58" textAnchor="middle" fill="var(--ink)" fontFamily={FONT_SANS} fontSize="14" fontWeight="600">
                About 400 Co-op Owners
              </text>

              <line x1="340" y1="78" x2="340" y2="104" stroke="var(--ink-muted)" strokeWidth="1.75" markerEnd="url(#prfc-q-muted)" />

              {/* Step 2: Suppression */}
              <rect x="180" y="108" width="320" height="66" rx="10" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1.5" />
              <text x="340" y="130" textAnchor="middle" fill="var(--ink-muted)" fontFamily={FONT_MONO} fontSize="11" fontWeight="600">
                CAN-SPAM + RFC 8058
              </text>
              <text x="340" y="151" textAnchor="middle" fill="var(--ink)" fontFamily={FONT_SANS} fontSize="13" fontWeight="600">
                Suppression Filter (HMAC email_hash)
              </text>

              {/* Curved fork into immediate vs overflow lanes */}
              <path d="M 340 174 C 340 202, 172 190, 172 214" fill="none" stroke="var(--positive)" strokeWidth="1.75" markerEnd="url(#prfc-q-pos)" />
              <path d="M 340 174 C 340 202, 508 190, 508 214" fill="none" stroke="var(--warning)" strokeWidth="1.75" markerEnd="url(#prfc-q-warn)" />

              {/* Left branch: 300 immediate */}
              <rect x="20" y="218" width="304" height="84" rx="10" fill="var(--positive-soft)" stroke="var(--positive)" strokeWidth="1.5" />
              <text x="172" y="241" textAnchor="middle" fill="var(--positive)" fontFamily={FONT_MONO} fontSize="11" fontWeight="600">
                FIRST 300 SENT IMMEDIATELY
              </text>
              <text x="172" y="263" textAnchor="middle" fill="var(--ink)" fontFamily={FONT_SANS} fontSize="13" fontWeight="600">
                Brevo REST · 12 batches of 25
              </text>
              <text x="172" y="283" textAnchor="middle" fill="var(--ink-muted)" fontFamily={FONT_SANS} fontSize="12">
                Signed one-click unsubscribe
              </text>

              {/* Right branch: 100 queued -> cron */}
              <rect x="356" y="218" width="304" height="84" rx="10" fill="var(--warning-soft)" stroke="var(--warning)" strokeWidth="1.5" />
              <text x="508" y="241" textAnchor="middle" fill="var(--warning)" fontFamily={FONT_MONO} fontSize="11" fontWeight="600">
                OVERFLOW (#301–400)
              </text>
              <text x="508" y="263" textAnchor="middle" fill="var(--ink)" fontFamily={FONT_MONO} fontSize="12" fontWeight="600">
                status = &apos;queued&apos;
              </text>
              <text x="508" y="283" textAnchor="middle" fill="var(--ink-muted)" fontFamily={FONT_MONO} fontSize="11">
                Saved in MessageRecipient
              </text>

              <line x1="508" y1="302" x2="508" y2="332" stroke="var(--warning)" strokeWidth="1.75" markerEnd="url(#prfc-q-warn)" />

              <rect x="356" y="336" width="304" height="74" rx="10" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1.5" />
              <text x="508" y="359" textAnchor="middle" fill="var(--ink-muted)" fontFamily={FONT_MONO} fontSize="11" fontWeight="600">
                VERCEL CRON · 0 1 * * * UTC
              </text>
              <text x="508" y="380" textAnchor="middle" fill="var(--ink)" fontFamily={FONT_SANS} fontSize="13" fontWeight="600">
                Drains remaining queue next day
              </text>
              <text x="508" y="398" textAnchor="middle" fill="var(--ink-muted)" fontFamily={FONT_MONO} fontSize="11">
                Zero monthly email billing
              </text>
            </svg>
          </div>
          <p className="max-w-[65ch] text-xs leading-relaxed text-[var(--ink-muted)]">
            TCPA SMS safety controls (8 PM to 8 AM Pacific quiet hours, STOP webhook, and four-year
            opt-out retention) stay gated behind <code className="font-mono text-[var(--ink)]">SMS_ENABLED=false</code> until A2P 10DLC approval clears.
          </p>
        </div>
      )}
    </div>
  );
}
