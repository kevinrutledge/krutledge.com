---
title: "Why Punctuation Bans Miss Flat Prose and How Tagmeme Scores Structure"
takeaway: "Deleting em dashes fools simple style checkers while leaving stiff phrasing intact, so tagmeme scores sentence structure and punctuation separately in 4.1 ms."
kind: "writing"
category: "NLP & Tooling"
publishedAt: "2026-04-14"
readingMinutes: 3
repoUrl: "https://github.com/kevinrutledge/tagmeme"
---

When I started checking drafts against a banned punctuation list, I kept hitting the same cheat. Delete every em dash and semicolon from a stiff paragraph and the checker turns green, even though the paragraph still reads like an abstract noun chain built from identical 16-word sentences.

I built [tagmeme](/projects/tagmeme/) to measure prose structure mathematically with zero LLM calls. Using a spaCy parse, the Python engine splits 14 deterministic features into two explicit banks so cosmetic punctuation edits can never mask flat syntax.

:::diagram[tagmeme-dual-bank]

| Feature Bank | Count | What It Measures |
| --- | ---: | --- |
| Structural prose | 9 | Sentence-length mean and SD, paragraph length, clause density, dependency depth, subject-opening ratio, logical connectives, nominalizations, and concrete referents |
| Surface punctuation | 5 | Em dashes, semicolons, mid-sentence colons, expletive openers, and trailing relative clauses |

## Projecting Drafts Onto a Directional Contrast Axis

Given a target corpus mean $\mu_t$ and a contrast corpus mean $\mu_c$ standardized by pooled standard deviations $\sigma_p$, tagmeme standardizes each of the $n = 14$ features into $z$-scores and computes Burrows's Delta ($L_1$ distance) and Cosine Delta:

$$
\begin{aligned}
z_i(x) &= \frac{x_i - \mu_{p,i}}{\sigma_{p,i}} \\[6pt]
D_B(x) &= \frac{1}{n} \sum_{i=1}^{n} \left| z_i(x) - z_i(\mu_t) \right| \\[6pt]
D_C(x) &= 1 - \frac{z(x) \cdot z(\mu_t)}{\|z(x)\|_2 \, \|z(\mu_t)\|_2}
\end{aligned}
$$

Distance to the target alone cannot tell whether a draft drifted toward the contrast style or overshot past the target. Projecting $z(x)$ onto the unit direction between both corpora maps every draft onto one directional scale:

$$
\begin{aligned}
u &= \frac{z(\mu_t) - z(\mu_c)}{\|z(\mu_t) - z(\mu_c)\|_2} \\[8pt]
\mathrm{axis}(x) &= \frac{(z(x) - z(\mu_c)) \cdot u}{\|z(\mu_t) - z(\mu_c)\|_2}
\end{aligned}
$$

On this scale, **0.0** sits at the contrast centroid and **1.0** sits at the target centroid. On the bundled technical profile, held-out target prose scores **+0.82** while held-out contrast prose scores **-0.07** (**1.00 held-out AUROC**).

:::derivation[Derivation: Normalization & Surface-Only Referee Gate]
1. Shifting by $z(\mu_c)$ sets $\mathrm{axis}(\mu_c) = 0$, and dividing by $\|z(\mu_t) - z(\mu_c)\|_2$ fixes $\mathrm{axis}(\mu_t) = 1$ regardless of feature dimensionality.
2. When comparing a revision $x'$ against an earlier draft $x$, tagmeme computes weighted distance moving away from the target separately on the 9 structural features ($d_{\text{struct}}$) and 5 punctuation features ($d_{\text{surf}}$).
3. The `surface_only` rule fires when punctuation distance drops sharply without structural movement:

$$
\begin{aligned}
\Delta d_{\text{surf}} &\ge 0.25 \\[4pt]
\Delta d_{\text{struct}} &< 0.10
\end{aligned}
$$
:::

## Catching Surface-Only Rewrites Deterministically

When comparing a revision against a prior draft, tagmeme tracks the weighted distance moving away from the target across the structural and surface banks separately. If surface distance falls by at least 0.25 while structural distance moves by less than 0.10 and structural deviations remain, the scorer fires a `surface_only` warning with exact before and after numbers.

| Revision Stage | Sample Phrasing | Axis Position | Referee Outcome |
| --- | --- | ---: | --- |
| Original stiff draft | *"The optimization of throughput — furthermore, the facilitation of caching — remains critical."* | -0.07 | Structural and surface deviations flagged |
| Surface-only edit | *"The optimization of throughput and the facilitation of caching remain critical."* | +0.14 | `surface_only` triggered (punctuation dropped, structure stalled) |
| Structural rewrite | *"We added a bounded LRU cache because repeated lookups stalled the worker pool."* | +0.82 | Clean alignment, zero warnings |

The live browser port below runs 11 of the 14 features deterministically in TypeScript — the Python and spaCy MCP server adds the 3 dependency parse features — so selecting **Surface-only edit** drops the draft straight onto the upper-left trap.

:::widget[tagmeme]

## Implementation Limits and Tooling Hygiene

Running the full Python scorer warms to **4.1 ms per draft** locally and exposes strict read-only stdio MCP tools with path-traversal guards. During verification, SciPy's `ttest_ind` raised catastrophic cancellation warnings on near-zero variance punctuation columns, so implementing Welch-Satterthwaite directly with an explicit variance floor kept the suite clean under `pytest -W error`. Separating punctuation from syntax makes style scoring a deterministic diagnostic you can run on every edit rather than an easily gamed checklist.
