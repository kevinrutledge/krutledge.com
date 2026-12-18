# ADR 002: Contract-First Static Data Boundary Across Repositories

## Context

The showcase repositories (`job-posting-classifier`, `tagmeme`, `drive-fleet-reliability`, `agent-patch-features`) are pure Python packages, while `krutledge.com` is a static TypeScript/React application.

## Decision

Keep every Python repository independent and communicate across repository boundaries exclusively through schema-versioned static JSON artifacts (`public/data/*.json`) validated at module load and build time with strict Zod schemas (`src/contracts/showcase.ts`).

## Consequences

- Source repositories never take on frontend dependencies or web-server code.
- Any schema drift or missing benchmark field fails unit tests and `next build` immediately instead of rendering broken charts.
- Every plotted number traces back to a committed experiment document or artifact inside its upstream repository.
