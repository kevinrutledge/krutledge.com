# ADR 001: Static Export on Cloudflare Pages with Next.js App Router

## Context

`krutledge.com` serves engineering case studies, technical writing with KaTeX math, syndication feeds, and interactive ML/systems evaluation visualizers. DNS for `krutledge.com` runs on Cloudflare.

## Decision

Build with Next.js 15 App Router configured for static export (`output: "export"`, `trailingSlash: true`) and deploy the generated `out/` directory to Cloudflare Pages.

## Consequences

- Zero server maintenance, zero cold-start latency, and unlimited static bandwidth at $0/month.
- Pure React 19 + TypeScript components stay portable across any React stack without relying on Next.js server runtime lock-in.
- All dynamic routes (`projects/[slug]`, `apps/[slug]`, `writing/[slug]`, `notes/[slug]`) must define deterministic `generateStaticParams()` verified during every CI build.
