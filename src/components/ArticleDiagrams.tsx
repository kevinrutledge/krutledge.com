import type { ArticleDiagramId } from "@/contracts/showcase";

interface ArticleDiagramProps {
  id: ArticleDiagramId;
}

const FONT_SANS = "var(--font-sans, system-ui, sans-serif)";
const FONT_MONO = "var(--font-mono, ui-monospace, monospace)";

/**
 * Theme-safe inline SVG technical schematics embedded directly inside
 * essays and field notes at the exact point where the argument depends on them.
 */
export function ArticleDiagram({ id }: ArticleDiagramProps) {
  if (id === "classifier-3way-cascade") {
    return (
      <figure className="my-8 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
        <div>
          <svg
            viewBox="0 0 680 428"
            className="mx-auto h-auto w-full max-w-[680px]"
            role="img"
            aria-label="Top-to-bottom three-way job-posting cascade routing postings through a title filter, local fp32 ModernBERT ONNX encoder with temperature scaling, and selective Claude Haiku deferral"
          >
            <defs>
              <marker
                id="arrow-muted-c"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--ink-muted)" />
              </marker>
              <marker
                id="arrow-positive-c"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--positive)" />
              </marker>
              <marker
                id="arrow-warning-c"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--warning)" />
              </marker>
            </defs>

            {/* Stage 1: Raw Posting */}
            <rect
              x="190"
              y="14"
              width="300"
              height="62"
              rx="10"
              fill="var(--surface-subtle)"
              stroke="var(--border-strong)"
              strokeWidth="1.5"
            />
            <text x="340" y="36" textAnchor="middle" fill="var(--ink-muted)" fontFamily={FONT_MONO} fontSize="11" fontWeight="600">
              INPUT · JOB POSTING
            </text>
            <text x="340" y="57" textAnchor="middle" fill="var(--ink)" fontFamily={FONT_SANS} fontSize="13" fontWeight="600">
              Title + Full Description Body
            </text>

            {/* Connector 1 -> 2 */}
            <line x1="340" y1="76" x2="340" y2="104" stroke="var(--ink-muted)" strokeWidth="1.75" markerEnd="url(#arrow-muted-c)" />

            {/* Stage 2: Title Filter */}
            <rect
              x="190"
              y="108"
              width="300"
              height="62"
              rx="10"
              fill="var(--surface-subtle)"
              stroke="var(--border-strong)"
              strokeWidth="1.5"
            />
            <text x="340" y="130" textAnchor="middle" fill="var(--ink-muted)" fontFamily={FONT_MONO} fontSize="11" fontWeight="600">
              STAGE 01 · TITLE RULE
            </text>
            <text x="340" y="151" textAnchor="middle" fill="var(--ink)" fontFamily={FONT_SANS} fontSize="13" fontWeight="600">
              Fast exit on explicit senior titles
            </text>

            {/* Connector 2 -> 3 */}
            <line x1="340" y1="170" x2="340" y2="198" stroke="var(--ink-muted)" strokeWidth="1.75" markerEnd="url(#arrow-muted-c)" />

            {/* Stage 3: ModernBERT ONNX */}
            <rect
              x="150"
              y="202"
              width="380"
              height="76"
              rx="10"
              fill="var(--accent-soft)"
              stroke="var(--accent)"
              strokeWidth="1.75"
            />
            <text x="340" y="224" textAnchor="middle" fill="var(--accent)" fontFamily={FONT_MONO} fontSize="11" fontWeight="600">
              STAGE 02 · LOCAL CPU (ONNX)
            </text>
            <text x="340" y="245" textAnchor="middle" fill="var(--ink)" fontFamily={FONT_SANS} fontSize="14" fontWeight="600">
              fp32 ModernBERT
            </text>
            <text x="340" y="264" textAnchor="middle" fill="var(--ink-muted)" fontFamily={FONT_MONO} fontSize="11">
              Temp T = 1.387 · ECE 0.0076
            </text>

            {/* 3-Way Curved Fan-Out */}
            <path d="M 340 278 C 340 310, 119 294, 119 326" fill="none" stroke="var(--positive)" strokeWidth="1.75" markerEnd="url(#arrow-positive-c)" />
            <line x1="340" y1="278" x2="340" y2="326" stroke="var(--ink-muted)" strokeWidth="1.75" markerEnd="url(#arrow-muted-c)" />
            <path d="M 340 278 C 340 310, 561 294, 561 326" fill="none" stroke="var(--warning)" strokeWidth="1.75" markerEnd="url(#arrow-warning-c)" />

            {/* Output 1: Local Positive */}
            <rect x="16" y="330" width="206" height="82" rx="10" fill="var(--positive-soft)" stroke="var(--positive)" strokeWidth="1.5" />
            <text x="119" y="356" textAnchor="middle" fill="var(--positive)" fontFamily={FONT_MONO} fontSize="11" fontWeight="600">
              IN REACH (LOCAL)
            </text>
            <text x="119" y="378" textAnchor="middle" fill="var(--ink)" fontFamily={FONT_SANS} fontSize="12" fontWeight="600">
              High confidence accept
            </text>
            <text x="119" y="396" textAnchor="middle" fill="var(--ink-muted)" fontFamily={FONT_MONO} fontSize="11">
              CPU · ms latency
            </text>

            {/* Output 2: Local Reject */}
            <rect x="237" y="330" width="206" height="82" rx="10" fill="var(--surface-subtle)" stroke="var(--border-strong)" strokeWidth="1.5" />
            <text x="340" y="356" textAnchor="middle" fill="var(--ink)" fontFamily={FONT_MONO} fontSize="11" fontWeight="600">
              OUT OF REACH (LOCAL)
            </text>
            <text x="340" y="378" textAnchor="middle" fill="var(--ink)" fontFamily={FONT_SANS} fontSize="12" fontWeight="600">
              79% local at 0.95% err
            </text>
            <text x="340" y="396" textAnchor="middle" fill="var(--ink-muted)" fontFamily={FONT_MONO} fontSize="11">
              Full-time roles only
            </text>

            {/* Output 3: Defer */}
            <rect x="458" y="330" width="206" height="82" rx="10" fill="var(--warning-soft)" stroke="var(--warning)" strokeWidth="1.5" />
            <text x="561" y="356" textAnchor="middle" fill="var(--warning)" fontFamily={FONT_MONO} fontSize="11" fontWeight="600">
              DEFER → HAIKU
            </text>
            <text x="561" y="378" textAnchor="middle" fill="var(--ink)" fontFamily={FONT_SANS} fontSize="12" fontWeight="600">
              Mid-band + all interns
            </text>
            <text x="561" y="396" textAnchor="middle" fill="var(--ink-muted)" fontFamily={FONT_MONO} fontSize="11">
              Zero blind intern drops
            </text>
          </svg>
        </div>
        <figcaption className="mt-3 border-t border-[var(--border)] pt-2.5 text-xs leading-relaxed text-[var(--ink-muted)]">
          Figure 1. Calibrated three-way routing answers four out of five full-time postings on CPU
          below a 1% error ceiling while escalating ambiguous mid-band scores and all internship
          rows to Claude Haiku.
        </figcaption>
      </figure>
    );
  }

  if (id === "tagmeme-dual-bank") {
    return (
      <figure className="my-8 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
        <div>
          <svg
            viewBox="0 0 700 370"
            className="mx-auto h-auto w-full max-w-[700px]"
            role="img"
            aria-label="Top-to-bottom Tagmeme dual-bank scoring flow splitting spaCy parse features into 9 structural features and 5 surface punctuation features before projecting onto the contrast-to-target axis and running the 5-rule referee"
          >
            <defs>
              <marker
                id="arrow-tag-accent"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent)" />
              </marker>
              <marker
                id="arrow-tag-warn"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--warning)" />
              </marker>
              <marker
                id="arrow-tag-muted"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--ink-muted)" />
              </marker>
              <marker
                id="arrow-tag-danger"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--danger)" />
              </marker>
            </defs>

            {/* Stage 1: Draft -> spaCy */}
            <rect x="190" y="14" width="320" height="70" rx="10" fill="var(--surface-subtle)" stroke="var(--border-strong)" strokeWidth="1.5" />
            <text x="350" y="36" textAnchor="middle" fill="var(--ink-muted)" fontFamily={FONT_MONO} fontSize="11" fontWeight="600">
              4.1 ms WARM · ZERO LLM CALLS
            </text>
            <text x="350" y="57" textAnchor="middle" fill="var(--ink)" fontFamily={FONT_SANS} fontSize="14" fontWeight="600">
              Markdown → spaCy Parse
            </text>
            <text x="350" y="74" textAnchor="middle" fill="var(--ink-muted)" fontFamily={FONT_MONO} fontSize="11">
              14 deterministic features
            </text>

            {/* Curved fork into 2 explicit feature banks */}
            <path d="M 350 84 C 350 112, 177 98, 177 126" fill="none" stroke="var(--accent)" strokeWidth="1.75" markerEnd="url(#arrow-tag-accent)" />
            <path d="M 350 84 C 350 112, 523 98, 523 126" fill="none" stroke="var(--warning)" strokeWidth="1.75" markerEnd="url(#arrow-tag-warn)" />

            {/* Left Bank: Structural */}
            <rect x="14" y="130" width="326" height="82" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="1.5" />
            <text x="177" y="153" textAnchor="middle" fill="var(--accent)" fontFamily={FONT_MONO} fontSize="11" fontWeight="600">
              9 STRUCTURAL FEATURES
            </text>
            <text x="177" y="174" textAnchor="middle" fill="var(--ink)" fontFamily={FONT_SANS} fontSize="12" fontWeight="500">
              Sentence rhythm, clause &amp; parse depth
            </text>
            <text x="177" y="194" textAnchor="middle" fill="var(--ink-muted)" fontFamily={FONT_SANS} fontSize="11.5">
              Logical connectives, nominalizations, nouns
            </text>

            {/* Right Bank: Surface */}
            <rect x="360" y="130" width="326" height="82" rx="10" fill="var(--warning-soft)" stroke="var(--warning)" strokeWidth="1.5" />
            <text x="523" y="153" textAnchor="middle" fill="var(--warning)" fontFamily={FONT_MONO} fontSize="11" fontWeight="600">
              5 SURFACE PUNCTUATION
            </text>
            <text x="523" y="174" textAnchor="middle" fill="var(--ink)" fontFamily={FONT_SANS} fontSize="12" fontWeight="500">
              Em dashes, semicolons, mid-sentence colons
            </text>
            <text x="523" y="194" textAnchor="middle" fill="var(--ink-muted)" fontFamily={FONT_SANS} fontSize="11.5">
              Expletive openers &amp; trailing relative clauses
            </text>

            {/* Coupled bus connecting both banks to both outputs */}
            <line x1="177" y1="212" x2="177" y2="266" stroke="var(--ink-muted)" strokeWidth="1.75" markerEnd="url(#arrow-tag-muted)" />
            <line x1="523" y1="212" x2="523" y2="266" stroke="var(--danger)" strokeWidth="1.75" markerEnd="url(#arrow-tag-danger)" />
            <line x1="177" y1="239" x2="523" y2="239" stroke="var(--border-strong)" strokeWidth="1.5" strokeDasharray="4 4" />

            {/* Output 1: Axis */}
            <rect x="14" y="270" width="326" height="82" rx="10" fill="var(--surface-subtle)" stroke="var(--border-strong)" strokeWidth="1.5" />
            <text x="177" y="294" textAnchor="middle" fill="var(--ink-muted)" fontFamily={FONT_MONO} fontSize="11" fontWeight="600">
              DIRECTIONAL AXIS
            </text>
            <text x="177" y="315" textAnchor="middle" fill="var(--ink)" fontFamily={FONT_SANS} fontSize="13" fontWeight="600">
              0.0 Contrast → 1.0 Target
            </text>
            <text x="177" y="335" textAnchor="middle" fill="var(--positive)" fontFamily={FONT_MONO} fontSize="11">
              Held-out: -0.07 vs +0.82
            </text>

            {/* Output 2: Referee */}
            <rect x="360" y="270" width="326" height="82" rx="10" fill="var(--danger-soft)" stroke="var(--danger)" strokeWidth="1.5" />
            <text x="523" y="294" textAnchor="middle" fill="var(--danger)" fontFamily={FONT_MONO} fontSize="11" fontWeight="600">
              5-RULE REFEREE
            </text>
            <text x="523" y="315" textAnchor="middle" fill="var(--ink)" fontFamily={FONT_SANS} fontSize="13" fontWeight="600">
              Flags surface_only edits
            </text>
            <text x="523" y="335" textAnchor="middle" fill="var(--ink-muted)" fontFamily={FONT_MONO} fontSize="11">
              surf drop ≥ 0.25, struct &lt; 0.10
            </text>
          </svg>
        </div>
        <figcaption className="mt-3 border-t border-[var(--border)] pt-2.5 text-xs leading-relaxed text-[var(--ink-muted)]">
          Figure 1. Keeping punctuation habits separate from sentence structure stops a revision
          from turning a style score green merely by stripping em dashes.
        </figcaption>
      </figure>
    );
  }

  if (id === "mpi-barrier-skew") {
    const ranks = ["Rank 0", "Rank 1", "Rank 2", "Rank 3", "Rank 4", "Rank 5", "Rank 6", "Rank 7"];
    return (
      <figure className="my-8 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
        <div className="overflow-x-auto">
          <svg
            viewBox="0 0 780 250"
            className="h-auto w-full min-w-[600px]"
            role="img"
            aria-label="Eight-rank SDSC Expanse MPI Gantt timeline showing Rank 0 running periodic accuracy evaluation while Ranks 1 through 7 idle inside MPI_Allreduce"
          >
            <defs>
              <pattern
                id="idle-hatch"
                width="8"
                height="8"
                patternTransform="rotate(45 0 0)"
                patternUnits="userSpaceOnUse"
              >
                <line x1="0" y1="0" x2="0" y2="8" stroke="var(--danger)" strokeWidth="2" strokeOpacity="0.45" />
              </pattern>
            </defs>

            {/* Legend */}
            <rect x="84" y="8" width="12" height="12" rx="2" fill="var(--accent)" />
            <text x="102" y="18" fill="var(--ink)" fontFamily={FONT_SANS} fontSize="12">
              SGD step compute (1.0 ms)
            </text>
            <rect x="298" y="8" width="12" height="12" rx="2" fill="var(--warning)" />
            <text x="316" y="18" fill="var(--ink)" fontFamily={FONT_SANS} fontSize="12">
              Rank 0 accuracy check
            </text>
            <rect x="486" y="8" width="12" height="12" rx="2" fill="url(#idle-hatch)" stroke="var(--danger)" strokeWidth="1" />
            <text x="504" y="18" fill="var(--ink)" fontFamily={FONT_SANS} fontSize="12">
              Barrier wait counted as &quot;comm&quot;
            </text>

            {/* Sync Barrier Dashed Line */}
            <line x1="590" y1="30" x2="590" y2="220" stroke="var(--border-strong)" strokeWidth="1.5" strokeDasharray="4 4" />
            <text x="590" y="238" textAnchor="middle" fill="var(--ink-muted)" fontFamily={FONT_MONO} fontSize="11">
              MPI_Allreduce releases
            </text>

            {ranks.map((label, idx) => {
              const y = 36 + idx * 23;
              const isRank0 = idx === 0;
              return (
                <g key={label}>
                  <text x="72" y={y + 13} textAnchor="end" fill="var(--ink-muted)" fontFamily={FONT_MONO} fontSize="11">
                    {label}
                  </text>
                  {/* Step 1 compute */}
                  <rect x="84" y={y} width="126" height="16" rx="3" fill="var(--accent)" />
                  {/* Step 2 compute */}
                  <rect x="218" y={y} width="126" height="16" rx="3" fill="var(--accent)" />
                  {/* Skew window */}
                  {isRank0 ? (
                    <rect x="352" y={y} width="234" height="16" rx="3" fill="var(--warning)" />
                  ) : (
                    <rect
                      x="352"
                      y={y}
                      width="234"
                      height="16"
                      rx="3"
                      fill="url(#idle-hatch)"
                      stroke="var(--danger)"
                      strokeWidth="1"
                    />
                  )}
                  {/* Next step after barrier */}
                  <rect x="596" y={y} width="126" height="16" rx="3" fill="var(--accent)" />
                </g>
              );
            })}
          </svg>
        </div>
        <figcaption className="mt-3 border-t border-[var(--border)] pt-2.5 text-xs leading-relaxed text-[var(--ink-muted)]">
          Figure 1. On SDSC Expanse, worker ranks 1 through 7 finished their 1.0 ms gradient step
          on time and then waited inside MPI_Allreduce while Rank 0 ran periodic accuracy passes,
          reducing 7.99× steady compute scaling to 6.53× wall speedup.
        </figcaption>
      </figure>
    );
  }

  return (
    <figure className="my-8 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
      <div>
        <svg
          viewBox="0 0 680 462"
          className="mx-auto h-auto w-full max-w-[680px]"
          role="img"
          aria-label="Continuous vertical Kubernetes graceful pod termination timeline showing SIGTERM at t = 0s, a parallel fork where preStop sleep 5 keeps the FastAPI socket open while kube-proxy removes the pod from the Service, rejoining at t = 5s with no new traffic, draining in-flight replies, and exiting cleanly with zero resets"
        >
          <defs>
            <marker
              id="arrow-k8s-accent"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent)" />
            </marker>
            <marker
              id="arrow-k8s-muted"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--ink-muted)" />
            </marker>
            <marker
              id="arrow-k8s-positive"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--positive)" />
            </marker>
          </defs>

          {/* Step 1: t = 0s SIGTERM */}
          <rect
            x="170"
            y="14"
            width="340"
            height="58"
            rx="10"
            fill="var(--warning-soft)"
            stroke="var(--warning)"
            strokeWidth="1.5"
          />
          <text x="340" y="36" textAnchor="middle" fill="var(--warning)" fontFamily={FONT_MONO} fontSize="11" fontWeight="600">
            t = 0s · SIGTERM SCHEDULED
          </text>
          <text x="340" y="57" textAnchor="middle" fill="var(--ink)" fontFamily={FONT_SANS} fontSize="13" fontWeight="600">
            Pod enters Terminating state
          </text>

          {/* Smooth Bezier fork into concurrent 0s -> 5s lanes */}
          <path
            d="M 340 72 C 340 98, 168 86, 168 112"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="1.75"
            markerEnd="url(#arrow-k8s-accent)"
          />
          <path
            d="M 340 72 C 340 98, 512 86, 512 112"
            fill="none"
            stroke="var(--ink-muted)"
            strokeWidth="1.75"
            markerEnd="url(#arrow-k8s-muted)"
          />

          {/* Center parallel indicator */}
          <line
            x1="340"
            y1="124"
            x2="340"
            y2="180"
            stroke="var(--border-strong)"
            strokeWidth="1.25"
            strokeDasharray="3 4"
          />
          <text x="340" y="206" textAnchor="middle" fill="var(--ink-muted)" fontFamily={FONT_MONO} fontSize="10" fontWeight="600">
            0s → 5s PARALLEL
          </text>

          {/* Left Concurrent Lane: Pod preStop */}
          <rect
            x="24"
            y="116"
            width="288"
            height="74"
            rx="10"
            fill="var(--accent-soft)"
            stroke="var(--accent)"
            strokeWidth="1.5"
          />
          <text x="168" y="138" textAnchor="middle" fill="var(--accent)" fontFamily={FONT_MONO} fontSize="11" fontWeight="600">
            POD LIFECYCLE HOOK
          </text>
          <text x="168" y="159" textAnchor="middle" fill="var(--ink)" fontFamily={FONT_MONO} fontSize="12" fontWeight="600">
            preStop: sleep 5
          </text>
          <text x="168" y="178" textAnchor="middle" fill="var(--ink-muted)" fontFamily={FONT_SANS} fontSize="12">
            Keeps FastAPI socket open
          </text>

          {/* Right Concurrent Lane: kube-proxy endpoint removal */}
          <rect
            x="368"
            y="116"
            width="288"
            height="74"
            rx="10"
            fill="var(--surface-subtle)"
            stroke="var(--border-strong)"
            strokeWidth="1.5"
          />
          <text x="512" y="138" textAnchor="middle" fill="var(--ink-muted)" fontFamily={FONT_MONO} fontSize="11" fontWeight="600">
            SERVICE ENDPOINTS
          </text>
          <text x="512" y="159" textAnchor="middle" fill="var(--ink)" fontFamily={FONT_SANS} fontSize="13" fontWeight="600">
            kube-proxy updates rules
          </text>
          <text x="512" y="178" textAnchor="middle" fill="var(--ink-muted)" fontFamily={FONT_SANS} fontSize="12">
            Removes pod IP from Service
          </text>

          {/* Smooth Bezier join back to central time spine */}
          <path
            d="M 168 190 C 168 218, 340 206, 340 232"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="1.75"
            markerEnd="url(#arrow-k8s-accent)"
          />
          <path
            d="M 512 190 C 512 218, 340 206, 340 232"
            fill="none"
            stroke="var(--ink-muted)"
            strokeWidth="1.75"
            markerEnd="url(#arrow-k8s-muted)"
          />

          {/* Step 2: t = 5s milestone */}
          <rect
            x="180"
            y="236"
            width="320"
            height="40"
            rx="20"
            fill="var(--surface)"
            stroke="var(--accent)"
            strokeWidth="1.5"
          />
          <text x="340" y="260" textAnchor="middle" fill="var(--ink)" fontFamily={FONT_SANS} fontSize="13" fontWeight="600">
            t = 5s · No new traffic reaches pod
          </text>

          {/* Connector 2 -> 3 */}
          <line
            x1="340"
            y1="276"
            x2="340"
            y2="302"
            stroke="var(--positive)"
            strokeWidth="1.75"
            markerEnd="url(#arrow-k8s-positive)"
          />

          {/* Step 3: Drain in-flight */}
          <rect
            x="150"
            y="306"
            width="380"
            height="60"
            rx="10"
            fill="var(--positive-soft)"
            stroke="var(--positive)"
            strokeWidth="1.5"
          />
          <text x="340" y="328" textAnchor="middle" fill="var(--positive)" fontFamily={FONT_MONO} fontSize="11" fontWeight="600">
            DRAIN IN-FLIGHT REQUESTS
          </text>
          <text x="340" y="349" textAnchor="middle" fill="var(--ink)" fontFamily={FONT_SANS} fontSize="13" fontWeight="600">
            FastAPI finishes open replies &amp; closes sockets
          </text>

          {/* Connector 3 -> 4 */}
          <line
            x1="340"
            y1="366"
            x2="340"
            y2="392"
            stroke="var(--positive)"
            strokeWidth="1.75"
            markerEnd="url(#arrow-k8s-positive)"
          />

          {/* Step 4: Clean Exit */}
          <rect
            x="170"
            y="396"
            width="340"
            height="54"
            rx="10"
            fill="var(--surface)"
            stroke="var(--positive)"
            strokeWidth="1.75"
          />
          <text x="340" y="417" textAnchor="middle" fill="var(--positive)" fontFamily={FONT_MONO} fontSize="11" fontWeight="600">
            CLEAN EXIT
          </text>
          <text x="340" y="438" textAnchor="middle" fill="var(--ink)" fontFamily={FONT_SANS} fontSize="13" fontWeight="600">
            0 / 200 resets · 5s rehearsed rollback
          </text>
        </svg>
      </div>
      <figcaption className="mt-3 border-t border-[var(--border)] pt-2.5 text-xs leading-relaxed text-[var(--ink-muted)]">
        Figure 2. Keeping the pod alive for five seconds lets endpoint removal propagate in
        parallel before FastAPI stops accepting sockets, keeping rolling updates and rollbacks
        error-free under load.
      </figcaption>
    </figure>
  );
}
