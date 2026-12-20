/**
 * Validated catalog of showcased repositories and visual-first case studies.
 *
 * Every entry parses through ProjectCaseStudySchema at module load so broken URLs,
 * missing fields, or schema drift fail build and tests immediately.
 */

import {
  ProjectCaseStudySchema,
  type ProjectCaseStudy,
} from "../contracts/showcase.ts";

const RAW_CASE_STUDIES: readonly ProjectCaseStudy[] = [
  {
    slug: "job-posting-classifier",
    title: "Job Posting Seniority Classifier",
    pillar: "ML Systems",
    oneLineSummary:
      "Filters scraped engineering postings on CPU with calibrated ModernBERT ONNX and defers uncertain roles and internships to Claude Haiku.",
    headlineMetric: "4 of 5 postings local at under 1% error",
    metricMeaning:
      "Runs fp32 ModernBERT ONNX locally on CPU (79.1% coverage at 0.95% error, 0.950 future temporal F1) while beating TF-IDF by +0.062 F1 (McNemar p < 10⁻⁶).",
    stack: [
      "Python",
      "PyTorch",
      "ONNX Runtime",
      "MLX",
      "FastAPI",
      "Kubernetes",
      "SQLite",
    ],
    githubUrl: "https://github.com/kevinrutledge/job-posting-classifier",
    keySourcePath: "docs/experiments.md",
    liveAppPath: "/apps/job-posting-classifier/",
    cliCommand:
      "git clone https://github.com/kevinrutledge/job-posting-classifier && pytest -q",
    featured: true,
    interactiveWidget: "classifier",
    takeaway:
      "Job boards label both junior and senior roles 'Software Engineer' while placing six-year experience floors in the body. I distilled Claude Haiku into a small local CPU encoder that settles clear cases and defers uncertain postings and internships, then caught teacher label noise with a B-spline probe.",
    walkthrough: {
      label: "One Ambiguous 'Software Engineer' Posting",
      sample:
        "Title: Software Engineer | Body: '...6+ years building distributed services, M.S. preferred...'",
      steps: [
        "Title rule passes the row through because 'Software Engineer' carries no explicit seniority tag.",
        "fp32 ModernBERT ONNX scores the full title and body on CPU with temperature scaling (T = 1.387).",
        "High-confidence scores settle locally, while mid-band scores and all internships route to Claude Haiku.",
      ],
      result:
        "Clear postings resolve in milliseconds on CPU at 0.95% error, and ambiguous edge cases escalate before causing a false drop.",
    },
    keyFormula: {
      label: "Temperature-Scaled Calibration & Three-Way Deferral",
      latex:
        "\\begin{aligned} \\hat{p}(x) &= \\sigma\\!\\left(\\frac{\\ell(x)}{T}\\right) \\\\[6pt] T &= 1.387 \\\\[4pt] \\text{ECE} &= 0.0076 \\end{aligned}",
      attribution:
        "Calibrates fp32 ModernBERT logits before applying confidence gates, resolving four out of five full-time postings on CPU at 0.95% error while escalating uncertain rows to Claude Haiku.",
      symbols: [
        "$\\hat{p}(x)$ — calibrated probability that posting $x$ is in reach",
        "$\\sigma(\\cdot)$ — logistic sigmoid mapping scaled logits into $(0, 1)$",
        "$\\ell(x)$ — raw fp32 ModernBERT logit for posting $x$",
        "$T = 1.387$ — scalar temperature fit by minimizing validation negative log-likelihood",
        "$\\text{ECE}$ — Expected Calibration Error across 10 confidence bins on 4,104 future rows",
      ],
      derivation: {
        summary: "Show calibration & deferral gate derivation",
        steps: [
          "Fit scalar $T > 0$ on the held-out calibration split by minimizing binary cross-entropy $-\\sum_i [y_i \\log \\sigma(\\ell_i / T) + (1 - y_i) \\log(1 - \\sigma(\\ell_i / T))]$ without altering class rank order.",
          "Evaluate calibration on 4,104 post-cutoff postings via 10-bin Expected Calibration Error $\\text{ECE} = \\sum_{b=1}^{10} \\frac{|B_b|}{N} \\left|\\text{acc}(B_b) - \\text{conf}(B_b)\\right| = 0.0076$.",
          "Select lower and upper deferral cutoffs $(\\tau_{\\text{low}}, \\tau_{\\text{high}})$ on validation to maximize local coverage subject to local error $\\le 1\\%$, routing $\\hat{p}(x) \\in [\\tau_{\\text{low}}, \\tau_{\\text{high}}]$ and all internships to Claude Haiku.",
        ],
      },
    },
    technicalDetails: {
      summary: "Training, Calibration & Container Specs",
      items: [
        "Deduplicated 12,757 connected repost components in SQLite anchored to earliest first-seen date before cutting a post-2026-11-03 future holdout (4,914 rows, 1,968 hard full-time).",
        "Exported ettin-encoder-68m to dynamic-axis fp32 ONNX ($\\max |\\Delta| = 2.34 \\times 10^{-5}$, 0/200 parity diffs) and calibrated probabilities with $T = 1.387$ (0.0076 ECE, 0.0311 Brier, 0.979 PR-AUC across 4,104 future postings).",
        "Serialized inference with BATCH = 1 and threading.Lock() to cap peak pod memory at 1,312 MiB alongside bge-small-en-v1.5 retrieval inside a 1.5 GiB Kubernetes limit.",
      ],
    },
    whiteboard: {
      eyebrow: "Problem & Mental Model",
      impactHeadline:
        "Answer four out of five engineering postings on CPU below 1% error, verified with a monotonic boundary probe",
      scopeSummary:
        "About 12,800 grouped postings · about 4,900 future holdout rows · more than 98,000 error-free k6 load requests",
      situation:
        "My job-search pipeline pulls thousands of scraped software engineering postings across full-time and internship lanes and has to decide whether each role fits an early-career candidate.",
      complication:
        "Generic titles like 'Software Engineer' hide six-year experience floors and graduate-degree gates in the description, so a title filter stalls at 0.762 precision. Sending every posting to Claude Haiku solves accuracy, but API latency and cost stack up fast on a backlog.",
      coreQuestion:
        "Can a lightweight CPU encoder handle roughly 80% of traffic locally below a 1% error bar, defer borderline cases safely to Haiku, and reveal whether it memorized bad teacher labels?",
      scaleOrScope: "About 12,800 grouped postings · post-cutoff temporal holdout",
      constraints: [
        "Keep local full-time error at or below 1% and defer every internship row to Haiku so no internship is dropped without review.",
        "Keep PyTorch out of the Linux CPU serving image and stay under 1.5 GiB peak pod memory beside bge-small-en-v1.5 retrieval.",
        "Evaluate strictly after a 2026-11-03 time cutoff with duplicate repost clusters stripped so no near-identical job leaks across splits.",
      ],
    },
    tradeoffs: {
      eyebrow: "Model & Serving Tradeoffs",
      assertionTitle:
        "A single fp32 ModernBERT ONNX encoder beat linear baselines on accuracy and beat a 1.7B LLM on internships and serving cost",
      options: [
        {
          name: "Title Rules + Two-Column TF-IDF",
          status: "baseline",
          mechanism:
            "Regex title filter isolating hard postings, followed by calibrated linear TF-IDF over title and description.",
          upside:
            "Runs in milliseconds on CPU with zero neural training and settles clear title-level rows with 1/289 test errors.",
          costOrRisk:
            "Stalls at 0.888 future temporal F1 on postings with seniority floors in the body, trailing ModernBERT by 0.062 F1 (McNemar p < 10⁻⁶).",
        },
        {
          name: "QLoRA Qwen3-1.7B-4bit (MLX)",
          status: "rejected",
          mechanism:
            "4-bit quantized 1.7B causal LLM fine-tuned via LoRA on Apple silicon.",
          upside:
            "Matched ModernBERT on temporal full-time accuracy (978/1,025 each, McNemar p = 1.0).",
          costOrRisk:
            "Dropped to 0.437 F1 on internships (vs 0.805), ran 2.5x slower (2.04s median on M3 GPU), hit MLX Adam resume spikes, and requires macOS.",
        },
        {
          name: "B-Spline Policy Logistic Probe",
          status: "rejected",
          mechanism:
            "Unconstrained cubic B-spline over stated experience years plus five binary body-policy flags.",
          upside:
            "Reaches 0.917 temporal F1 (+0.028 over TF-IDF) and exposes exact log-odds cliffs (-1.23 median from 5 to 6 years).",
          costOrRisk:
            "Trails ModernBERT by 0.033 temporal F1, so I kept it beside the encoder as a boundary audit probe rather than the served model.",
        },
        {
          name: "ModernBERT 68M fp32 ONNX + Cascade",
          status: "chosen",
          mechanism:
            "Single fp32 ettin-encoder-68m exported to ONNX Runtime with temperature scaling (T = 1.387) and three-way routing (in_reach, out_of_reach, defer).",
          upside:
            "Hits 0.955 test and 0.950 future temporal F1, covers 79.1% locally at 0.95% error, matches PyTorch on 200/200 parity checks, and ships without PyTorch in Docker.",
          costOrRisk:
            "Defers about 21% of borderline full-time rows and all internships to Claude Haiku, and needs BATCH = 1 locking to keep peak memory near 1.3 GiB.",
        },
      ],
      verdict:
        "Routing clear postings through one fp32 CPU encoder while escalating uncertain rows and internships to Haiku keeps LLM-level safety without paying API cost on routine traffic.",
    },
    architecture: {
      eyebrow: "Pipeline & Serving Boundaries",
      assertionTitle:
        "Isolating deduplication, spline auditing, ONNX export, and pod draining keeps leakage out of splits and PyTorch out of Kubernetes",
      layout: "pipeline",
      layers: [
        {
          id: "ingest",
          stage: "Layer 01",
          title: "Read-Only SQLite Export",
          metric: "685 eval twins stripped",
          ioBoundary: "jobs.db -> deduplicated JSONL + SHA-256",
          constraint:
            "Groups reposts into about 12,800 connected components anchored to earliest first-seen date before splitting the post-cutoff future holdout.",
          sourceHint: "src/dataset/export.py",
          sourceUrl:
            "https://github.com/kevinrutledge/job-posting-classifier/blob/main/src/dataset/export.py",
        },
        {
          id: "audit",
          stage: "Layer 02",
          title: "B-Spline Monotonicity Probe",
          metric: "0.917 temporal F1",
          ioBoundary: "stated years + 5 flags -> log-odds curve",
          constraint:
            "Fits an unconstrained cubic B-spline with 1,000 grouped bootstrap draws to test whether predicted eligibility drops cleanly as required years rise.",
          sourceHint: "src/baselines/policy_logistic.py",
          sourceUrl:
            "https://github.com/kevinrutledge/job-posting-classifier/blob/main/src/baselines/policy_logistic.py",
        },
        {
          id: "distill",
          stage: "Layer 03",
          title: "fp32 ONNX Export & Cascade",
          metric: "0/200 parity diffs",
          ioBoundary: "PyTorch ModernBERT -> model.onnx (T=1.387)",
          constraint:
            "Exports dynamic-axis fp32 ONNX (max |diff| = 2.34 × 10⁻⁵) and applies per-lane cascade thresholds so full-time traffic routes locally while internships defer.",
          sourceHint: "src/encoder/export_onnx.py",
          sourceUrl:
            "https://github.com/kevinrutledge/job-posting-classifier/blob/main/src/encoder/export_onnx.py",
        },
        {
          id: "serve",
          stage: "Layer 04",
          title: "FastAPI + Kubernetes Serving",
          metric: "98k+ k6 reqs · 0% err",
          ioBoundary: "HTTP JSON -> in_reach / out_of_reach / defer",
          constraint:
            "Runs serialized BATCH = 1 inference behind threading.Lock() at about 1.3 GiB peak memory with preStop: sleep 5 draining and a rehearsed five-second rollback.",
          sourceHint: "k8s/deployment.yaml",
          sourceUrl:
            "https://github.com/kevinrutledge/job-posting-classifier/blob/main/k8s/deployment.yaml",
        },
      ],
    },
    evidence: {
      eyebrow: "Temporal Shift, Policy Monotonicity & Calibration",
      assertionTitle:
        "ModernBERT ONNX loses only 0.005 F1 under temporal shift and stays calibrated to 0.0076 ECE",
      figureGuide:
        "Switch between the benchmark comparison, the B-spline years probe (drag required years from 5 to 6 for the policy cliff, then 9 to 12 for the mislabel bump), and the 10-bin calibration curve below.",
      cards: [
        {
          label: "Hard Full-Time Future F1",
          value: "0.950",
          baseline: "vs 0.888 TF-IDF (+0.062)",
          meaning:
            "95% bootstrap interval [0.941, 0.958] across 1,968 future postings (McNemar p < 10⁻⁶).",
        },
        {
          label: "Live Shadow Cascade",
          value: "79.1% covered",
          baseline: "0.95% error across 2,268 rows",
          meaning:
            "Clears the 1% local error cap on CPU while escalating ambiguous rows and internships to Haiku.",
        },
        {
          label: "Probability Calibration",
          value: "0.0076 ECE",
          baseline: "0.0311 Brier · 0.979 PR-AUC",
          meaning:
            "Temperature-scaled scores across 4,104 future postings align tightly with observed positive rates.",
        },
        {
          label: "Serving Resilience",
          value: "5s rollback",
          baseline: "98,771 k6 requests · 0% errors",
          meaning:
            "ONNX pods with no PyTorch cap peak memory at 1,312 MiB with graceful preStop connection draining.",
        },
      ],
    },
    failureAudit: {
      eyebrow: "What the Boundary Audit Caught",
      assertionTitle:
        "A 0.955 F1 headline hid sparse-tail teacher mislabels, internship recall loss, and rollout resets",
      deltaBadge: "+0.87 log-odds mislabel bump at 9-12 yr",
      stepLabels: ["Passed Benchmarks", "Audit Caught", "What Changed"],
      whatLookedGreen:
        "The fp32 ModernBERT ONNX encoder scored 0.955 test F1 and 0.950 future temporal F1 with 0.0076 ECE, passing every standard aggregate metric.",
      whatTheAuditCaught:
        "Bootstrap sampling on the B-spline curve turned up a +0.87 log-odds uptick ([0.30, 1.57]) from 9 to 12 years driven by 2 of 35 sparse-tail postings Haiku had mislabeled positive. On top of that, every tested internship cascade band dropped valid internships (3.45% test and 12.5% hand-checked error), and rolling updates hit connection resets without graceful draining.",
      howItWasFixed:
        "I flagged the mislabeled tail rows for dataset cleanup, locked CASCADED_LANES to full_time so every internship defers to Haiku, serialized inference with BATCH = 1 and threading.Lock() to prevent 1.5 GiB OOMs, and added preStop: sleep 5 in k8s/deployment.yaml before verifying more than 98,000 load requests with no errors.",
      honestLimit:
        "Local CPU routing covers full-time roles only. Internships still defer 100% to Claude Haiku because the local encoder had too few negative internship examples to guarantee a sub-1% drop rate.",
    },
    takeHome: {
      assertionTitle:
        "Pairing a calibrated CPU cascade with a spline audit caught tail errors that 0.955 F1 hid",
      points: [
        "Four out of five full-time postings resolve locally on CPU at 0.95% error without running PyTorch in Kubernetes or paying LLM latency on routine roles.",
        "Fitting an unconstrained B-spline probe beside the encoder exposed 2 of 35 mislabeled postings requiring 11 to 15 years and forced full deferral on internships.",
        "Lock-bounded memory, 0/200 ONNX parity diffs, and a rehearsed five-second rollback kept more than 98,000 k6 load requests error-free.",
      ],
      repoAccess: "public",
    },
    deckVisuals: {
      beforeAfter: {
        beforeLabel: "Title Rules Alone",
        beforeValue: "76% precision",
        beforeNote: "Generic titles hide six-year floors and graduate-degree gates",
        afterLabel: "CPU ONNX Cascade",
        afterValue: "4 of 5 local under 1% err",
        afterNote: "0.95 future F1 on CPU while uncertain 20% and interns defer to Haiku",
      },
      whiteboardNodes: [
        { step: "01", title: "Strip Duplicate Reposts", anchor: "About 12.8k grouped" },
        { step: "02", title: "Audit Policy Curve", anchor: "B-spline probe" },
        { step: "03", title: "Calibrate 3-Way Cascade", anchor: "79% local" },
        { step: "04", title: "Serve Without PyTorch", anchor: "5s rollback" },
      ],
      matrixColumns: ["Future F1", "Runtime & Cost", "Key Limit"],
      matrixRows: [
        {
          option: "Title Rules + TF-IDF",
          status: "baseline",
          cells: [
            { verdict: "fail", label: "0.89 future F1" },
            { verdict: "pass", label: "Millisecond CPU" },
            { verdict: "fail", label: "Misses body gates" },
          ],
        },
        {
          option: "QLoRA Qwen3-1.7B",
          status: "rejected",
          cells: [
            { verdict: "fail", label: "0.44 intern F1" },
            { verdict: "fail", label: "2s on M3 GPU only" },
            { verdict: "fail", label: "No Linux CPU K8s" },
          ],
        },
        {
          option: "B-Spline Policy Probe",
          status: "rejected",
          cells: [
            { verdict: "warn", label: "0.92 future F1" },
            { verdict: "pass", label: "Fully interpretable" },
            { verdict: "warn", label: "Kept as audit tool" },
          ],
        },
        {
          option: "ModernBERT ONNX Cascade",
          status: "chosen",
          cells: [
            { verdict: "pass", label: "0.95 future F1" },
            { verdict: "pass", label: "CPU ONNX (no PyTorch)" },
            { verdict: "warn", label: "Defers 21% + interns" },
          ],
        },
      ],
      auditSteps: [
        {
          label: "Passed Benchmarks",
          stat: "0.955 F1",
          summary: "Aggregate test and future F1 cleared every benchmark cleanly.",
        },
        {
          label: "Audit Caught",
          stat: "+0.87 bump",
          summary: "B-spline bootstrap exposed teacher mislabels at 11-15 yr and intern drops.",
        },
        {
          label: "What Changed",
          stat: "98k+ reqs · 0% err",
          summary: "Deferred all internships to Haiku, locked BATCH=1, and added 5s preStop drain.",
        },
      ],
      takeawayTiles: [
        { stat: "4 of 5", label: "Answered Locally", caption: "Handles 79% of traffic on CPU under 1% error" },
        { stat: "+6.2 pts", label: "Over TF-IDF", caption: "Scores 0.95 F1 on future postings with 0.8% ECE" },
        { stat: "5 sec", label: "Rehearsed Rollback", caption: "ONNX pods without PyTorch tested past 98,000 requests" },
      ],
    },
  },
  {
    slug: "drive-fleet-reliability",
    title: "Drive Fleet Reliability & ECOD Anomaly Ranking",
    pillar: "Data Science",
    oneLineSummary:
      "Streams Backblaze SMART logs across more than 350,000 drives to rank failing disks with unsupervised ECOD and model fleet survival.",
    headlineMetric: "1.65x more failing disks caught on the same shift",
    metricMeaning:
      "At a Top 0.1% monthly inspection budget, parameter-free ECOD catches 14.0% vs 8.5% of 30-day failures (and 40.3% vs 32.8% at Top 1%) using zero failure labels.",
    stack: ["Python", "DuckDB", "Parquet", "PyOD (ECOD)", "lifelines", "SciPy"],
    githubUrl: "https://github.com/kevinrutledge/drive-fleet-reliability",
    keySourcePath: "docs/detector.md",
    liveAppPath: "/apps/drive-fleet-reliability/",
    cliCommand:
      "git clone https://github.com/kevinrutledge/drive-fleet-reliability && pytest -q",
    featured: true,
    interactiveWidget: "fleet",
    takeaway:
      "Data centers run hundreds of thousands of hard drives while technicians can only inspect a small slice each month. After unwrapping Seagate firmware counters that rolled back to zero, I ranked each drive model by empirical tail rarity with zero failure labels and found why proactive retirements let a constant failure rate beat Weibull.",
    walkthrough: {
      label: "One Monthly Shift Across 23 Drive Models",
      sample:
        "Model ST12000NM0008: 1 pending sector (SMART 197) vs a healthy model with noisy command timeouts (SMART 188)",
      steps: [
        "Stream raw quarterly CSV archives through DuckDB and unwrap Seagate SMART 9 drops past 10,000 hours.",
        "Fit parameter-free ECOD separately per drive model on log(1 + count) across five SMART counters with zero failure labels.",
        "Rank the fleet and inspect only the top 0.1%, 0.5%, or 1.0% of checkpoints that fit the monthly labor budget.",
      ],
      result:
        "Rare fatal counter spikes rise to the top of the shift queue instead of getting buried under high-count noisy counters.",
    },
    keyFormula: {
      label: "Per-Model Unsupervised ECOD Tail Score",
      latex:
        "\\begin{aligned} O(x) &= -\\sum_{j=1}^{5} \\log \\hat{p}_j\\!\\left(\\log(1 + x_j)\\right) \\\\[6pt] \\hat{p}_j &= \\text{skew-selected ECDF tail} \\end{aligned}",
      attribution:
        "Scores each drive strictly inside its own hardware model with zero failure labels, lifting 30-day failure capture 1.65× over raw counter sums at a Top 0.1% monthly shift budget.",
      symbols: [
        "$O(x)$ — aggregate anomaly score for drive checkpoint $x$ (higher means rarer)",
        "$x_j$ — raw count for SMART counter $j \\in \\{5, 187, 188, 197, 198\\}$",
        "$\\hat{p}_j(\\cdot)$ — empirical CDF tail probability fit within the drive's own hardware model",
        "ECOD — Empirical Cumulative Distribution Outlier Detection (no hyperparameters or failure labels)",
      ],
      derivation: {
        summary: "Show per-model tail probability derivation",
        steps: [
          "Compress heavy-tailed SMART counts per hardware model with $u_j = \\log(1 + x_j)$ so noisy high-count attributes (SMART 188 timeouts) cannot swamp single pending sectors (SMART 197).",
          "Estimate left and right empirical CDF tails $\\hat{F}_j(u_j)$ and $1 - \\hat{F}_j(u_j)$ strictly within the drive's model cohort and pick the tail direction from the model's sample skewness.",
          "Sum negative log tail probabilities $-\\sum_{j=1}^{5} \\log \\hat{p}_j(u_j)$ so drives sitting in rare extreme tails across fatal counters rank first inside a fixed Top 0.1%, 0.5%, or 1.0% shift budget.",
        ],
      },
    },
    technicalDetails: {
      summary: "Telemetry Splits, Hazard Deviance & SMART Counters",
      items: [
        "10 Backblaze quarters (Q1 2024 through Q2 2026, 25M to 32M rows and about 12 GB unpacked per quarter) streamed inside a 16 GB RAM budget via DuckDB TRY_CAST and atomic .parquet.partial writes.",
        "Five SMART counters used in the chosen detector: SMART 5 (reallocated sectors), 187 (uncorrectable errors), 188 (command timeout), 197 (current pending sectors), and 198 (offline uncorrectable). Adding SMART 199 and 12 degraded every H1 2025 validation cut (41.2% to 38.7% at Top 1%, 0.101 to 0.097 mAP).",
        "Held-out hazard test across 24 models (4,599 observed failures): Constant AFR predicted 4,599 failures (deviance 896) vs Weibull predicting 5,248 (deviance 948) with 4 validation shape-0 collapses.",
      ],
    },
    whiteboard: {
      eyebrow: "Fleet Triage & Survival Problem",
      impactHeadline:
        "Catch 1.65x more failing drives on the same shift using zero failure labels",
      scopeSummary:
        "More than 350,000 drives across 10 quarters · 23 held-out HDD models · about 4,300 drives recovered from SMART 9 wraps",
      situation:
        "Operating more than 350,000 spinning hard drives comes down to two recurring calls: which tiny 0.1% to 1.0% slice of disks to inspect this month before 30-day failure, and how many spares to budget for next year.",
      complication:
        "Backblaze's standard five-counter binary rule raises about 290,000 unranked alerts at 0.83% precision, while textbook Weibull wear-out curves over-predict fleet failures and suffer numerical collapses on several drive models.",
      coreQuestion:
        "Can empirical tail rarity rank 0.18% base-rate failures under a fixed shift budget with zero failure labels, and why does a constant hazard rate beat age-based wear-out curves?",
      scaleOrScope: "10 quarters · 25M to 32M rows per quarter · 23 held-out models",
      constraints: [
        "Only 0.18% of monthly checkpoints fail within 30 days (about 3,400 failures across 23 held-out models), so binary rules flood maintenance queues.",
        "Use zero failure labels at detector fit time and zero per-model hyperparameters, scoring the held-out year once.",
        "Stream about 12 GB of unpacked CSVs per quarter inside a 16 GB local RAM ceiling while accounting for late entry and retirements past age 6.",
      ],
    },
    tradeoffs: {
      eyebrow: "Detector & Hazard Tradeoffs",
      assertionTitle:
        "Per-model 5-counter ECOD beat counter sums and 7-counter sets, while Constant AFR beat Weibull",
      options: [
        {
          name: "Backblaze Binary Rule / Counter Sum",
          status: "baseline",
          mechanism:
            "Flag any drive with SMART 5, 187, 188, 197, or 198 above zero, or rank by summing raw counter values.",
          upside:
            "Runs as a single SQL query with zero fitting state and reaches 71.2% recall if a team inspects all 290,000 flagged checkpoints.",
          costOrRisk:
            "Unranked binary alerts overload shifts, and summing raw counts lets noisy attributes swamp rarer fatal tails (8.5% at Top 0.1%, 32.8% at Top 1%).",
        },
        {
          name: "ECOD 7 Counters (+ SMART 199 & 12)",
          status: "rejected",
          mechanism:
            "Add CRC bus errors (SMART 199) and power cycles (SMART 12) to per-model ECOD tail scoring.",
          upside:
            "Tests whether bus noise and power-cycle spikes provide earlier failure warning.",
          costOrRisk:
            "Hurt every H1 2025 validation metric (41.2% down to 38.7% at Top 1%, 0.101 down to 0.097 mAP), so I rejected it before touching the held-out test year.",
        },
        {
          name: "Weibull & Age-Band Hazards",
          status: "rejected",
          mechanism:
            "Fit parametric Weibull (default and median-init) or empirical-Bayes 1-year age bands under late entry.",
          upside:
            "Matches the textbook reliability curve for mechanical wear-out over drive age.",
          costOrRisk:
            "Lost decisively on validation deviance (257 Weibull and 281 age bands vs 140 AFR), hit four shape-0 collapses, and over-predicted held-out failures (5,248 vs 4,599).",
        },
        {
          name: "Per-Model ECOD (5 Counters) + Constant AFR",
          status: "chosen",
          mechanism:
            "Unsupervised per-model empirical tail ranking on log(1 + count) for triage, paired with constant per-model annualized failure rate for spares.",
          upside:
            "Clears non-overlapping 95% Wilson intervals at every budget (14.0% at Top 0.1%, 40.3% at Top 1%, 0.089 vs 0.064 mAP) and cuts held-out hazard deviance (896 vs 948).",
          costOrRisk:
            "Every model gaining more than +5 pp is a Seagate 10 to 16 TB drive, while Toshiba, HGST, and WDC sit near parity and two older 8 TB Seagate models trail counter sum.",
        },
      ],
      verdict:
        "Ranking per-model tail rarity catches 1.65x more failures at tight budgets without failure labels, and respecting proactive fleet retirements avoids Weibull wear-out over-prediction.",
    },
    architecture: {
      eyebrow: "Streaming Telemetry Pipeline",
      assertionTitle:
        "DuckDB streaming and firmware wrap repair clean the telemetry before any survival or anomaly model runs",
      layout: "pipeline",
      layers: [
        {
          id: "ingest",
          stage: "Layer 01",
          title: "DuckDB Streaming Ingest",
          metric: "25M-32M rows/qtr",
          ioBoundary: "quarterly CSV zips -> typed Parquet + SHA-256",
          constraint:
            "Uses union_by_name, TRY_CAST projection onto 16 SMART and 7 identity columns, and atomic .parquet.partial writes inside 16 GB RAM.",
          sourceHint: "src/ingest.py",
          sourceUrl:
            "https://github.com/kevinrutledge/drive-fleet-reliability/blob/main/src/ingest.py",
        },
        {
          id: "hygiene",
          stage: "Layer 02",
          title: "SMART 9 Unwrap & Late Entry",
          metric: "4,442 → 117 dropped",
          ioBoundary: "daily SMART rows -> unwrapped drive lifetimes",
          constraint:
            "Unwraps Seagate SMART 9 drops past 10,000 hours via DuckDB window sums, excludes SSDs (below 90% SMART 5/197), and tracks exact entry and exit ages.",
          sourceHint: "src/lifetimes.py",
          sourceUrl:
            "https://github.com/kevinrutledge/drive-fleet-reliability/blob/main/src/lifetimes.py",
        },
        {
          id: "hazard",
          stage: "Layer 03",
          title: "Late-Entry Survival Audit",
          metric: "896 vs 948 deviance",
          ioBoundary: "unwrapped lifetimes -> Poisson deviance & CIs",
          constraint:
            "Evaluates Constant AFR against Weibull and age bands under left truncation and links AFR's win to 95.1% healthy retirements by age 9.",
          sourceHint: "src/hazard.py",
          sourceUrl:
            "https://github.com/kevinrutledge/drive-fleet-reliability/blob/main/src/hazard.py",
        },
        {
          id: "ecod",
          stage: "Layer 04",
          title: "Per-Model ECOD Ranker",
          metric: "40.3% vs 32.8% (Top 1%)",
          ioBoundary: "5 SMART counters -> per-model tail scores",
          constraint:
            "Fits parameter-free PyOD ECOD on log(1 + count) per model with zero failure labels and scores held-out budgets once with 95% Wilson intervals.",
          sourceHint: "src/detect.py",
          sourceUrl:
            "https://github.com/kevinrutledge/drive-fleet-reliability/blob/main/src/detect.py",
        },
      ],
    },
    evidence: {
      eyebrow: "Held-Out Fleet Telemetry (Q3 2025 - Q2 2026)",
      assertionTitle:
        "ECOD beats counter sum at every shift budget while retirements past age 6 explain why Constant AFR beat Weibull",
      figureGuide:
        "Switch monthly review budgets (0.1%, 0.5%, 1.0%) to inspect Wilson confidence intervals, then check the 23-model parity cluster (where Seagate 10 to 16 TB models pull above the diagonal) and the retirement wave past age 6.",
      cards: [
        {
          label: "Tightest Budget (Top 0.1%)",
          value: "14.0% recall",
          baseline: "vs 8.5% counter sum (1.65x)",
          meaning:
            "Non-overlapping 95% Wilson intervals ([12.9%, 15.3%] vs [7.6%, 9.5%]) inspecting about 3,500 checkpoints.",
        },
        {
          label: "Top 1.0% Budget & mAP",
          value: "40.3% / 0.089",
          baseline: "vs 32.8% / 0.064 counter sum",
          meaning:
            "All 7 models gaining more than +5 pp are Seagate 10-16 TB drives, while Toshiba, HGST, and WDC sit near parity.",
        },
        {
          label: "Healthy Retirement Wave",
          value: "95.1% at age 9",
          baseline: "up from 0.6% under age 5",
          meaning:
            "Proactive fleet retirement climbs sharply past age 6 and removes most drives before wear-out accelerates.",
        },
        {
          label: "Fleet Hazard Forecast",
          value: "896 deviance",
          baseline: "vs 948 Weibull (4,599 vs 5,248)",
          meaning:
            "Constant AFR matched 4,599 observed failures across 24 models while Weibull over-predicted by 649.",
        },
      ],
    },
    failureAudit: {
      eyebrow: "Telemetry Bugs & Metric Traps",
      assertionTitle:
        "Firmware counter wraps hid about 4,300 drives and a circular metric tied ECOD with a binary rule at 76.5%",
      deltaBadge: "4,442 → 117 drives dropped",
      stepLabels: ["Looked Clean", "What Broke", "Shipped Fix"],
      whatLookedGreen:
        "Early validation showed 76.5% recall parity with Backblaze's binary rule, while monotonic power on hour checks dropped falling SMART 9 rows as corrupt data.",
      whatTheAuditCaught:
        "Evaluating ECOD at the binary rule's own flag count was circular because all-zero drives share ECOD's lowest score. When I inspected the dropped drives, I also found older Seagate firmware wrapping SMART 9 back to zero near 78,000 hours, discarding 4,442 drives from lifetime modeling.",
      howItWasFixed:
        "I replaced flag-count parity with fixed 0.1%, 0.5%, and 1.0% monthly shift budgets plus mAP, and added a DuckDB cumulative wrap-detection pass that cut discarded drives from 4,442 down to 117 before scoring the held-out year once.",
      honestLimit:
        "ECOD's large recall lift (+5 pp or more) comes entirely from Seagate 10 to 16 TB drives whose SMART counters carry distinct tail shapes. Toshiba, HGST, and WDC models sit close to counter sum parity, and two older 8 TB Seagate models trail counter sum.",
    },
    takeHome: {
      assertionTitle:
        "Fixing hardware counter wraps and scoring fixed shift budgets beat adding model parameters",
      points: [
        "Per-model ECOD turns about 290,000 unranked alerts into fixed-budget shift lists catching 1.65x more 30-day failures at Top 0.1% with zero failure labels.",
        "Tracing proactive healthy retirements (95.1% by age 9) explained why one-parameter Constant AFR beat Weibull on held-out deviance (896 vs 948).",
        "DuckDB streaming processed about 12 GB per quarter inside 16 GB RAM and rejected two noisy SMART counters on validation before touching the held-out year.",
      ],
      repoAccess: "public",
    },
    deckVisuals: {
      beforeAfter: {
        beforeLabel: "Backblaze Binary Rule",
        beforeValue: "About 290k flags",
        beforeNote: "0.8% precision with zero ranking order for maintenance shifts",
        afterLabel: "Per-Model ECOD",
        afterValue: "1.65x failures caught",
        afterNote: "Same Top 0.1% shift budget with zero failure labels at fit time",
      },
      whiteboardNodes: [
        { step: "01", title: "Stream 10 Quarters", anchor: "DuckDB <16 GB" },
        { step: "02", title: "Unwrap SMART 9", anchor: "+4.3k drives saved" },
        { step: "03", title: "Fix Budget Metrics", anchor: "0.1 / 0.5 / 1%" },
        { step: "04", title: "Split Triage vs Hazard", anchor: "ECOD + AFR" },
      ],
      matrixColumns: ["Tight-Budget Recall", "Label / Tune Cost", "Key Limit"],
      matrixRows: [
        {
          option: "SMART Counter Sum",
          status: "baseline",
          cells: [
            { verdict: "fail", label: "8.5% @ Top 0.1%" },
            { verdict: "pass", label: "Zero training" },
            { verdict: "fail", label: "Noisy counts dominate" },
          ],
        },
        {
          option: "ECOD 7 Counters (+199/12)",
          status: "rejected",
          cells: [
            { verdict: "fail", label: "Dropped every val cut" },
            { verdict: "pass", label: "Unsupervised" },
            { verdict: "fail", label: "Bus noise adds false hits" },
          ],
        },
        {
          option: "Weibull & Age Bands",
          status: "rejected",
          cells: [
            { verdict: "fail", label: "948 test deviance" },
            { verdict: "warn", label: "4 shape collapses" },
            { verdict: "fail", label: "Ignores retirements past age 6" },
          ],
        },
        {
          option: "ECOD 5 Counters + AFR",
          status: "chosen",
          cells: [
            { verdict: "pass", label: "14% / 32% / 40%" },
            { verdict: "pass", label: "Zero failure labels" },
            { verdict: "warn", label: "Biggest lift on Seagate 10-16TB" },
          ],
        },
      ],
      auditSteps: [
        {
          label: "Looked Clean",
          stat: "76.5% parity",
          summary: "Flag-count parity tied ECOD with Backblaze's rule while bad ages were dropped.",
        },
        {
          label: "What Broke",
          stat: "4,442 dropped",
          summary: "Circular metric hid zero-row ties while Seagate SMART 9 wraps discarded 4.3k drives.",
        },
        {
          label: "Shipped Fix",
          stat: "→ 117 dropped",
          summary: "Unwrapped SMART 9 in DuckDB and scored fixed operational shift budgets once.",
        },
      ],
      takeawayTiles: [
        { stat: "1.65x", label: "Tight-Budget Lift", caption: "Catches 14% vs 8.5% at Top 0.1% with zero failure labels" },
        { stat: "95%", label: "Retired by Age 9", caption: "Explains why one-parameter Constant AFR beat Weibull" },
        { stat: "About 4.3k", label: "Drives Recovered", caption: "SMART 9 unwrapping and DuckDB streaming inside 16 GB RAM" },
      ],
    },
  },
  {
    slug: "tagmeme",
    title: "Tagmeme Stylometry & MCP Server",
    pillar: "AI & MCP",
    oneLineSummary:
      "Scores prose drift in 4.1 ms over 14 spaCy features and exposes a read-only MCP server that catches cosmetic punctuation edits.",
    headlineMetric: "4.1 ms/draft · zero LLM calls",
    metricMeaning:
      "Scores 9 structural and 5 surface features locally with zero API cost, so a surface-only punctuation strip stalls at +0.14 vs +0.82 target and fires the referee.",
    stack: ["Python", "spaCy", "NumPy", "SciPy", "MCP", "CLI"],
    githubUrl: "https://github.com/kevinrutledge/tagmeme",
    keySourcePath: "src/tagmeme/scoring.py",
    liveAppPath: "/apps/tagmeme/",
    cliCommand:
      "git clone https://github.com/kevinrutledge/tagmeme && pytest -W error",
    featured: true,
    interactiveWidget: "tagmeme",
    takeaway:
      "Deleting em dashes fools a regex style linter even when the sentences stay stiff and abstract. I split 14 deterministic spaCy features into structural and punctuation banks so a read-only MCP server catches cosmetic edits in 4.1 ms with zero LLM calls.",
    walkthrough: {
      label: "One Stiff Sentence Edited Two Ways",
      sample:
        "Original: 'The optimization of throughput — furthermore, the facilitation of caching — remains critical.'",
      steps: [
        "Cosmetic edit deletes the dashes but keeps abstract nouns → surface drift drops to 0 while structural drift stalls at +0.14 axis.",
        "The five-rule referee compares both blocks separately and triggers surface_only immediately.",
        "Structural rewrite ('We added a bounded LRU cache because repeated lookups stalled workers.') moves cleanly to +0.82 axis.",
      ],
      result:
        "Cosmetic punctuation cleanup cannot fake structural alignment, and every flagged deviation points to exact 1-based sentences.",
    },
    keyFormula: {
      label: "Directional Contrast Axis & Burrows's Delta",
      latex:
        "\\begin{aligned} \\text{axis}(x) &= \\frac{(z(x) - z(\\mu_c)) \\cdot (z(\\mu_t) - z(\\mu_c))}{\\|z(\\mu_t) - z(\\mu_c)\\|_2^2} \\\\[8pt] D_B(x) &= \\frac{1}{n}\\sum_{i=1}^{n}\\left|z_i(x) - z_i(\\mu_t)\\right| \\end{aligned}",
      attribution:
        "Maps drafts onto a single scale from 0.0 (contrast) to 1.0 (target) so cosmetic dash deletion stalls at +0.14 while structural revisions reach +0.82.",
      symbols: [
        "$z(x)$ — 14-feature vector standardized by pooled standard deviation across target and contrast corpora",
        "$\\mu_t, \\mu_c$ — feature centroids for the target voice and contrast (machine-style) voice",
        "$D_B(x)$ — Burrows's Delta (mean absolute $z$-score distance from the target centroid)",
        "$n = 14$ — 9 structural syntax features plus 5 surface punctuation features",
      ],
      derivation: {
        summary: "Show directional projection & referee derivation",
        steps: [
          "Standardize each feature $f_i$ by pooled SD $\\sigma_i$ (with a $10^{-9}$ variance floor) so sentence length and punctuation rates share one scale in $z(x)$.",
          "Project $z(x) - z(\\mu_c)$ onto $v = z(\\mu_t) - z(\\mu_c)$ and divide by $\\|v\\|_2^2$, calibrating the contrast centroid to 0.0 and the target centroid to 1.0.",
          "Compute separate $L_1$ distances for the 9 structural features and 5 surface markers so the referee fires surface_only whenever surface drift drops by at least 0.25 while structural drift moves less than 0.10.",
        ],
      },
    },
    technicalDetails: {
      summary: "Feature Partition, Delta Formulas & MCP Security",
      items: [
        "14 closed-form Python/spaCy features: 9 structural (sentence-length mean and SD, paragraph length, clause density, dependency depth, subject-opening ratio, logical connectives, nominalizations, concrete referents) and 5 surface (em dashes, semicolons, mid-sentence colons, expletive openers, trailing relative clauses).",
        "Standardizes features by pooled SD, projects onto the unit axis from contrast to target (0.0 contrast to 1.0 target), and computes Burrows's Delta, Cosine Delta, and k-NN rarity.",
        "Stdio MCP server sets read_only_hint=True and open_world_hint=False, rejects ../ profile traversal, and serializes numeric-only VoiceProfile JSON with zero raw private text.",
      ],
    },
    whiteboard: {
      eyebrow: "Stylometry Problem & Anti-Gaming Design",
      impactHeadline:
        "Catch cosmetic punctuation edits in 4.1 ms locally, with zero LLM calls",
      scopeSummary:
        "14 spaCy features (9 structural + 5 surface) · 1.00 demo AUROC · 5-rule referee · read-only MCP",
      situation:
        "When I revise technical drafts or check agent-edited prose, I want fast, reproducible feedback pointing straight at sentences that drifted into flat, abstract phrasing.",
      complication:
        "LLM prose critics drift across runs and add API latency, while regex punctuation ban-lists get gamed immediately because deleting em dashes turns a linter green even when nominalizations (38.5 vs 1.4 per 100 words) and uniform cadence stay untouched.",
      coreQuestion:
        "Can closed-form stylometry score drafts deterministically in milliseconds, point to exact sentences, and tell structural rewrites apart from surface punctuation cleanup?",
      scaleOrScope: "4.1 ms warm latency · 14 features · 5 referee checks · 3 MCP tools",
      constraints: [
        "Run with zero LLM calls and zero network hops so scoring fits into every save or agent revision loop.",
        "Store numeric summary statistics only in VoiceProfile JSON (never raw private prose) and guard MCP tools with read-only hints and path-traversal checks.",
        "Stay warning-free under pytest -W error and mypy --strict even when target prose has zero variance on punctuation columns.",
      ],
    },
    tradeoffs: {
      eyebrow: "Scoring & Metric Tradeoffs",
      assertionTitle:
        "Pooled z-score stylometry on a directional axis beat LLM critics, regex linters, and unweighted Euclidean distance",
      options: [
        {
          name: "LLM Prose Critic",
          status: "baseline",
          mechanism:
            "Prompt a language model to critique tone and suggest edits on every draft.",
          upside:
            "Covers broad semantics without fitting a small contrastive profile upfront.",
          costOrRisk:
            "Varies across runs, adds network latency and API cost, and cannot deterministically prove whether structural syntax moved.",
        },
        {
          name: "Regex Punctuation Ban-List",
          status: "rejected",
          mechanism:
            "Flag em dashes, semicolons, colons, expletive openers, and trailing ', which' clauses with regular expressions.",
          upside:
            "Sub-millisecond runtime with zero NLP dependencies.",
          costOrRisk:
            "Misses clause density, dependency depth, and subject openings completely, so deleting dashes turns it green while stiff nouns remain.",
        },
        {
          name: "Raw Unweighted Euclidean Distance",
          status: "rejected",
          mechanism:
            "Compute L₂ distance directly over raw feature values (words per sentence, rates per 100 words, and ratios).",
          upside:
            "One-line formula with no standardization step.",
          costOrRisk:
            "High-variance word counts swamp smaller ratios, and undirected distance penalizes drafts that move even closer to the target voice.",
        },
        {
          name: "14-Feature spaCy Axis + 5-Rule Referee",
          status: "chosen",
          mechanism:
            "Pooled z-scores, Burrows's and Cosine Delta, unit axis from contrast to target, away-only foregrounding, and separate structural vs surface revision auditing.",
          upside:
            "Scores drafts in 4.1 ms warm, reaches 1.00 held-out AUROC on the 10-doc demo benchmark, and catches surface-only edits stalling at +0.14 vs +0.82 target.",
          costOrRisk:
            "Needs at least three target and three contrast docs to fit a profile, and the browser app uses an 11-feature port without spaCy's three dependency features.",
        },
      ],
      verdict:
        "Splitting structural syntax from surface punctuation replaces an easily gamed checklist with a deterministic referee.",
    },
    architecture: {
      eyebrow: "Deterministic Scoring & MCP Pipeline",
      assertionTitle:
        "Separating Markdown parsing, feature banks, referee checks, and stdio framing keeps scoring deterministic and safe",
      layout: "pipeline",
      layers: [
        {
          id: "ir",
          stage: "Layer 01",
          title: "Markdown Strip & spaCy IR",
          metric: "4.1 ms warm latency",
          ioBoundary: "Markdown text -> frozen DocumentIR",
          constraint:
            "Strips non-prose blocks while preserving inline code anchors and caches en_core_web_sm for sub-5 ms sentence and dependency parsing.",
          sourceHint: "src/tagmeme/ir.py",
          sourceUrl:
            "https://github.com/kevinrutledge/tagmeme/blob/main/src/tagmeme/ir.py",
        },
        {
          id: "features",
          stage: "Layer 02",
          title: "9 Structural + 5 Surface Bank",
          metric: "14 closed-form features",
          ioBoundary: "DocumentIR -> feature vector + sentence map",
          constraint:
            "Partitions dependency, cadence, and anchor features from punctuation markers and returns 1-based sentence indices for every flagged feature.",
          sourceHint: "src/tagmeme/features.py",
          sourceUrl:
            "https://github.com/kevinrutledge/tagmeme/blob/main/src/tagmeme/features.py",
        },
        {
          id: "scoring",
          stage: "Layer 03",
          title: "Directional Axis & 5-Rule Referee",
          metric: "surface-only stalls +0.14",
          ioBoundary: "feature vector + prior -> deltas + warnings",
          constraint:
            "Computes Burrows's and Cosine Delta, directional axis from contrast to target, k-NN rarity, and five checks (surface_only, variance_collapsed, flattened_to_mean, over_corrected, insufficient_change).",
          sourceHint: "src/tagmeme/scoring.py",
          sourceUrl:
            "https://github.com/kevinrutledge/tagmeme/blob/main/src/tagmeme/scoring.py",
        },
        {
          id: "mcp",
          stage: "Layer 04",
          title: "Read-Only Stdio MCP Server",
          metric: "3 tools · traversal-safe",
          ioBoundary: "JSON-RPC stdio -> profile / draft scores",
          constraint:
            "Declares read_only_hint=True and open_world_hint=False, blocks ../ profile traversal, keeps stdout clean for framing, and stores numeric-only profiles.",
          sourceHint: "src/tagmeme/mcp_server.py",
          sourceUrl:
            "https://github.com/kevinrutledge/tagmeme/blob/main/src/tagmeme/mcp_server.py",
        },
      ],
    },
    evidence: {
      eyebrow: "2D Stylometric Geometry & Live Anti-Gaming Referee",
      assertionTitle:
        "Target and contrast prose separate cleanly (Silhouette 0.851) while surface-only edits stall in the upper-left trap",
      figureGuide:
        "Select 'Surface-only edit' in the analyzer below to watch surface drift collapse while structural drift stays stuck inside the shaded upper-left warning trap.",
      cards: [
        {
          label: "Warm Scoring Latency",
          value: "4.1 ms/draft",
          baseline: "0 LLM calls · 0 network hops",
          meaning:
            "Runs locally on every save or editing step with identical output across runs.",
        },
        {
          label: "Surface-Only Edit Trap",
          value: "+0.14 axis",
          baseline: "vs -0.07 contrast / +0.82 target",
          meaning:
            "Deleting all punctuation moves a stiff draft barely past contrast and fires the surface_only warning.",
        },
        {
          label: "Cluster Separation",
          value: "0.851 / 0.857",
          baseline: "1.00 AUROC (10-doc demo)",
          meaning:
            "Silhouette score in 11-feature browser space (0.851) and 14-feature spaCy space (0.857).",
        },
        {
          label: "Referee Coverage",
          value: "5 deterministic checks",
          baseline: "pytest -W error clean",
          meaning:
            "Flags surface-only strips, cadence collapse, mean flattening, over-correction, and minimal edits.",
        },
      ],
    },
    failureAudit: {
      eyebrow: "Numerical Hygiene Under Strict Testing",
      assertionTitle:
        "Punctuation columns with zero variance triggered SciPy cancellation warnings under pytest -W error",
      deltaBadge: "0 warnings under pytest -W error",
      stepLabels: ["Looked Clean", "What Failed", "Shipped Fix"],
      whatLookedGreen:
        "Contrastive profile fitting separated target and contrast corpora cleanly because target prose contained zero em dashes, semicolons, expletive openers, and trailing ', which' clauses.",
      whatTheAuditCaught:
        "Running under pytest -W error surfaced SciPy ttest_ind catastrophic cancellation warnings on target columns with zero variance, and early stdio MCP tests hit intermittent EOF races across subprocess pipes.",
      howItWasFixed:
        "I implemented the Welch-Satterthwaite formula directly in profile.py with MIN_STD_FLOOR = 1e-9 clamping near-zero variance to 0.0, and rewrote the MCP test harness around sequential JSON-RPC request and response framing.",
      honestLimit:
        "Stylometry measures syntax and punctuation shape rather than factual accuracy, and the browser analyzer runs 11 of the 14 features because full spaCy dependency parsing lives in the Python CLI and MCP server.",
    },
    takeHome: {
      assertionTitle:
        "Splitting syntax from punctuation turned prose critique into a fast, testable MCP tool",
      points: [
        "Fourteen closed-form spaCy features score any Markdown draft in 4.1 ms locally with zero LLM calls or API cost.",
        "Tracking 9 structural features apart from 5 punctuation markers lets the five-rule referee catch cosmetic dash deletion and cadence collapse automatically.",
        "Read-only MCP tool hints, path-traversal guards, numeric-only profiles, and variance-floored Welch-Satterthwaite math keep the server safe and warning-free.",
      ],
      repoAccess: "public",
    },
    deckVisuals: {
      beforeAfter: {
        beforeLabel: "Punctuation Ban-Lists",
        beforeValue: "Easily gamed",
        beforeNote: "Deleting dashes turns linters green while stiff nouns remain",
        afterLabel: "Tagmeme 14-Feature Engine",
        afterValue: "4.1 ms · 0 LLM calls",
        afterNote: "Catches cosmetic edits stalling at +0.14 vs +0.82 target",
      },
      whiteboardNodes: [
        { step: "01", title: "Strip Markdown → IR", anchor: "4.1 ms spaCy" },
        { step: "02", title: "Split Structure vs Surface", anchor: "9 + 5 features" },
        { step: "03", title: "Directional Contrast Axis", anchor: "0.0 → 1.0" },
        { step: "04", title: "Anti-Gaming Referee", anchor: "5 checks · MCP" },
      ],
      matrixColumns: ["Reproducibility", "Gaming Resistance", "Latency & Cost"],
      matrixRows: [
        {
          option: "LLM Prose Critic",
          status: "baseline",
          cells: [
            { verdict: "fail", label: "Drifts across runs" },
            { verdict: "warn", label: "Vague advice" },
            { verdict: "fail", label: "Seconds + API cost" },
          ],
        },
        {
          option: "Regex Ban-List",
          status: "rejected",
          cells: [
            { verdict: "pass", label: "Deterministic" },
            { verdict: "fail", label: "Fooled by dash delete" },
            { verdict: "pass", label: "<1 ms local" },
          ],
        },
        {
          option: "Raw Euclidean Distance",
          status: "rejected",
          cells: [
            { verdict: "pass", label: "Deterministic" },
            { verdict: "fail", label: "Word count swamps ratios" },
            { verdict: "pass", label: "Fast local" },
          ],
        },
        {
          option: "14-Feature Axis + Referee",
          status: "chosen",
          cells: [
            { verdict: "pass", label: "100% deterministic" },
            { verdict: "pass", label: "5 anti-gaming rules" },
            { verdict: "pass", label: "4.1 ms · $0 local" },
          ],
        },
      ],
      auditSteps: [
        {
          label: "Looked Clean",
          stat: "0.0 target dashes",
          summary: "Target prose separated cleanly with zero surface punctuation markers.",
        },
        {
          label: "What Failed",
          stat: "SciPy warnings",
          summary: "Punctuation columns with zero variance triggered cancellation warnings under -W error.",
        },
        {
          label: "Shipped Fix",
          stat: "0 warnings",
          summary: "Implemented variance-floored Welch-Satterthwaite math and sequential MCP framing.",
        },
      ],
      takeawayTiles: [
        { stat: "4.1 ms", label: "No LLM Calls", caption: "Runs locally on every save with identical output" },
        { stat: "+0.14", label: "Cosmetic Edit Caught", caption: "Surface-only strips stall far short of +0.82 target prose" },
        { stat: "Read-Only", label: "Safe MCP Boundary", caption: "Traversal-guarded tools and numeric-only VoiceProfile JSON" },
      ],
    },
  },
  {
    slug: "agent-patch-features",
    title: "SWE-bench Agent Patch Evaluation",
    pillar: "ML Systems",
    oneLineSummary:
      "Evaluates SWE-bench agent patches against locked splits, shows simple churn already doubles chance accuracy, and prices a k3s spot labeling farm.",
    headlineMetric: "Stopped a 64-feature overfit & 2.5x cost trap",
    metricMeaning:
      "Patch churn alone hits 0.142 AP (2.0x chance), while 32 AST features hurt precision (-0.043, CI < 0) and per-repo timing cuts naive cluster estimates from about 33,000 to 13,300 hours.",
    stack: ["Python", "scikit-learn", "Parquet", "Tree-sitter/AST", "k3s", "Docker"],
    githubUrl: "https://github.com/kevinrutledge/agent-patch-features",
    keySourcePath: "docs/comparison.md",
    liveAppPath: "/apps/agent-patch-features/",
    cliCommand:
      "git clone https://github.com/kevinrutledge/agent-patch-features && pytest -q",
    featured: true,
    interactiveWidget: "patch-eval",
    takeaway:
      "Coding agents often write patches that pass a repository's tests while breaking behavior elsewhere. Before trusting a 64-feature ML detector, I locked the holdout splits in git and found that counting lines changed already doubles chance accuracy, while 32 AST features hurt precision on small data.",
    walkthrough: {
      label: "Positive Control sympy__sympy-24443",
      sample:
        "SymPy's test runner appended '[OK]' / '[FAIL]' onto the final status line, causing SWE-bench's parser to miss a failing test.",
      steps: [
        "Cross-checked every stored PatchDiff patch against its raw S3 graded test log before feature extraction.",
        "Quarantined 6 stale CodeStory positives that failed their own FAIL_TO_PASS tests and fixed the SymPy banner parser to hit 50/50 pilot agreement.",
        "Ran 2,000 paired issue-grouped bootstraps against simple patch churn before spinning up any cloud labeling pods.",
      ],
      result:
        "No engineered feature table beat churn with 95% confidence at n = 62 wrong patches, so I stopped modeling and priced out a larger label farm.",
    },
    keyFormula: {
      label: "Pre-Registered Paired Bootstrap Decision Rule",
      latex:
        "\\begin{aligned} \\Delta\\mathrm{AP} &= \\mathrm{AP}_{\\text{model}} - \\mathrm{AP}_{\\text{churn}} \\\\[6pt] \\mathrm{CI}_{95\\%}^{\\text{low}}(\\Delta\\mathrm{AP}) &> 0 \\end{aligned}",
      attribution:
        "Requires every candidate feature table to beat single-feature patch churn across 2,000 issue-grouped resamples before shipping, stopping a 32-feature AST overfit (−0.043 AP, 95% CI [−0.106, −0.003]).",
      symbols: [
        "$\\mathrm{AP}$ — pooled out of fold Average Precision across locked splits (0.071 base rate)",
        "$\\text{churn}$ — single-feature $L_2$ logistic baseline on $\\log(1 + \\ell_a + \\ell_d)$ lines changed",
        "$\\mathrm{CI}_{95\\%}^{\\text{low}}$ — 2.5th percentile across $B = 2{,}000$ paired issue-grouped bootstrap draws",
      ],
      derivation: {
        summary: "Show paired bootstrap & cluster cost derivation",
        steps: [
          "Pool out of fold probabilities across locked issue-grouped folds rather than averaging per-repo AP, because 4 of 12 repositories contain zero wrong patches.",
          "Resample entire GitHub issues with replacement ($B = 2{,}000$) so sibling agent patches on the same issue stay correlated inside every bootstrap draw, and compute $\\Delta\\mathrm{AP}_b = \\mathrm{AP}_{\\text{model}}^{(b)} - \\mathrm{AP}_{\\text{churn}}^{(b)}$.",
          "Separate gold test runs executed once per issue from candidate patch runs and skip 58 files where the gold test timed out to cut projected spot compute from about 32,700 naive hours to 13,330 container-hours.",
        ],
      },
    },
    technicalDetails: {
      summary: "Splits, Feature Tables & Spot Cluster Cost Model",
      items: [
        "871 clean resolved patches (62 wrong, 0.071 chance rate) evaluated across committed StratifiedGroupKFold (5×5), leave one repo out (12 repos, 4 with 0 wrong patches), and leave one agent out (3 agents) splits.",
        "Applied log1p transforms (cutting skewed diff columns from 14/16 to 8/16), fold-local z-scaling, nested issue-grouped CV for L₂ C on log loss, and pooled out of fold AP.",
        "Expanded corpus contract checked 18,603 of 19,603 rows (1,000 quarantined). Skipping 58 files where the gold test timed out saved about 58 hours (208,800 seconds) of wasted gold runtime and brought cluster projection from about 32,700 naive hours down to 13,330 container-hours (4.3 days at 128 spot pods), gated by a $1.40 smoke test with automatic shutdown.",
      ],
    },
    whiteboard: {
      eyebrow: "Evaluation & Scaling Problem",
      impactHeadline:
        "Stop a 64-feature overfit and a 4.5-month compute mistake before launching a cloud cluster",
      scopeSummary:
        "871 clean patches (62 wrong) · 3 locked holdout splits · about 13,300 container-hour spot plan",
      situation:
        "When reviewing coding-agent pull requests, you want a fast risk ranker that flags hidden regressions among patches that already passed their benchmark tests (68 of 877 in PatchDiff / SWE-bench Verified).",
      complication:
        "With only 62 clean wrong patches across 371 issues and up to three sibling patches per issue, random splits and 60-feature models turn noise into fake wins, while naive full-suite relabeling wastes months of compute on timed-out SymPy files.",
      coreQuestion:
        "Do engineered diff, AST-shape, and trajectory tables beat simply counting lines changed once leakage is sealed, and how much spot compute does scaling labels actually take?",
      scaleOrScope: "871 clean patches · 62 wrong · about 18,600 expanded rows ready",
      constraints: [
        "Commit every fold and decision rule to git before scoring and pool out of fold AP because 4 of 12 repos have zero wrong patches.",
        "Use non-negative log1p transforms and drop class weights so probability calibration stays intact across rare positives.",
        "Handle spot evictions via Kubernetes Indexed Jobs (DisruptionTarget podFailurePolicy) capped by a hard shutdown -h +180 spend limit.",
      ],
    },
    tradeoffs: {
      eyebrow: "Pre-Registered Ablation Results",
      assertionTitle:
        "Simple patch churn beat 32 AST features and stayed statistically tied with 64 combined columns",
      options: [
        {
          name: "Patch Churn Baseline (la + ld)",
          status: "chosen",
          mechanism:
            "Single-feature L₂ logistic regression on log1p total lines added and deleted.",
          upside:
            "Doubles the 0.071 chance rate across every split (0.142 grouped, 0.134 repo, 0.139 agent, about 25% top-10% recall) with zero overfitting.",
          costOrRisk:
            "Ignores created helper files and code structure until a larger labeled set can separate signal from small-sample noise.",
        },
        {
          name: "AST Code Shape (32 Features)",
          status: "rejected",
          mechanism:
            "32 non-negative Python AST repair-pattern counts (added or removed guards, branches, depths, and exceptions).",
          upside:
            "Captures structural repair idioms adapted from Overfitting Detection Systems (ODS).",
          costOrRisk:
            "Strictly worse than churn on grouped splits (-0.043 AP, 95% CI [-0.106, -0.003]) at n = 62 positives.",
        },
        {
          name: "Diff (17) & Process (14) Tables",
          status: "rejected",
          mechanism:
            "Kamei diff and created-file metrics (714 of 877 agent patches create files vs 0 gold) plus agent action-stream features.",
          upside:
            "Diff features lead point-wise across all three splits (+0.034 grouped), hinting where signal may appear once labels scale.",
          costOrRisk:
            "Every 95% paired bootstrap interval crosses zero, and trajectory process features sit in negative noise (-0.018 to -0.027).",
        },
        {
          name: "Churn + All Tables (64 Features)",
          status: "baseline",
          mechanism:
            "Join churn with all 63 engineered diff, AST shape, and trajectory features.",
          upside:
            "Reaches 0.200 AP on leave-agent-out (+0.061, CI [+0.001, +0.130], 35.5% top-10% recall).",
          costOrRisk:
            "Adds +0.005 on grouped and 0.000 on leave-repo-out, so one pass in 12 combined checks just matches the 95% false-positive rate.",
        },
      ],
      verdict:
        "Keeping one-feature churn as the fixed baseline while scaling labels on a spot cluster backed by per-repo timing avoids shipping a 64-feature model that overfits 62 positives.",
    },
    architecture: {
      eyebrow: "Audit, Fold & Spot-Cluster Pipeline",
      assertionTitle:
        "Isolating raw log audits, locked splits, paired bootstraps, and spot cost modeling keeps small-sample noise from reaching production",
      layout: "pipeline",
      layers: [
        {
          id: "quarantine",
          stage: "Layer 01",
          title: "Graded-Log Audit & Contract",
          metric: "6 stale positives caught",
          ioBoundary: "raw S3 patches + logs -> 871 clean / 18.6k expanded",
          constraint:
            "Audits every patch against its graded test log and strips environment pins so broken stored diffs never enter training or testing.",
          sourceHint: "src/graded.py",
          sourceUrl:
            "https://github.com/kevinrutledge/agent-patch-features/blob/main/src/graded.py",
        },
        {
          id: "folds",
          stage: "Layer 02",
          title: "Locked Holdout Folds",
          metric: "3 leakage-proof splits",
          ioBoundary: "clean manifest -> committed issue/repo/agent folds",
          constraint:
            "Commits StratifiedGroupKFold (5×5), leave one repo out (12), and leave one agent out (3) splits to git before running any feature table.",
          sourceHint: "src/folds.py",
          sourceUrl:
            "https://github.com/kevinrutledge/agent-patch-features/blob/main/src/folds.py",
        },
        {
          id: "compare",
          stage: "Layer 03",
          title: "Paired Bootstrap Ablations",
          metric: "2,000 issue resamples",
          ioBoundary: "Parquet feature tables -> paired AP CIs vs churn",
          constraint:
            "Applies log1p with fold-local z-scaling, nested issue-grouped CV for L₂ C on log loss, pooled OOF AP, and paired bootstrap intervals.",
          sourceHint: "src/compare.py",
          sourceUrl:
            "https://github.com/kevinrutledge/agent-patch-features/blob/main/src/compare.py",
        },
        {
          id: "k3s",
          stage: "Layer 04",
          title: "Per-Repo Cost & k3s Spot Farm",
          metric: "About 13.3k hrs · $1.40 cap",
          ioBoundary: "repo timings -> Indexed Jobs + smoke cap",
          constraint:
            "Skips 58 files where the gold test timed out on candidates, ignores spot DisruptionTarget evictions via podFailurePolicy, and enforces shutdown -h +180.",
          sourceHint: "src/fullsuite_k8s.py",
          sourceUrl:
            "https://github.com/kevinrutledge/agent-patch-features/blob/main/src/fullsuite_k8s.py",
        },
      ],
    },
    evidence: {
      eyebrow: "Pre-Committed Paired Bootstrap Audit (871 Clean Patches)",
      assertionTitle:
        "Churn ranks wrong patches at 2.0x chance while 32 AST shape features strictly hurt precision",
      figureGuide:
        "Toggle across issue-grouped, leave one repo out, leave one agent out, and the 68-positive sensitivity check below to see how every engineered feature table crosses zero or drops strictly below churn.",
      cards: [
        {
          label: "Churn Baseline AP",
          value: "0.142 grouped",
          baseline: "2.00x over 0.071 chance",
          meaning:
            "Stays steady across leave-repo-out (0.134) and leave-agent-out (0.139) with about 25% top-10% recall.",
        },
        {
          label: "AST Shape Penalty",
          value: "-0.043 AP",
          baseline: "95% CI [-0.106, -0.003]",
          meaning:
            "Entire paired bootstrap interval sits below zero, showing 32 structural columns overfit at n = 62 wrong patches.",
        },
        {
          label: "Per-Repo Cost Model",
          value: "13,330 hrs",
          baseline: "vs 32,700 naive (2.5x less)",
          meaning:
            "Separating gold runs executed once per issue from candidates cuts wall time from 139 days (4 pods) to 4.3 days (128 pods).",
        },
        {
          label: "Expanded Corpus Contract",
          value: "18,603 / 19,603",
          baseline: "1,000 rows quarantined",
          meaning:
            "Automated contract checks already audited multi-family agent trajectories ready for scaled labeling.",
        },
      ],
    },
    failureAudit: {
      eyebrow: "Benchmark Log & Parser Audit",
      assertionTitle:
        "Checking raw S3 logs and test parsers caught 6 stale positives and an unparsed SymPy test failure",
      deltaBadge: "6 stale positives + SymPy parser fix",
      stepLabels: ["Published Labels", "Audit Caught", "Shipped Fix"],
      whatLookedGreen:
        "PatchDiff published 68 positive regression labels across 877 resolved patches, and the first container runner looked green on positive controls.",
      whatTheAuditCaught:
        "Checking every stored patch against its S3 graded log caught 6 CodeStory positives that failed their own FAIL_TO_PASS tests (including an empty diff and a broken signing rewrite). At the same time, SymPy appended [OK]/[FAIL] onto the final test line, so SWE-bench's parser dropped a failing test on sympy__sympy-24443.",
      howItWasFixed:
        "I quarantined the 6 mismatches (keeping a 68-patch sensitivity split), stripped SymPy's trailing status banner to reach 5/5 positive controls and 50/50 pilot agreement, and skipped 58 files where the gold test timed out to save about 58 hours of wasted runtime.",
      honestLimit:
        "At n = 62 wrong patches, this study can reject overfitting AST tables with confidence, but it cannot rule out modest lift from diff features until the expanded 18,600-row corpus is labeled.",
    },
    takeHome: {
      assertionTitle:
        "A one-feature churn baseline beat 32 AST columns, so I stopped modeling and priced out a larger label set",
      points: [
        "Locking issue, repo, and agent folds in git before scoring kept 64 features from claiming a false win over 62 wrong patches.",
        "Checking stored patches against raw S3 logs caught 6 stale positives and a SymPy status-banner bug that hid a failing control.",
        "Per-repo container-hour timing cut the naive 32,700-hour scaling estimate to about 13,300 hours, verified with a $1.40 spot smoke test with automatic shutdown.",
      ],
      repoAccess: "public",
    },
    deckVisuals: {
      beforeAfter: {
        beforeLabel: "Unguarded 64-Feature ML",
        beforeValue: "Overfits 62 positives",
        beforeNote: "Naive full-suite scaling also overestimates compute by 2.5x",
        afterLabel: "Pre-Registered Audit",
        afterValue: "2.0x churn · $1.40 cap",
        afterNote: "Stopped noisy AST features and modeled a 4-day k3s spot plan",
      },
      whiteboardNodes: [
        { step: "01", title: "Audit Graded Logs", anchor: "6 stale caught" },
        { step: "02", title: "Lock Holdout Splits", anchor: "Issue / Repo / Agent" },
        { step: "03", title: "Ablate Against Churn", anchor: "2,000 bootstraps" },
        { step: "04", title: "Model Spot Compute", anchor: "About 13k hrs · $1.40" },
      ],
      matrixColumns: ["Grouped AP vs Churn", "95% Bootstrap CI", "Decision"],
      matrixRows: [
        {
          option: "AST Code Shape (32)",
          status: "rejected",
          cells: [
            { verdict: "fail", label: "-0.043 worse" },
            { verdict: "fail", label: "Entire CI < 0" },
            { verdict: "fail", label: "Overfits n = 62" },
          ],
        },
        {
          option: "Diff (17) / Process (14)",
          status: "rejected",
          cells: [
            { verdict: "warn", label: "+0.034 / -0.018" },
            { verdict: "warn", label: "Crosses zero" },
            { verdict: "warn", label: "Wait for more labels" },
          ],
        },
        {
          option: "Churn + All (64)",
          status: "baseline",
          cells: [
            { verdict: "warn", label: "+0.005 grouped" },
            { verdict: "fail", label: "1 of 12 splits (chance)" },
            { verdict: "fail", label: "Do not ship noise" },
          ],
        },
        {
          option: "Patch Churn Baseline (1)",
          status: "chosen",
          cells: [
            { verdict: "pass", label: "0.142 (2.0x chance)" },
            { verdict: "pass", label: "Steady on all 3 splits" },
            { verdict: "pass", label: "Keep until labels scale" },
          ],
        },
      ],
      auditSteps: [
        {
          label: "Published Labels",
          stat: "68 positives",
          summary: "Published SWE-bench labels and container runner looked ready for modeling.",
        },
        {
          label: "Audit Caught",
          stat: "6 stale + SymPy bug",
          summary: "Six stored patches failed their own tests and SymPy's banner hid a failing control.",
        },
        {
          label: "Shipped Fix",
          stat: "50/50 agreement",
          summary: "Quarantined mismatches, fixed parser, and skipped 58 timed-out gold files.",
        },
      ],
      takeawayTiles: [
        { stat: "2.0x", label: "Simple Churn Bar", caption: "Stopped 32 AST features that hurt precision" },
        { stat: "6 Stale", label: "Labels Quarantined", caption: "Audited raw S3 logs and SymPy parsing before training" },
        { stat: "2.5x Less", label: "Accurate Cost Model", caption: "About 13k vs 33k hrs with a $1.40 spot smoke cap" },
      ],
    },
  },
  {
    slug: "rey-and-finn-apothecary",
    title: "Rey & Finn Apothecary",
    pillar: "ML Systems",
    oneLineSummary:
      "Benchmarks online bandits and continual neural nets across shifting seasons behind an integer copper GAAP SQLite WAL ledger and guarded MCP server.",
    headlineMetric: "220,843g online profit · 0 WAL oversells",
    metricMeaning:
      "Laplace GLM-TS over 15 simplex radial basis anchors earns 220,843g (89.63x gross margin return on inventory) across four shifting seasons, while plasticity controls recover +27,026g for online neural nets at 100% GAAP invariants.",
    stack: [
      "Python",
      "SQLite WAL",
      "PyTorch",
      "scikit-learn",
      "FastAPI",
      "Pydantic v2",
      "MCP",
      "React 19",
    ],
    githubUrl: "https://github.com/kevinrutledge/rey-and-finn-apothecary",
    keySourcePath: "docs/ml-methodology.md",
    liveAppPath: "/apps/rey-and-finn-apothecary/",
    cliCommand:
      "git clone https://github.com/kevinrutledge/rey-and-finn-apothecary && uv sync && uv run pytest -q",
    featured: true,
    interactiveWidget: "apothecary",
    takeaway:
      "A fantasy potion shop starting blind across four seasonal preference shifts tests whether online ML, retail inventory control, and ACID accounting hold together under pressure. I built an integer copper SQLite WAL ledger, an embedded Medallion pipeline, a guarded stdio MCP server, and a benchmark across five seeds where Laplace bandits over 15 radial basis anchors win profit while L2-Init and Shrink and Perturb rescue online neural plasticity.",
    walkthrough: {
      label: "One Seasonal Preference Shift Under a Six SKU Cap",
      sample:
        "Season 2 opens: Wizard and Cleric targets shift 40 to 120 ml on the 100 ml simplex while the shelf holds 6 active SKUs and 100g seed cash.",
      steps: [
        "Page-Hinkley drift alarms fire on falling conversion residuals without updating on censored stockout ticks.",
        "Shared Newsvendor (s, S) bottling halts brewing on outgoing SKUs and marks shelves down to 24g before GAAP write-off.",
        "Laplace GLM-TS resets class posteriors over 15 barycentric radial basis anchors and commits every checkout in integer copper under BEGIN IMMEDIATE.",
      ],
      result:
        "Zero oversells or ledger drift across 1,344 ticks, lifting profit from 4,840g on the static baseline to 220,843g (89.63x gross margin return on inventory).",
    },
    keyFormula: {
      label: "Continual Neural Plasticity & Differentiable Simplex Ascent",
      latex:
        "\\begin{aligned} \\mathcal{L}_{\\text{reg}}(\\theta) &= \\mathcal{L}_{\\text{BCE}}(\\theta) + \\lambda \\lVert \\theta - \\theta_0 \\rVert_2^2 \\\\[6pt] \\theta &\\leftarrow 0.80\\,\\theta + 0.20\\,\\theta_{\\text{fresh}} \\\\[4pt] r(z) &= 100 \\cdot \\mathrm{softmax}(z) \\end{aligned}",
      attribution:
        "Prevents online neural networks from freezing after seasonal shifts, cutting Seasons 2 to 4 L1 recipe error by 7.53 ml and adding +27,026g over naive AdamW.",
      symbols: [
        "$\\theta, \\theta_0$ — current and initial network weights anchored by L2-Init regenerative penalty $\\lambda$",
        "$\\theta_{\\text{fresh}}$ — freshly sampled weights blended on Page-Hinkley drift alarms with AdamW moment resets",
        "$r(z)$ — valid 100 ml four-channel potion blend optimized by gradient ascent through the frozen ensemble",
      ],
      derivation: {
        summary: "Show plasticity collapse diagnosis & simplex basis comparison",
        steps: [
          "Standard online AdamW over a FIFO replay buffer accumulates large second moments and weight norms during Season 1, degrading naive neural error to $59.16\\text{ ml}$ mean $L_1$ across Seasons 2 to 4.",
          "Adding L2-Init ($\\lambda \\lVert \\theta - \\theta_0 \\rVert_2^2$), Shrink and Perturb ($0.80\\,\\theta + 0.20\\,\\theta_{\\text{fresh}}$) with AdamW moment resets on drift alarms, and differentiable $100 \\cdot \\mathrm{softmax}(z)$ ascent cuts Seasons 2 to 4 error to $51.63\\text{ ml}$ ($-7.53\\text{ ml}$) and achieves the fastest nonoracle discovery (218 ticks, 47.5%).",
          "Because pure linear functions on a simplex peak only at vertices, placing 15 barycentric $L_1$-RBF anchors lets a discounted Laplace logistic bandit locate interior blends with low variance, winning cumulative profit at 220,843g and 89.63x GMROI.",
        ],
      },
    },
    technicalDetails: {
      summary: "GAAP Copper Ledger, Medallion Contracts & MCP Guardrails",
      items: [
        "Stores all balances in integer copper (1 gp = 100 cp) behind append-only SQLite triggers, O(1) materialized balances, SHA-256 request payload idempotency (HTTP 409 on conflict), and BEGIN DEFERRED MVCC read snapshots.",
        "Passes five threading.Barrier WAL storms (16 workers) with 0 oversells, 0 overdrafts, 0 torn reads, and 0 SQLITE_BUSY errors while reproducing 7 of 8 SQLITE_BUSY_SNAPSHOT conflicts on the BEGIN DEFERRED negative control.",
        "Rebuilds Bronze, Silver (Pydantic v2 contracts routing bad rows to silver_quarantine), and watermarked Gold marts inside one BEGIN IMMEDIATE transaction with deterministic gold_sha256 reconciliation and offline stdio MCP invariant evals.",
      ],
    },
    whiteboard: {
      eyebrow: "Systems, Data & Online ML Workbench",
      impactHeadline:
        "Combined integer copper GAAP accounting, WAL concurrency proofs, and online ML benchmarks across four seasons in one local workbench",
      scopeSummary:
        "5 seeds · 1,344 ticks across 4 seasons · 7 policies · 5 WAL barrier storms · 100% GAAP reconciliation",
      situation:
        "Most portfolio projects isolate either a toy CRUD backend or a static offline notebook, hiding the operational tension between concurrent transactions, working capital limits, inventory write-offs, and non-stationary customer drift.",
      complication:
        "In a potion shop starting blind with six active SKUs and 100g cash, concurrent checkout bursts can oversell scarce stock, brewing that fills shelf capacity buries model gains under GAAP write-offs, and naive online neural nets lose plasticity after seasonal shifts.",
      coreQuestion:
        "Can one local SQLite WAL architecture enforce exact copper GAAP invariants under concurrency while measuring whether classical simplex bandits or continual neural nets adapt fastest across four seasons?",
      scaleOrScope: "5 seeds × 1,344 ticks · WAL barrier storms with 16 workers · 32 pytest suites",
      constraints: [
        "Commit every financial and inventory mutation in integer copper (1 gp = 100 cp) with zero oversells, zero overdrafts, and zero torn financial statements.",
        "Start all adaptive policies blind from identical neutral shelves of six SKUs, filter stockout censoring, and share one inventory controller so results reflect model quality.",
        "Keep the local stdio MCP server read-only by default and audit opt-in price writes in SQLite with 35% step caps and idempotency that survives restarts.",
      ],
    },
    tradeoffs: {
      eyebrow: "Online Policy & Architecture Tradeoffs",
      assertionTitle:
        "Shared Newsvendor inventory control plus Laplace GLM-TS over 15 anchors beat static rules, Operations Research analytics, and naive online neural nets on profit",
      options: [
        {
          name: "Static Capacity Heuristic",
          status: "baseline",
          mechanism:
            "Fixed 62g pricing, zero SKU rotations, and brewing that fills 92% of shelf capacity.",
          upside:
            "Requires zero learning code and maintains a 99.1% fill rate on stocked recipes.",
          costOrRisk:
            "Stalls at 4,840g ending gold and 4.16x gross margin return on inventory because stale shelves miss shifting Purist tolerance cliffs.",
        },
        {
          name: "Operations Research Analytics",
          status: "baseline",
          mechanism:
            "Pure data analytics combining (s, S) bottling, clearance markdowns, hill climbing on gross profit per visit, moving averages for drift, and a 27-point lattice probe.",
          upside:
            "Lifts ending gold 32x over static rules to 156,067g (65.60x GMROI) with 0.058 Expected Calibration Error and no ML libraries.",
          costOrRisk:
            "Discovers only 21.7% of seasonal targets (49.8 ml mean L1) because coordinate probes explore slowly.",
        },
        {
          name: "Naive Online Neural Ensemble",
          status: "rejected",
          mechanism:
            "PyTorch five-head entity ensemble trained online with AdamW over a uniform FIFO replay buffer and no plasticity controls.",
          upside:
            "Learns smooth non-linear interactions during Season 1 without manual basis functions.",
          costOrRisk:
            "Loses plasticity after regime shifts, degrading to 59.16 ml L1 across Seasons 2 to 4 and finishing near the OR baseline at 163,983g.",
        },
        {
          name: "Discounted Laplace GLM-TS (15 RBF)",
          status: "chosen",
          mechanism:
            "Per-class discounted Laplace logistic bandit over 15 barycentric L1-RBF simplex anchors with Page-Hinkley resets and shared (s, S) control.",
          upside:
            "Wins cumulative nonoracle profit at 220,843g (41.2 ml L1, 89.63x GMROI) while avoiding costly over-exploration.",
          costOrRisk:
            "Trails Plastic Neural Ensemble slightly on raw discovery speed (224 vs. 218 ticks and 40.8% vs. 47.5% discovery).",
        },
      ],
      verdict:
        "Use Laplace GLM-TS as the low-variance profit champion, keep Plastic Neural Ensemble as the high-discovery challenger (+27,026g over naive neural), and gate promotions behind Shadow Mode Brier/ECE checks.",
    },
    architecture: {
      eyebrow: "Layered Local Architecture",
      assertionTitle:
        "Isolating integer copper accounting, Medallion contracts, online ML, and guarded MCP tools keeps every invariant testable",
      layout: "pipeline",
      layers: [
        {
          id: "ledger-wal",
          stage: "Layer 01",
          title: "Integer Copper GAAP & WAL Harness",
          metric: "1 gp = 100 cp · 0 busy",
          ioBoundary: "BEGIN IMMEDIATE writes + SHA-256 request_hash",
          constraint:
            "Enforces immutability triggers, O(1) balance projections, BEGIN DEFERRED MVCC read snapshots, and five threading.Barrier stress storms.",
          sourceHint: "src/apothecary/schema.sql",
          sourceUrl:
            "https://github.com/kevinrutledge/rey-and-finn-apothecary/blob/main/src/apothecary/schema.sql",
        },
        {
          id: "medallion",
          stage: "Layer 02",
          title: "Embedded SQLite Medallion",
          metric: "gold_sha256 exact GL match",
          ioBoundary: "Bronze events -> Pydantic Silver -> Watermarked Gold",
          constraint:
            "Routes malformed rows into silver_quarantine without halting rebuilds and serves caught-up GET /api/medallion reads lock-free.",
          sourceHint: "src/apothecary/medallion.py",
          sourceUrl:
            "https://github.com/kevinrutledge/rey-and-finn-apothecary/blob/main/src/apothecary/medallion.py",
        },
        {
          id: "online-ml",
          stage: "Layer 03",
          title: "Online Adaptation & Plasticity",
          metric: "220,843g · -7.53 ml ablation",
          ioBoundary: "PolicyContext -> Laplace GLM-TS / Plastic PyTorch",
          constraint:
            "Filters stockout censoring, resets on Page-Hinkley and ADWIN drift alarms, and enforces Brier/ECE gates before shadow promotion.",
          sourceHint: "src/apothecary/ml/online_models.py",
          sourceUrl:
            "https://github.com/kevinrutledge/rey-and-finn-apothecary/blob/main/src/apothecary/ml/online_models.py",
        },
        {
          id: "mcp-ui",
          stage: "Layer 04",
          title: "Guarded Stdio MCP & React UI",
          metric: "6 read tools + audited write",
          ioBoundary: "JSON-RPC 2.0 stdio + FastAPI factory + 6-tab UI",
          constraint:
            "Denies writes by default, caps --allow-writes price steps at 35% in catalog_write_audit, and opens engineering tabs above the fold.",
          sourceHint: "src/apothecary/mcp_server.py",
          sourceUrl:
            "https://github.com/kevinrutledge/rey-and-finn-apothecary/blob/main/src/apothecary/mcp_server.py",
        },
      ],
    },
    evidence: {
      eyebrow: "Benchmarks Across 5 Seeds & WAL Proofs",
      assertionTitle:
        "Structured simplex bandits win profit, plasticity rescues online neural nets, and WAL serialization holds zero oversells",
      figureGuide:
        "Switch between Ending Gold, Drift Over 16 Weeks, Purist vs. Flex L1, and Discovery % below, then inspect all five WAL contention storms.",
      cards: [
        {
          label: "Laplace GLM-TS Profit",
          value: "220,843g",
          baseline: "vs. 156,067g OR baseline",
          meaning: "Highest nonoracle gold (95% t CI 202k to 239k) with 41.2 ml mean L1 and 89.63x GMROI.",
        },
        {
          label: "Neural Plasticity Gain",
          value: "+27,026g",
          baseline: "vs. 163,983g naive neural",
          meaning: "Cuts Seasons 2 to 4 L1 error by 7.53 ml and reaches fastest nonoracle discovery (218 ticks, 47.5%).",
        },
        {
          label: "WAL Barrier Stress Suite",
          value: "0 Oversells",
          baseline: "7/8 busy on DEFERRED control",
          meaning: "Zero oversells, zero overdrafts, zero torn reads, and zero SQLITE_BUSY across 16 concurrent workers.",
        },
        {
          label: "GAAP Reconciliation",
          value: "100% Exact",
          baseline: "1 gp = 100 cp integer units",
          meaning: "Every seed and policy reconciles GL, subledgers, Balance Sheet, and Direct vs. Indirect Cash Flow to the copper.",
        },
      ],
    },
    failureAudit: {
      eyebrow: "Failure Mode & Audit Catch",
      assertionTitle:
        "Brewing to full shelf capacity and stale AdamW moments initially masked model quality until two targeted fixes unlocked 32x to 45x gains",
      deltaBadge: "+151k g OR · +27k g Neural",
      stepLabels: ["What Looked Green", "What the Audit Caught", "How It Was Fixed"],
      whatLookedGreen:
        "Early adaptive policies learned better recipes than the static baseline, yet ending gold stayed trapped near the static floor and online neural nets trailed simple analytics in Seasons 2 to 4.",
      whatTheAuditCaught:
        "Sizing brew batches to 92% of shelf capacity created 473 bottle GAAP write-offs on every SKU rotation, while unreset AdamW moments froze neural plasticity at 59.16 ml L1 after seasonal shifts.",
      howItWasFixed:
        "Shared Newsvendor (s, S) bottling plus 24g clearance markdowns lifted analytics_heuristic from 4,840g to 156,067g, and L2-Init + Shrink and Perturb + AdamW resets recovered +27,026g and 7.53 ml L1 for neural_plastic.",
      honestLimit:
        "Benchmarks run in a single-host SQLite WAL simulator rather than a live multi-node retail deployment. Scaling across hosts swaps ApothecaryLedger to PostgreSQL SERIALIZABLE while preserving the same schema and idempotency contract.",
    },
    takeHome: {
      assertionTitle:
        "Engineering judgment shows up in the coupling between inventory economics, ACID invariants, and learning that adapts to drift",
      points: [
        "Inventory policy dominates raw model accuracy when rotation write-offs hit the income statement: shared (s, S) control and clearance markdowns unlocked a 32x jump before ML even ran.",
        "Simplex geometry favors a Laplace bandit over 15 radial basis anchors when samples per season are scarce (220,843g, 89.63x GMROI), while continual plasticity controls rescue online neural nets by +27,026g and win discovery speed (218 ticks).",
        "Negative controls belong in test suites: contrasting BEGIN IMMEDIATE against BEGIN DEFERRED (0 vs. 7 snapshot errors) proves the isolation claim rather than assuming it.",
      ],
      repoAccess: "public",
    },
    deckVisuals: {
      beforeAfter: {
        beforeLabel: "Static Capacity Fill",
        beforeValue: "4,840g",
        beforeNote: "4.16x GMROI · fixed 62g prices · stale shelves",
        afterLabel: "Laplace GLM-TS + (s, S)",
        afterValue: "220,843g",
        afterNote: "89.63x GMROI · 41.2 ml L1 · 100% GAAP invariants",
      },
      whiteboardNodes: [
        { step: "01", title: "Copper GAAP WAL", anchor: "0 oversells / 0 torn reads" },
        { step: "02", title: "SQLite Medallion", anchor: "Quarantine + gold_sha256" },
        { step: "03", title: "Online ML Race", anchor: "GLM-TS vs Plastic PyTorch" },
        { step: "04", title: "Guarded MCP + UI", anchor: "35% cap + 6-tab ledger" },
      ],
      matrixColumns: ["Ending Gold", "Drift Recovery", "Operational Risk"],
      matrixRows: [
        {
          option: "Static Heuristic",
          status: "baseline",
          cells: [
            { verdict: "fail", label: "4,840g (4.16x)" },
            { verdict: "fail", label: "12.5% discovery" },
            { verdict: "warn", label: "Zero rotation" },
          ],
        },
        {
          option: "Analytics OR Baseline",
          status: "baseline",
          cells: [
            { verdict: "warn", label: "156,067g (65.6x)" },
            { verdict: "warn", label: "21.7% (49.8 ml)" },
            { verdict: "pass", label: "0.058 ECE, no ML" },
          ],
        },
        {
          option: "Naive Neural Net",
          status: "rejected",
          cells: [
            { verdict: "warn", label: "163,983g (68.6x)" },
            { verdict: "fail", label: "59.2 ml S2-S4" },
            { verdict: "fail", label: "Plasticity loss" },
          ],
        },
        {
          option: "Laplace GLM-TS (15 RBF)",
          status: "chosen",
          cells: [
            { verdict: "pass", label: "220,843g (89.6x)" },
            { verdict: "pass", label: "41.2 ml L1 (40.8%)" },
            { verdict: "pass", label: "100% invariants" },
          ],
        },
      ],
      auditSteps: [
        {
          label: "Initial Runs",
          stat: "473 bottle write-offs",
          summary: "Brewing to shelf capacity buried model lift under obsolete SKU losses.",
        },
        {
          label: "Plasticity Collapse",
          stat: "59.16 ml S2-S4 L1",
          summary: "Stale AdamW moments froze naive neural nets after seasonal shifts.",
        },
        {
          label: "Dual Fix",
          stat: "+151k OR / +27k NN",
          summary: "Shared (s, S) + clearance and L2-Init + Shrink and Perturb unlocked gains.",
        },
      ],
      takeawayTiles: [
        { stat: "220,843g", label: "Laplace GLM-TS Profit", caption: "15 simplex RBF anchors win 89.63x GMROI" },
        { stat: "+27,026g", label: "Plasticity Recovery", caption: "-7.53 ml S2-S4 L1 and fastest 218-tick discovery" },
        { stat: "0 Busy / 0 Torn", label: "WAL Barrier Harness", caption: "100% exact copper GAAP across 16 workers" },
      ],
    },
  },
  {
    slug: "ffxiv-chocobo-racing-calculator",
    title: "FFXIV Chocobo Racing Markov Optimizer",
    pillar: "Full-Stack",
    depthTier: "compact",
    oneLineSummary:
      "Computes exact Rank 1 to Rank 50 feeding odds and lock timing in browser TypeScript, backed by an MCP server and LaTeX proof.",
    headlineMetric: "100B states → <100k exact · 10× lift",
    metricMeaning:
      "Collapses an intractable stochastic control problem with 100 billion states into fewer than 100,000 exact states in browser TypeScript, lifting Grade 3 success from 0.10% to 1.07%.",
    stack: ["TypeScript", "React", "Vite", "Zod", "Dynamic Programming", "MCP", "LaTeX"],
    githubUrl: "https://github.com/kevinrutledge/ffxiv-chocobo-racing-calculator",
    keySourcePath: "src/math/dp.ts",
    externalLiveUrl: "https://kevinrutledge.github.io/ffxiv-chocobo-racing-calculator/",
    cliCommand:
      "git clone https://github.com/kevinrutledge/ffxiv-chocobo-racing-calculator && npm test",
    featured: true,
    interactiveWidget: "chocobo",
    takeaway:
      "Community guides quoted 6.17% odds for a perfect Pedigree 9 chocobo, which did not square with discrete feed chunks. I modeled the climb as an exact Markov decision process in browser TypeScript, collapsed 100 billion states under 100,000, and found the true fixed-dump odds are 2.30% while optimal locking mid-climb lifts Grade 3 success 10×.",
    keyFormula: {
      label: "Exact State-Collapse Identity & Fourth-Lock Feasibility Bound",
      latex:
        "\\begin{aligned} \\sum_{i=1}^{4} \\frac{89 - c_i}{3} &= \\frac{111 + a}{3} \\\\[6pt] a &\\le 8r - 361 \\end{aligned}",
      attribution:
        "Reduces the full Markov state space from roughly 10¹¹ states to under 10⁵ via sorted mod-3 residues and eliminates impossible rank 46 to 49 locks that inflated optima by +0.10 percentage points.",
      symbols: [
        "$r$ — current chocobo rank ($1 \\le r \\le 50$), granting at most $r$ accrued feed slots",
        "$c_i$ — capped target roll count for target stat $i \\in \\{1, 2, 3, 4\\}$ (each maxes at 89 rolls = 500 pts)",
        "$a$ — random Acceleration rolls accrued so far ($55 + 5a$ points)",
        "$s$ — feed slots spent so far across all five stats",
      ],
      derivation: {
        summary: "Show state collapse & fourth-lock bound derivation",
        steps: [
          "Across 49 rank-ups the chocobo receives 245 random $+5$ rolls, so $\\sum_{i=1}^{4} c_i + a = 245$ whenever no target overflows 89 rolls. Rewriting deficits as $89 - c_i$ gives $\\sum_{i=1}^{4}(89 - c_i) = 356 - (245 - a) = 111 + a$.",
          "Because every Grade 3 feed adds $+15$ points (3 rolls), total required feed slots depend only on $a$ and whether each target deficit is divisible by 3. That collapses $(r, n_1, \\dots, n_4, a, s)$ from roughly $10^{11}$ states to $(r, a, \\text{sorted mod-3 residues})$ under $10^5$ states.",
          "Locking the fourth target at rank $r$ requires $(111 + a)/3$ slots for the targets plus the remaining $(50 - r)$ rank-ups' rolls if not already accrued, which fits inside $r$ accrued slots if and only if $a \\le 8r - 361$ (forcing Rank 50 whenever $a \\ge 32$).",
        ],
      },
    },
    technicalDetails: {
      summary: "Exact MDP Formulation, State Collapse & Anchor Equations",
      items: [
        "Integer grid $55 + 5n$ over 49 rank-ups (245 random +5 rolls, 1,225 pts) plus 50 feed slots (at most 750 pts) gives 2,250 of 2,500 total points, forcing one dumped stat (Acceleration).",
        "Poissonized exact convolutions condition five independent $\\text{Poisson}(49)$ polynomials in log-space (Lanczos $\\log \\Gamma$) to compute 2.301513% fixed-dump odds vs the 6.166840% idealized myth.",
        "State collapse uses the exact budget identity $\\sum_{i=1}^{4} (89 - c_i)/3 = (111 + a)/3$ to compress $(r, n_1, \\dots, n_4, a, s)$ from roughly 10¹¹ states to under 10⁵ states via $(r, a, \\text{sorted mod-3 residues})$.",
        "Enforcing fourth-lock feasibility $a \\le 8r - 361$ in src/math/dp.ts yields exact online optima of 1.06574% (≤250 Acceleration, 10.4× over 0.10239% feed-last) and 0.85921% (= 250, 12.9× over 0.06682%), with 2-lock and 3-lock residuals bounded below $2.4 \\times 10^{-6}$ across 13 numeric anchors.",
      ],
    },
    whiteboard: {
      eyebrow: "Game Math Puzzle",
      impactHeadline:
        "Collapsed a Markov tree with 100 billion states under 100k exact states and lifted Grade 3 odds 10×",
      scopeSummary:
        "2.30% fixed-dump (vs 6.17% guide myth) · 1.07% exact online MDP (vs 0.10% feed-last)",
      situation:
        "Raising a Pedigree-9 racing chocobo from Rank 1 to Rank 50 gives 245 random stat rolls plus 50 feed slots across five stats capped at 500, leaving 250 points short of maxing everything so one stat (Acceleration) must be dumped.",
      complication:
        "Community guides quote 6.17% by ignoring discrete +5/+10/+15 feed chunks that cut fixed-dump odds to 2.30%. Under strict Grade 3 feeding, waiting until Rank 50 wins only 0.10% of the time, yet locking a stat too early removes it from the random pool and pads Acceleration.",
      coreQuestion:
        "Can a static browser app compute exact conditional odds and the optimal mid-climb lock rank in milliseconds with zero Monte Carlo noise?",
      scaleOrScope: "49 rank-ups · 50 feed slots · under 100,000 exact states in TypeScript",
      constraints: [
        "Keep zero sampling noise in the 0.07% to 2.30% tail while responding in milliseconds inside a static browser.",
        "Respect physical slot accrual (only r slots exist by rank r, forbidding fourth locks whenever a > 8r - 361).",
        "Share one pure TypeScript math core (no DOM dependencies) across the GitHub Pages app and the stdio MCP server.",
      ],
    },
    tradeoffs: {
      eyebrow: "Solver Tradeoffs",
      assertionTitle:
        "Exact state-collapsed backward induction beat fixed-rank heuristics and intractable full-state tracking",
      options: [
        {
          name: "Grade 3 Feed-Last at Rank 50",
          status: "baseline",
          mechanism:
            "Bank all 50 feed slots until Rank 50 (optimal for mixed-grade feeding).",
          upside:
            "Avoids shrinking the random roll pool during the climb.",
          costOrRisk:
            "Drops to 0.10% (1 in 977) under Grade 3 divisibility because all four targets must align on mod-3 windows at once.",
        },
        {
          name: "Fixed-Rank Deadline (D = 47)",
          status: "rejected",
          mechanism:
            "Lock any target divisible by 15 starting at one fixed rank (best D = 47).",
          upside:
            "Easy mental rule lifting Grade 3 success from 0.10% to 0.89%.",
          costOrRisk:
            "Ignores remaining Acceleration budget a and unlocked count u, losing about 20% relative odds.",
        },
        {
          name: "Full Slot-Tracked MDP (100B States)",
          status: "rejected",
          mechanism:
            "Track rank, all four target counts, Acceleration, and spent slots explicitly at every rank.",
          upside:
            "Exact with no analytical reduction.",
          costOrRisk:
            "Exhausts browser memory, whereas dropping slot tracking altogether overstates optima by +0.10 pp through impossible late-rank locks.",
        },
        {
          name: "Collapsed MDP + Bound a ≤ 8r - 361",
          status: "chosen",
          mechanism:
            "Reduce state to (rank, a, sorted mod-3 residues) using the exact budget identity plus the fourth-lock feasibility bound.",
          upside:
            "Fits under 100,000 states in browser JS, reaches 1.07% exact online odds (10.4× feed-last), and beats the best fixed deadline by about 20%.",
          costOrRisk:
            "Leaves a tiny 2/3-lock analytical residual below 2.4 × 10⁻⁶ (proved in the LaTeX paper) and reserves Monte Carlo only for the 4.48% clairvoyant ceiling.",
        },
      ],
      verdict:
        "Combining the budget identity with the exact fourth-lock inequality reduces a dynamic program with 100 billion states to an instant browser advisor.",
    },
    architecture: {
      eyebrow: "Shared Math Core",
      assertionTitle:
        "One pure TypeScript solver with no DOM dependencies drives the static web app, shareable URLs, and stdio MCP tools",
      layout: "pipeline",
      layers: [
        {
          id: "model",
          stage: "Layer 01",
          title: "Integer Model & Zod Guards",
          metric: "55 + 5n exact grid",
          ioBoundary: "URL / MCP inputs -> validated rank & stat state",
          constraint:
            "Enforces slotsSpent ≤ rank, fed floors, exact deficit chunking, and instant checks for unrecoverable states.",
          sourceHint: "src/math/model.ts",
          sourceUrl:
            "https://github.com/kevinrutledge/ffxiv-chocobo-racing-calculator/blob/main/src/math/model.ts",
        },
        {
          id: "chunked",
          stage: "Layer 02",
          title: "Poissonized Exact Convolutions",
          metric: "2.30% fixed-dump exact",
          ioBoundary: "current deficits -> exact fixed & flexible odds",
          constraint:
            "Conditions five independent Poisson(49) polynomials in log space to compute exact probabilities with no sampling noise.",
          sourceHint: "src/math/chunked.ts",
          sourceUrl:
            "https://github.com/kevinrutledge/ffxiv-chocobo-racing-calculator/blob/main/src/math/chunked.ts",
        },
        {
          id: "dp",
          stage: "Layer 03",
          title: "Collapsed Slot-Aware MDP",
          metric: "<100k states · 1.07%",
          ioBoundary: "(rank, a, mod-3 residues) -> optimal lock action",
          constraint:
            "Runs backward induction enforcing a ≤ 8r - 361 on the fourth lock to output exact lock thresholds T(a, u).",
          sourceHint: "src/math/dp.ts",
          sourceUrl:
            "https://github.com/kevinrutledge/ffxiv-chocobo-racing-calculator/blob/main/src/math/dp.ts",
        },
        {
          id: "mcp",
          stage: "Layer 04",
          title: "Static Web App & MCP Adapter",
          metric: "Web UI + chocobo_odds MCP",
          ioBoundary: "advise() -> React UI + stdio MCP server",
          constraint:
            "Exposes the identical math core over GitHub Pages and stdio MCP alongside the LaTeX proof paper with zero backend cost.",
          sourceHint: "mcp/server.ts",
          sourceUrl:
            "https://github.com/kevinrutledge/ffxiv-chocobo-racing-calculator/blob/main/mcp/server.ts",
        },
      ],
    },
    evidence: {
      eyebrow: "Interactive Policy Thresholds & Odds Ladder",
      assertionTitle:
        "Chunked feeds cut guide odds from 6.17% to 2.30%, and locking mid-climb lifts Grade 3 success 10× to 1.07%",
      figureGuide:
        "Slide the Acceleration roll counter below to see how the exact lock threshold T(a, u) shifts and where the a ≤ 8r - 361 bound forces the last stat to wait until Rank 50.",
      cards: [
        {
          label: "Fixed-Dump Chunked Exact",
          value: "2.30%",
          baseline: "vs 6.17% idealized myth",
          meaning:
            "Discrete +5/+10/+15 feed chunks waste partial slots and cut fixed-dump odds nearly by two-thirds (exact: 2.3015%).",
        },
        {
          label: "Online MDP (Slot Aware)",
          value: "1.07%",
          baseline: "10.4x feed-last · +20% vs D=47",
          meaning:
            "Beats Rank 50 feeding (0.10%) and best fixed deadline D = 47 (0.89%) while respecting accrued slots (exact: 1.0657%).",
        },
        {
          label: "Exact 500×4 / 250 Optimum",
          value: "0.86%",
          baseline: "vs 0.07% feed-last",
          meaning:
            "12.9x lift over Rank 50 feeding when Acceleration must land on 250 exactly.",
        },
        {
          label: "Offline Prophet Ceiling",
          value: "4.48% MC",
          baseline: "95% Wilson CI [4.44%, 4.52%]",
          meaning:
            "Non-causal upper bound from a million fixed-seed rollouts inside the exact analytical bracket.",
        },
      ],
    },
    failureAudit: {
      eyebrow: "Key Decisions & Boundary Bug Caught",
      assertionTitle:
        "Checking rank 46 to 49 slot accrual caught impossible fourth locks that inflated optima by +0.10 pp",
      deltaBadge: "1.17% → 1.07% exact fix",
      stepLabels: ["Initial Solver", "Boundary Bug", "Exact Fix"],
      whatLookedGreen:
        "The first collapsed MDP ran in milliseconds under 100,000 states and satisfied the budget identity cleanly, reporting 1.17% (≤ 250) and 0.98% (= 250) rank-1 optima.",
      whatTheAuditCaught:
        "Checking physical slot accrual at ranks 46 through 49 exposed impossible fourth locks. At rank 49 with Acceleration count a = 34 (225 pts), locking all four targets requires 50 slots when only 49 slots exist, inflating the optima by +0.10 pp and +0.12 pp.",
      howItWasFixed:
        "I derived and enforced the exact fourth-lock bound a ≤ 8r - 361 in src/math/dp.ts (forcing the last stat to wait until Rank 50 whenever a ≥ 32) and pinned 13 numerical anchor checks in scripts/verify.ts.",
      honestLimit:
        "Two-lock and three-lock slot-failure edge cases are not tracked as extra state dimensions, because their combined error is analytically bounded below 2.4 × 10⁻⁶.",
    },
    takeHome: {
      assertionTitle:
        "Analytical state collapse and boundary checks beat brute-force simulation in both speed and exactness",
      points: [
        "Exact Poissonized convolutions showed discrete feed chunks drop the community's 6.17% odds to 2.30% and derived the optimal lock curve T(a, u).",
        "Enforcing a ≤ 8r - 361 caught impossible rank 46-49 fourth locks and pinned every published table figure with automated anchor tests.",
        "One dependency-free TypeScript solver powers the static GitHub Pages app, shareable URLs, and stdio MCP tools with zero backend cost.",
      ],
      repoAccess: "public",
    },
    deckVisuals: {
      beforeAfter: {
        beforeLabel: "Community Folklore & Feed-Last",
        beforeValue: "0.10% Grade 3 odds",
        beforeNote: "Guides quote 6.17% by ignoring discrete feed chunks (true fixed-dump: 2.30%)",
        afterLabel: "Collapsed Exact MDP",
        afterValue: "10x lift (<100k states)",
        afterNote: "1.07% exact online odds computed instantly in browser TypeScript",
      },
      whiteboardNodes: [
        { step: "01", title: "Exact Integer Grid", anchor: "55 + 5n · Zod" },
        { step: "02", title: "Poissonized Convolutions", anchor: "2.30% fixed dump" },
        { step: "03", title: "Collapse 100B MDP", anchor: "<100k exact states" },
        { step: "04", title: "Share Web + MCP Core", anchor: "13 anchor tests" },
      ],
      matrixColumns: ["Grade 3 Odds", "Browser Speed", "Exactness"],
      matrixRows: [
        {
          option: "Feed-Last at Rank 50",
          status: "baseline",
          cells: [
            { verdict: "fail", label: "0.10% (1 in 977)" },
            { verdict: "pass", label: "Instant" },
            { verdict: "pass", label: "Exact closed form" },
          ],
        },
        {
          option: "Fixed Deadline (Rank 47)",
          status: "rejected",
          cells: [
            { verdict: "warn", label: "0.89% MC" },
            { verdict: "pass", label: "Simple rule" },
            { verdict: "fail", label: "Ignores dump budget" },
          ],
        },
        {
          option: "Full Slot-Tracked MDP",
          status: "rejected",
          cells: [
            { verdict: "pass", label: "1.07% optimal" },
            { verdict: "fail", label: "100B states (OOM)" },
            { verdict: "pass", label: "Exact" },
          ],
        },
        {
          option: "Collapsed MDP + Bound",
          status: "chosen",
          cells: [
            { verdict: "pass", label: "1.07% (10x lift)" },
            { verdict: "pass", label: "<100k states in JS" },
            { verdict: "pass", label: "Exact to 5 decimals" },
          ],
        },
      ],
      auditSteps: [
        {
          label: "Initial Solver",
          stat: "1.17% optimum",
          summary: "Collapsed MDP ran in milliseconds and matched the budget identity.",
        },
        {
          label: "Boundary Bug",
          stat: "+0.10 pp error",
          summary: "Ranks 46-49 credited 50-slot fourth locks when only 49 accrued slots existed.",
        },
        {
          label: "Exact Fix",
          stat: "a ≤ 8r - 361",
          summary: "Enforced exact fourth-lock bound in dp.ts and locked 13 numerical anchor checks.",
        },
      ],
      takeawayTiles: [
        { stat: "1,000,000x", label: "State Space Reduction", caption: "Collapsed 100B states under 100k exact states in JS" },
        { stat: "10× Lift", label: "Over Rank 50 Feeding", caption: "Raises Grade 3 odds from 0.10% to 1.07%" },
        { stat: "0 Backend", label: "Shared Web + MCP Core", caption: "One pure TypeScript engine powers UI and MCP tools" },
      ],
    },
  },
  {
    slug: "prfc-outreach",
    title: "Paso Robles Food Co-op Outreach Platform",
    pillar: "Full-Stack",
    depthTier: "compact",
    oneLineSummary:
      "Connects referrals, contact groups, events, and $0/mo email blasts to a legacy PHP and MariaDB 5.5 portal without copying member PII.",
    headlineMetric: "$0/mo email · zero copied member PII",
    metricMeaning:
      "Co-led a 12-student Hack4Impact Cal Poly team over nine months to ship federated outreach for about 400 co-op owners on legacy MariaDB 5.5 with AES-256-GCM blind indexes.",
    stack: ["Next.js", "TypeScript", "Prisma 7", "MariaDB / MySQL", "Brevo", "Tailwind CSS"],
    githubUrl: "https://github.com/hack4impact-calpoly/prfc-outreach",
    keySourcePath: "prisma/schema.prisma",
    cliCommand: "gh repo view hack4impact-calpoly/prfc-outreach --web",
    featured: false,
    interactiveWidget: "prfc",
    takeaway:
      "Our 12-student Hack4Impact team had to unify referrals, events, and email blasts for about 400 co-op owners without rewriting their legacy PHP and MariaDB 5.5 portal or adding monthly hosting bills. We kept member contact rows strictly on their server, fixed a live 307 cross-site cookie drop with 303 See Other, and queued email overflow past Brevo's 300/day free cap.",
    technicalDetails: {
      summary: "MariaDB 5.5 Compatibility, Crypto & Team CI Details",
      items: [
        "Connected via @prisma/adapter-mariadb with tested utf8mb4 TIMESTAMP DDL because the co-op's MariaDB 5.5.62 host disables SSL and rejects DATETIME(3).",
        "12 Prisma models (8 relational outreach tables plus 4 standalone tables) join to tblowner by memberId via an 8-second AbortSignal.timeout HTTP client and per-request React cache() (rejected cross-request Redis PII caching).",
        "Encrypted 6 stored PII fields with AES-256-GCM plus 64-hex HMAC blind indexes (phone_hash, email_hash) for exact suppression lookups without decrypting rows.",
        "Passed an OWASP Top 10 security audit (live Burp Suite review) with four-stage GitHub Actions CI gating ESLint, strict TypeScript, Next build, and Docker MySQL integration tests across 4 ADRs.",
      ],
    },
    whiteboard: {
      eyebrow: "Brownfield Integration Problem",
      impactHeadline:
        "Unified outreach for about 400 co-op owners on legacy MariaDB 5.5 at $0/month email cost",
      scopeSummary:
        "12-student team over 9 months · 12 Prisma models · 0 duplicated tblowner PII · OWASP Top 10 audited",
      situation:
        "Paso Robles Food Co-op (about 400 member-owners growing toward 500) needed unified referrals, contact groups, email and SMS blasts, and event RSVPs without forcing members to create a second login.",
      complication:
        "Authoritative member data sits inside a legacy PHP and MariaDB 5.5.62 portal (no SSL, no DATETIME(3), latin1 defaults) that could not be rewritten, last year's referral app sat isolated on MongoDB, and free email tiers cap below a 400-member announcement.",
      coreQuestion:
        "How do you ship federated outreach, CAN-SPAM and TCPA compliance, and 400-member blasts cleanly on a legacy MariaDB 5.5 host at $0/month without copying member PII?",
      scaleOrScope: "About 400 owners · 12 students (1 PM, 2 Tech Leads, 3 Designers, 6 Devs)",
      constraints: [
        "Never copy authoritative tblowner emails, names, or phone numbers into local tables or cross-request Redis caches.",
        "Stay compatible with MariaDB 5.5.62 (SSL disabled, explicit utf8mb4 TIMESTAMP DDL, @prisma/adapter-mariadb).",
        "Fit 400-owner announcements under Brevo's 300/day free cap while enforcing CAN-SPAM suppression and TCPA SMS quiet hours behind an A2P 10DLC flag.",
      ],
    },
    tradeoffs: {
      eyebrow: "Brownfield Stack Decisions",
      assertionTitle:
        "Adapting to MariaDB 5.5, 303 federated cookies, and a Brevo overflow queue beat greenfield stacks",
      options: [
        {
          name: "MongoDB or Separate PostgreSQL",
          status: "rejected",
          mechanism:
            "Keep prior year's MongoDB stack or provision a separate PostgreSQL instance.",
          upside:
            "Avoids legacy MariaDB 5.5 syntax limits during early prototyping.",
          costOrRisk:
            "Rejected in docs/decisions/prisma-mysql.md because it introduces two-database operational drift and mismatches the co-op's host.",
        },
        {
          name: "Nodemailer SMTP / Resend Free Tier",
          status: "baseline",
          mechanism:
            "Send blasts over raw SMTP from Vercel serverless or via Resend's 100/day free cap.",
          upside:
            "Fast setup for tiny developer test lists.",
          costOrRisk:
            "SMTP drops connections on Vercel serverless, and Resend's 100/day cap stretches a 400-member announcement across four days.",
        },
        {
          name: "Cross-Request Redis PII Cache",
          status: "rejected",
          mechanism:
            "Cache tblowner member emails and phone numbers in Redis across requests.",
          upside:
            "Cuts repeated HTTP calls to the PHP portal.",
          costOrRisk:
            "Creates a second PII exposure surface and serves stale contact edits, so we used per-request React cache() instead.",
        },
        {
          name: "MariaDB Adapter + 303 Auth + Brevo Queue",
          status: "chosen",
          mechanism:
            "Prisma 7 with @prisma/adapter-mariadb and MariaDB 5.5 DDL, delegated 303 auth and DAL checks, AES-256-GCM blind indexes, and Brevo 300/day plus cron overflow.",
          upside:
            "Runs on the co-op's server at $0/month email cost, isolates PII, meets CAN-SPAM and TCPA rules, and tests against Docker MySQL in CI.",
          costOrRisk:
            "Requires keeping a tested MariaDB 5.5 DDL script beside Prisma migrations and gating Twilio SMS off until A2P 10DLC clears.",
        },
      ],
      verdict:
        "Building directly around the co-op's legacy MariaDB 5.5 host and $0 operating budget left them with software they can actually maintain.",
    },
    architecture: {
      eyebrow: "Federated Auth, Crypto & Queue",
      assertionTitle:
        "Isolating 303 login handoffs, split MariaDB ownership, and daily cron queueing keeps legacy quirks contained",
      layout: "pipeline",
      layers: [
        {
          id: "auth",
          stage: "Layer 01",
          title: "Federated 303 Auth & DAL",
          metric: "303 See Other + HMAC",
          ioBoundary: "legacy PHP POST -> signed prfc_auth session",
          constraint:
            "Delegates token checks to validatetoken, preserves SameSite=Lax across cross-site redirects via 303, and enforces verifySession() and requireAdmin() in the DAL.",
          sourceHint: "docs/decisions/auth-patterns.md",
          sourceUrl:
            "https://github.com/hack4impact-calpoly/prfc-outreach/blob/main/docs/decisions/auth-patterns.md",
        },
        {
          id: "schema",
          stage: "Layer 02",
          title: "Split-Ownership MariaDB & Crypto",
          metric: "12 models · AES-256-GCM",
          ioBoundary: "memberId keys + encrypted PII + blind indexes",
          constraint:
            "Reads live member details through an 8-second HTTP client without copying rows locally, and encrypts referrals, phones, and suppressions with 64-hex HMAC blind indexes.",
          sourceHint: "prisma/schema.prisma",
          sourceUrl:
            "https://github.com/hack4impact-calpoly/prfc-outreach/blob/main/prisma/schema.prisma",
        },
        {
          id: "messaging",
          stage: "Layer 03",
          title: "Brevo 300/Day Queue & Compliance",
          metric: "25/batch + daily cron",
          ioBoundary: "blast request -> sent + queued overflow rows",
          constraint:
            "Filters global EmailSuppression, attaches RFC 8058 unsubscribe headers, queues overflow past 300/day for 0 1 * * * UTC cron, and gates TCPA SMS behind a feature flag.",
          sourceHint: "docs/architecture.md",
          sourceUrl:
            "https://github.com/hack4impact-calpoly/prfc-outreach/blob/main/docs/architecture.md",
        },
        {
          id: "delivery",
          stage: "Layer 04",
          title: "Layered Team CI & Governance",
          metric: "MySQL CI · OWASP audited",
          ioBoundary: "PRs -> lint, tsc, build & MySQL test gates",
          constraint:
            "Co-led 6 developers, 3 designers, and 1 PM over nine months with unidirectional Pages → Actions → Services boundaries and 4 documented ADRs.",
          sourceHint: "docs/decisions/prisma-mysql.md",
          sourceUrl:
            "https://github.com/hack4impact-calpoly/prfc-outreach/blob/main/docs/decisions/prisma-mysql.md",
        },
      ],
    },
    evidence: {
      eyebrow: "Interactive Auth, Ownership & Queue Diagrams",
      assertionTitle:
        "303 redirect auth, split MariaDB ownership, and Brevo overflow queueing solved every legacy and budget limit",
      figureGuide:
        "Toggle 307 Broken vs 303 Fixed on the sequence diagram below to see why browsers dropped the session cookie on the live PHP handoff, then switch tabs for split data ownership and the 300/day blast flow.",
      cards: [
        {
          label: "Split Data Ownership",
          value: "12 Prisma models",
          baseline: "0 local tblowner PII copies",
          meaning:
            "Outreach tables join to the legacy PHP portal via memberId with per-request React cache().",
        },
        {
          label: "Application-Layer Crypto",
          value: "AES-256-GCM",
          baseline: "64-hex HMAC blind indexes",
          meaning:
            "Encrypts 6 stored PII columns while supporting exact phone_hash and email_hash lookups without decrypting.",
        },
        {
          label: "$0/mo Blast Queue",
          value: "300/day + cron",
          baseline: "3x Resend's 100/day cap",
          meaning:
            "Sends 25/batch via Brevo REST, persists overflow as status='queued', and drains next day at 01:00 UTC.",
        },
        {
          label: "Security & CI Gates",
          value: "OWASP Top 10",
          baseline: "Docker MySQL CI · 4 ADRs",
          meaning:
            "Passed live Burp Suite security review with four-stage lint, typecheck, build, and MySQL integration gates.",
        },
      ],
    },
    failureAudit: {
      eyebrow: "Live Cutover & Legacy Quirks",
      assertionTitle:
        "Live portal cutover broke mock-token assumptions, 307 cookies, and MariaDB 5.5 DDL all at once",
      deltaBadge: "307 → 303 auth & MariaDB 5.5 fix",
      stepLabels: ["Mock CI Passed", "Live Cutover Broke", "Shipped Fix"],
      whatLookedGreen:
        "Every local test and preview deployment passed cleanly against our mock PHP portal (which emitted pipe-delimited tokens) and modern Docker MySQL.",
      whatTheAuditCaught:
        "Cutting over to the live PHP portal exposed four production mismatches at once: base64-comma tokens, HTTP 200 responses wrapped in PHP HTML notices and trailing commas, browsers stripping SameSite=Lax cookies on Next.js's default 307 cross-site POST redirect, and MariaDB 5.5.62 rejecting DATETIME(3) and SSL.",
      howItWasFixed:
        "We delegated token validation to validatetoken, switched the callback redirect to 303 See Other so SameSite=Lax cookies survive cross-site login, added defensive PHP response sanitizing with an 8-second timeout, and deployed tested MariaDB 5.5 utf8mb4 TIMESTAMP DDL via @prisma/adapter-mariadb.",
      honestLimit:
        "Twilio SMS workflows (quiet hours, STOP webhook, four-year opt-out retention) stay behind SMS_ENABLED=false until the co-op's A2P 10DLC campaign registration finishes.",
    },
    takeHome: {
      assertionTitle:
        "Respecting the co-op's legacy MariaDB 5.5 host, PII split, and $0 email ceiling shipped software they can own",
      points: [
        "Adapting cleanly to legacy PHP and MariaDB 5.5.62 avoided forcing an unmaintainable PostgreSQL or portal rewrite on a nonprofit.",
        "303 federated auth, DAL session checks, AES-256-GCM blind indexes, and CAN-SPAM suppression cleared a live OWASP Top 10 audit.",
        "Co-leading 12 students over nine months with layered Next.js boundaries, Docker MySQL CI, and 4 ADRs kept delivery steady through handoff.",
      ],
      repoAccess: "public",
    },
    deckVisuals: {
      beforeAfter: {
        beforeLabel: "Legacy Portal + Siloed Tool",
        beforeValue: "No unified outreach",
        beforeNote: "PHP and MariaDB 5.5 portal could not be rewritten on a $0 budget",
        afterLabel: "PRFC Outreach Platform",
        afterValue: "400 owners · $0/mo email",
        afterNote: "Federated 303 login, zero duplicated PII, and OWASP Top 10 audited",
      },
      whiteboardNodes: [
        { step: "01", title: "Federated 303 Auth", anchor: "SameSite=Lax + DAL" },
        { step: "02", title: "Split MariaDB + Crypto", anchor: "AES-256-GCM" },
        { step: "03", title: "Overflow Email Queue", anchor: "300/day + cron" },
        { step: "04", title: "Layered Team Delivery", anchor: "12 students · 4 ADRs" },
      ],
      matrixColumns: ["Legacy Fit", "Monthly Cost", "PII & Compliance"],
      matrixRows: [
        {
          option: "PostgreSQL / MongoDB",
          status: "rejected",
          cells: [
            { verdict: "fail", label: "Mismatches MariaDB 5.5" },
            { verdict: "warn", label: "Extra DB to host" },
            { verdict: "fail", label: "Two-DB sync drift" },
          ],
        },
        {
          option: "SMTP / Resend Free",
          status: "baseline",
          cells: [
            { verdict: "fail", label: "Unreliable on Vercel" },
            { verdict: "warn", label: "100/day (4-day blast)" },
            { verdict: "warn", label: "Manual suppression" },
          ],
        },
        {
          option: "Redis PII Caching",
          status: "rejected",
          cells: [
            { verdict: "pass", label: "Fast reads" },
            { verdict: "warn", label: "Extra cache state" },
            { verdict: "fail", label: "Second PII surface" },
          ],
        },
        {
          option: "MariaDB Adapter + Brevo Queue",
          status: "chosen",
          cells: [
            { verdict: "pass", label: "Native MariaDB 5.5" },
            { verdict: "pass", label: "$0/mo (300/day + cron)" },
            { verdict: "pass", label: "0 local tblowner PII" },
          ],
        },
      ],
      auditSteps: [
        {
          label: "Mock CI Passed",
          stat: "Mock CI green",
          summary: "Mock portal tokens and modern Docker MySQL passed every local check.",
        },
        {
          label: "Live Cutover Broke",
          stat: "307 cookie drop",
          summary: "Live PHP portal dropped 307 cross-site cookies and MariaDB 5.5 rejected DATETIME(3).",
        },
        {
          label: "Shipped Fix",
          stat: "303 + MariaDB DDL",
          summary: "Switched to 303 See Other, validatetoken, @prisma/adapter-mariadb, and utf8mb4 DDL.",
        },
      ],
      takeawayTiles: [
        { stat: "$0 / mo", label: "400-Owner Blasts", caption: "Brevo 300/day free cap plus cron overflow queue" },
        { stat: "0 Copies", label: "Of Member PII", caption: "Split ownership with AES-256-GCM and HMAC blind indexes" },
        { stat: "12 People", label: "9-Month Delivery", caption: "Co-led 6 devs, 3 designers, and 1 PM through OWASP review" },
      ],
    },
  },
  {
    slug: "distributed-systems-ml-scaling",
    title: "Distributed Systems & ML Scaling Implementations",
    pillar: "Distributed Systems",
    oneLineSummary:
      "Implements threads, TinyFS, Go MapReduce, Paxos and Raft, and MPI SGD from scratch to trace where distributed ML clusters stall at scale.",
    headlineMetric: "7.99x steady compute at P=8 · barrier skew caught",
    metricMeaning:
      "Synchronous MPI SGD scaled 7.99× steady compute (6.53× wall) across 8 SDSC Expanse nodes and traced a 25% 'network overhead' timer to Rank 0 accuracy barrier skew.",
    stack: ["C", "MPI", "Go", "Paxos / Raft", "x86-64", "Linux / POSIX"],
    githubUrl: "https://github.com/kevinrutledge",
    keySourcePath: "content/notes/distributed-sgd-to-k8s-serving.md",
    cliCommand:
      "Private coursework per university policy (architecture walkthrough on this page)",
    featured: false,
    interactiveWidget: "systems-scaling",
    takeaway:
      "Distributed ML frameworks rely on four coordination layers that stay opaque until a run stalls — local threads and disk writes, task retry brokers, leader consensus, and gradient barriers. I built all four from scratch and traced a 25% 'network overhead' spike on 8 supercomputer nodes to Rank 0 barrier wait skew.",
    walkthrough: {
      label: "One 8-Rank Gradient Step on SDSC Expanse",
      sample:
        "100,000 samples, 10 features, 50 synchronous SGD iterations across P = 8 MPI ranks (0.51 loss, 97.9% accuracy)",
      steps: [
        "All 8 ranks finish steady-state gradient compute in 0.998 ms (7.99× speedup, only +1.2 μs over ideal linear scaling).",
        "On evaluation iterations, Rank 0 runs an accuracy pass while Ranks 1 through 7 block inside MPI_Allreduce.",
        "The naive collective timer bills that idle wait to communication (24.68%), dragging wall speedup down to 6.53×.",
      ],
      result:
        "Splitting step compute from barrier wait keeps teams from blaming interconnect bandwidth for straggler or evaluation skew.",
    },
    keyFormula: {
      label: "Strong-Scaling Wall-Time Decomposition",
      latex:
        "\\begin{aligned} S_{\\text{steady}}(P) &= \\frac{t_{\\text{step}}(1)}{t_{\\text{step}}(P)} = 7.99\\times \\\\[6pt] T_{\\text{wall}}(P) &= T_{\\text{compute}}(P) + T_{\\text{skew}}(P) + T_{\\text{allreduce}}(P) \\end{aligned}",
      attribution:
        "Separates steady-state gradient compute (0.998 ms/step at P = 8, just +1.2 μs over linear scaling) from Rank 0 evaluation barrier skew so teams do not blame interconnect bandwidth for straggler waits.",
      symbols: [
        "$P$ — MPI process (rank) count across SDSC Expanse ($P \\in \\{1, 2, 4, 8\\}$)",
        "$t_{\\text{step}}(P)$ — mean per-iteration compute time across steady iterations 5 to 45",
        "$T_{\\text{wall}}(P)$ — total wall time across 50 synchronous SGD iterations",
        "$T_{\\text{skew}}(P)$ — barrier idle time caused by startup (4.47 ms), tail skew (7.7 ms), and Rank 0 evaluation passes",
      ],
      derivation: {
        summary: "Show Expanse steady vs wall speedup decomposition",
        steps: [
          "Across iterations 5 to 45, per-step compute drops from 7.973 ms at $P = 1$ to 0.998 ms at $P = 8$, giving $S_{\\text{steady}}(8) = 7.973 / 0.998 = 7.99\\times$ (within $+1.2\\,\\mu\\text{s}$ of ideal $0.9966$ ms).",
          "Total wall time drops from 0.401 s to 0.061 s ($6.53\\times$), leaving a 1.46× gap that a naive collective timer bills as 24.68% communication overhead.",
          "Isolating Rank 0 accuracy checks, iteration 0 startup (4.47 ms), and tail skew (7.7 ms) accounts for the gap, mirroring how straggler workers appear as NCCL network stalls in PyTorch DDP.",
        ],
      },
    },
    technicalDetails: {
      summary: "Expanse Timings, Quorum Rules & Crash Check Parameters",
      items: [
        "SDSC Expanse synchronous MPI SGD (P = 1, 2, 4, 8): total wall runtime dropped from 0.401s to 0.061s (6.53×), steady compute (iters 5 to 45) dropped from 7.973 ms to 0.998 ms/step (7.99×), iteration 0 startup added 4.47 ms, and tail skew added 7.7 ms.",
        "Consensus layer: single-decree Paxos with 5/8 majority quorum, disjoint (seq, nodeID) proposals, and 100 to 500 ms backoff paired with Raft leader election (50 ms heartbeats, 150 to 300 ms randomized election timeouts).",
        "Broker and storage layers: Go MapReduce polls every 2.5s to reset tasks stalled past 5s with hot standby coordinator failover, while TinyFS uses 256-byte linked extents, prechecks free plus reclaimable blocks before unlinking, and checks four corruption classes on mount.",
      ],
    },
    whiteboard: {
      eyebrow: "Four-Layer Coordination Map",
      impactHeadline:
        "Scaled MPI SGD 7.99× across 8 supercomputer nodes and traced 'network lag' to Rank 0 barrier skew",
      scopeSummary:
        "SDSC Expanse 7.99× steady / 6.53× wall · 5/8 Paxos quorum · 5s MapReduce retry · crash checked TinyFS",
      situation:
        "Distributed ML training and serving platforms (PyTorch DDP, Ray, Kubernetes and etcd, and checkpoint stores) rely on four nested coordination layers that stay hidden until a job hangs or corrupts state.",
      complication:
        "High-level frameworks blur where throughput drops, because naive collective timers bill straggler wait to network latency, unreported worker crashes hang batch jobs, split-brain breaks leadership, and writes when the disk fills leave half-written disk chains.",
      coreQuestion:
        "How do you keep scaling efficiency and state safety intact across concurrency, RPC brokers, quorum consensus, and disk storage when nodes crash or skew?",
      scaleOrScope: "4 systems built from scratch · SDSC Expanse P = 1–8 · 8-node Paxos/Raft",
      constraints: [
        "Write every x86-64 register swap, RPC timeout sweeper, quorum rule, and MPI timing pass from scratch with zero external distributed frameworks.",
        "Keep mathematical convergence identical across P = 1, 2, 4, and 8 processes (0.51 loss and 97.9% accuracy) with zero stale gradients.",
        "Keep private university coursework source off GitHub per professor policy while sharing aggregate SDSC Expanse timings and protocol mechanics interactively.",
      ],
    },
    tradeoffs: {
      eyebrow: "Coordination & Scaling Tradeoffs",
      assertionTitle:
        "Explicit barriers, quorums, timeout sweepers, and atomic prechecks trade small fixed overhead for deterministic recovery",
      options: [
        {
          name: "Async Parameter Server (Stale Gradients)",
          status: "rejected",
          mechanism:
            "Let workers push and pull parameters asynchronously without a collective barrier.",
          upside:
            "Avoids waiting on slow ranks at the end of each step.",
          costOrRisk:
            "Funnels traffic through server bottlenecks and introduces stale gradients that oscillate or degrade convergence.",
        },
        {
          name: "Static Primary / Unchecked Retries",
          status: "baseline",
          mechanism:
            "Assign one fixed coordinator or leader with no timeout sweeper, quorum adoption, or atomic prechecks.",
          upside:
            "Minimal protocol traffic on the happy path.",
          costOrRisk:
            "A single crash halts the job, deterministic retries livelock dueling proposers, and writes when the disk fills corrupt disk chains.",
        },
        {
          name: "Single-Node Local MPI Oversubscription",
          status: "rejected",
          mechanism:
            "Run 8 MPI ranks on one contended laptop host without a cluster interconnect.",
          upside:
            "Zero cluster queue wait during development.",
          costOrRisk:
            "Context-switch and collective overhead exceed 80% at P = 8 (slower than P = 1), compared to 24.68% wait plus comm on SDSC Expanse.",
        },
        {
          name: "Synchronous Allreduce + Quorum + Failover",
          status: "chosen",
          mechanism:
            "MPI_Allreduce(SUM) on Expanse, 5/8 Paxos plus Raft election, Go MapReduce 5s sweeper with hot standby coordinator, and TinyFS atomic prechecks.",
          upside:
            "Delivers identical ML convergence (7.99x steady and 6.53x wall speedup), automatic split-vote and crash recovery, and mount-time corruption checks.",
          costOrRisk:
            "Pays two-RTT Paxos messages, 150-300 ms election failover, duplicate work on slow-worker retries, and barrier sensitivity to rank skew.",
        },
      ],
      verdict:
        "Making barriers, quorums, sweepers, and atomic writes explicit prevents state corruption and pinpoints where cluster scaling stalls.",
    },
    architecture: {
      eyebrow: "Bottom-Up Systems Stack",
      assertionTitle:
        "Tracing x86-64 threads, MapReduce failover, Paxos/Raft consensus, and Expanse MPI directly to ML infrastructure",
      layout: "portfolio",
      layers: [
        {
          id: "lwp-tinyfs",
          stage: "Boundary 01",
          title: "LWP Threads & TinyFS",
          metric: "256B blocks · atomic write",
          ioBoundary: "register context + linked disk extents",
          constraint:
            "Allocates mmap page-aligned stacks with x86-64 context switches, while TinyFS prechecks free plus reclaimable blocks and rejects four corruption classes on mount.",
          sourceHint: "Private coursework (C / x86-64)",
        },
        {
          id: "mapreduce",
          stage: "Boundary 02",
          title: "Go MapReduce Broker",
          metric: "5s timeout · standby promo",
          ioBoundary: "RPC task queue -> Map -> hash % R -> Reduce",
          constraint:
            "In-memory RPC coordinator and worker pool running a 2.5s sweeper to reset tasks stalled past 5s back to idle, plus hot-standby backup coordinator failover.",
          sourceHint: "Private coursework (Go RPC)",
        },
        {
          id: "consensus",
          stage: "Boundary 03",
          title: "Paxos Quorum & Raft Election",
          metric: "5/8 quorum · 150-300ms",
          ioBoundary: "Prepare/Promise + Accept / heartbeats",
          constraint:
            "Single-decree Paxos with disjoint (seq, nodeID) proposals and 100-500 ms backoff paired with Raft leader election (50 ms heartbeats, monotonic terms).",
          sourceHint: "Private coursework (Go / Consensus)",
        },
        {
          id: "mpi-sgd",
          stage: "Boundary 04",
          title: "MPI Distributed SGD (Expanse)",
          metric: "6.53x wall · 7.99x steady",
          ioBoundary: "100k samples -> MPI_Allreduce(SUM) gradients",
          constraint:
            "Data-parallel logistic regression across P = 1–8 nodes achieving identical 0.51 loss and 97.9% accuracy while separating compute from barrier wait.",
          sourceHint: "SDSC Expanse benchmark (C / OpenMPI)",
        },
      ],
    },
    evidence: {
      eyebrow: "SDSC Expanse Scaling Telemetry & 4-Boundary Map",
      assertionTitle:
        "Steady compute scaled 7.99× at P = 8 while profiling exposed Rank 0 barrier skew inside the 24.68% collective timer",
      figureGuide:
        "Compare steady compute vs wall speedup on the first tab, switch to Compute vs Barrier Wait to isolate Rank 0 skew, and open the 4-Boundary Fault Map to trace each primitive to PyTorch DDP, Ray, etcd, and checkpoint storage.",
      cards: [
        {
          label: "Steady Compute Speedup (P = 8)",
          value: "7.99x",
          baseline: "7.973 ms → 0.998 ms/step",
          meaning:
            "Only +1.2 μs/step over ideal linear division across iterations 5 to 45 on SDSC Expanse.",
        },
        {
          label: "Total Wall Speedup (P = 8)",
          value: "6.53×",
          baseline: "0.401s → 0.061s total",
          meaning:
            "The gap below 7.99× came from iteration 0 startup (4.47 ms), tail skew (7.7 ms), and Rank 0 accuracy barrier waits.",
        },
        {
          label: "Interconnect vs Local Contention",
          value: "24.68% vs >80%",
          baseline: "Expanse vs local P = 8",
          meaning:
            "Dedicated cluster interconnect scaled cleanly while single-node oversubscription ran slower than P = 1.",
        },
        {
          label: "Fault & Quorum Parameters",
          value: "5/8 · 5s · 4 fsck",
          baseline: "Paxos · MapReduce · TinyFS",
          meaning:
            "5/8 majority quorum safety, 5s stalled-worker reassignment plus standby failover, and four mount-time corruption checks.",
        },
      ],
    },
    failureAudit: {
      eyebrow: "Profiling the Collective Timer",
      assertionTitle:
        "Splitting steady step time from collective wait traced 24.68% 'comm overhead' to Rank 0 barrier skew",
      deltaBadge: "6.53x wall vs 7.99x steady compute",
      stepLabels: ["Naive Timer", "Profile Caught", "Diagnostic Fix"],
      whatLookedGreen:
        "On SDSC Expanse, synchronous MPI SGD converged to identical 0.51 loss and 97.9% accuracy from P = 1 to P = 8 with 6.53x wall speedup, while the collective timer blamed 24.68% of runtime on MPI_Allreduce.",
      whatTheAuditCaught:
        "Separating steady compute (iterations 5 to 45) from total collective time showed compute scaled 7.99× (just +1.2 μs over ideal). The 'communication' timer was actually counting worker ranks idling inside the barrier while Rank 0 ran periodic accuracy passes, plus 4.47 ms startup and 7.7 ms tail skew.",
      howItWasFixed:
        "I separated steady-step compute from barrier wait and startup or tail intervals in steady_speedup.py before attributing slowdowns to interconnect bandwidth, matching how NCCL stragglers appear as network bottlenecks in PyTorch DDP.",
      honestLimit:
        "These benchmarks cover up to 8 processes on a 100,000-sample convex logistic regression workload rather than multi-node GPU transformer allreduce, and university policy keeps the raw coursework source repositories private.",
    },
    takeHome: {
      assertionTitle:
        "Building threads, brokers, consensus, and MPI collectives from scratch maps directly to debugging ML clusters",
      points: [
        "Decomposing Expanse timings separated 7.99× steady compute scaling from Rank 0 barrier wait skew before blaming the interconnect.",
        "Explicit 5/8 Paxos quorums, 150 to 300 ms Raft timeouts, 5s MapReduce sweepers, and atomic TinyFS prechecks contain partial failures cleanly.",
        "Every layer maps directly onto NCCL barriers, Kubernetes/etcd consensus, Ray/Spark worker retries, and atomic model checkpointing.",
      ],
      repoAccess: "private-coursework",
      privateNotePath: "/notes/distributed-sgd-to-k8s-serving/",
      privateAccessNote:
        "University coursework repositories stay private per professor policy, so aggregate SDSC Expanse timings, protocol parameters, and failure boundaries are interactive here.",
    },
    deckVisuals: {
      beforeAfter: {
        beforeLabel: "Naive MPI Timing & Local Runs",
        beforeValue: ">80% local overhead",
        beforeNote: "Even on Expanse, naive timers blamed 25% of runtime on network lag",
        afterLabel: "Profiled 4-Boundary Stack",
        afterValue: "8.0x steady speedup",
        afterNote: "Traced 25% timer to Rank 0 barrier skew and mapped four failure layers",
      },
      whiteboardNodes: [
        { step: "01", title: "LWP & TinyFS", anchor: "Atomic disk check" },
        { step: "02", title: "Go MapReduce", anchor: "5s retry + standby" },
        { step: "03", title: "Paxos + Raft Election", anchor: "5/8 quorum" },
        { step: "04", title: "Expanse MPI SGD", anchor: "8.0x steady (P=8)" },
      ],
      matrixColumns: ["Throughput / Scale", "Fault Safety", "Tradeoff Accepted"],
      matrixRows: [
        {
          option: "Async Parameter Server",
          status: "rejected",
          cells: [
            { verdict: "warn", label: "Server bottleneck" },
            { verdict: "fail", label: "Stale gradient drift" },
            { verdict: "fail", label: "Convergence loss" },
          ],
        },
        {
          option: "Static Primary / No Sweeper",
          status: "baseline",
          cells: [
            { verdict: "pass", label: "Low happy-path msgs" },
            { verdict: "fail", label: "Single-node halt" },
            { verdict: "fail", label: "Unreported disk/job loss" },
          ],
        },
        {
          option: "Single-Node Local MPI",
          status: "rejected",
          cells: [
            { verdict: "fail", label: ">80% overhead (P=8)" },
            { verdict: "pass", label: "Exact gradients" },
            { verdict: "fail", label: "Slower than P = 1" },
          ],
        },
        {
          option: "Sync Allreduce + Quorum + Failover",
          status: "chosen",
          cells: [
            { verdict: "pass", label: "8.0x steady / 6.5x wall" },
            { verdict: "pass", label: "5/8 quorum + 5s retry" },
            { verdict: "warn", label: "Barrier skew sensitivity" },
          ],
        },
      ],
      auditSteps: [
        {
          label: "Naive Timer",
          stat: "6.5x wall speedup",
          summary: "Expanse SGD converged identically across P = 1–8 with 25% reported comm time.",
        },
        {
          label: "Profile Caught",
          stat: "8.0x steady compute",
          summary: "Worker ranks were idling in the barrier while Rank 0 ran accuracy checks.",
        },
        {
          label: "Diagnostic Fix",
          stat: "+1.2 μs vs ideal",
          summary: "Isolated steady step from barrier wait, mirroring NCCL straggler debugging.",
        },
      ],
      takeawayTiles: [
        { stat: "8.0×", label: "Steady Compute (P=8)", caption: "Separated interconnect cost from Rank 0 barrier skew" },
        { stat: "4 Layers", label: "Built From Scratch", caption: "LWP/TinyFS, Go MapReduce, Paxos + Raft, and Expanse MPI" },
        { stat: "Direct", label: "ML Cluster Transfer", caption: "Maps straight to NCCL barriers, etcd quorum, and Ray failover" },
      ],
    },
  },
];

export const ALL_PROJECTS: readonly ProjectCaseStudy[] = RAW_CASE_STUDIES.map(
  (study) => ProjectCaseStudySchema.parse(study),
);

export const FEATURED_PROJECTS: readonly ProjectCaseStudy[] = ALL_PROJECTS.filter(
  (project) => project.featured,
);

export function getProjectBySlug(slug: string): ProjectCaseStudy | undefined {
  return ALL_PROJECTS.find((project) => project.slug === slug);
}
