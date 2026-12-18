# ADR 003: Browser-Native Deterministic Compute Over Ephemeral Cloud Demos

## Context

Interactive ML demos hosted on free-tier Python containers suffer from 30-to-60 second cold starts, unexpected 504 timeouts during live interviews, and ongoing operational drift.

## Decision

Run interactive model probes, telemetry evaluations, and stylometric scoring directly in the browser using pure TypeScript domain modules (`src/domains/`) over versioned static artifacts (`public/data/*.json`) rather than hosting live Python demo servers.

## Consequences

- Every interactive visualizer loads instantaneously and works reliably during interviews, walkthroughs, and degraded-network conditions.
- Domain math (`src/domains/classifier/model.ts`, `src/domains/fleet/model.ts`, `src/domains/patch-eval/model.ts`, `src/domains/tagmeme/analyzer.ts`) is tested deterministically with Vitest without DOM or network dependencies.
- Users who want to execute the full Python/spaCy/ONNX pipelines get one-click local CLI verification commands on `/projects/[slug]/`, `/apps/[slug]/`, and Slide Deck Beat 06.
