---
title: "A Monotonicity Probe Caught Teacher Mislabels That 0.955 F1 Hid"
takeaway: "Plotting predicted eligibility against required years turned up a surprise spike between 9 and 12 years and traced it to two bad labels from the teacher model."
kind: "writing"
category: "ML Evaluation"
publishedAt: "2026-04-12"
readingMinutes: 3
repoUrl: "https://github.com/kevinrutledge/job-posting-classifier"
---

At **0.955 test F1** and **0.950 future temporal F1**, my [job-posting seniority classifier](/projects/job-posting-classifier/) looked ready to ship. The local fp32 ModernBERT ONNX encoder beat a tuned TF-IDF baseline by roughly 6 F1 points across both splits and handled four out of five full-time postings below a 1% error ceiling.

:::diagram[classifier-3way-cascade]

Those scores showed that the encoder generalized across future postings, yet they said nothing about whether its decision boundary obeyed basic domain sense. A posting asking for 12 years of experience should never look more junior than an otherwise identical posting asking for 9 years, so I wanted a fast way to inspect the learned shape of the boundary before trusting the teacher labels it trained on.

## Fitting an Interpretable Policy Probe Beside the Encoder

Instead of guessing from random false positives, I fit a regularized logistic model (`baselines.policy_logistic`) combining a cubic B-spline over required years of experience $y$ with indicator features $f_{\text{body}}(x)$ for body text signals:

$$
\begin{aligned}
\operatorname{logit} P(\text{in-reach} \mid x) &= \beta_0 + \sum_{k=1}^{K} \beta_k B_k(y) + \gamma^\top f_{\text{body}}(x) \\[6pt]
\Delta_{9 \to 12} &= \hat{\eta}(12) - \hat{\eta}(9)
\end{aligned}
$$

Here $B_k(y)$ are cubic B-spline basis functions, $\hat{\eta}(y)$ is the fitted partial log-odds curve at $y$ required years, and $\Delta_{9 \to 12} > 0$ flags a monotonicity break where higher experience looks more junior. That probe reached **0.901 test F1** and **0.917 temporal F1** on its own, which kept it close enough to the served encoder to act as a reliable boundary audit.

:::derivation[Derivation: Bootstrap Monotonicity Check]
1. Fit the logistic probe without monotonicity constraints so any label-induced reversal in the upper tail remains visible rather than smoothed away.
2. Draw 1,000 bootstrap resamples grouped by posting cluster and evaluate $\Delta_{9 \to 12}$ on each resample.
3. The bootstrap median is $\Delta = +0.87$ log odds with a 95% confidence interval of [0.30, 1.57], clearing zero and pointing directly to the training tail at 11 to 15 years.
:::

| Benchmark or Feature | Measured Value | Scope or Interpretation |
| --- | --- | --- |
| Served fp32 ModernBERT (Test) | 0.955 F1 ([0.934, 0.973]) | $n = 286$ hard rows, +0.064 over TF-IDF (McNemar $p < 10^{-6}$) |
| Served fp32 ModernBERT (Future) | 0.950 F1 ([0.941, 0.958]) | $n = 1,968$ future hard rows, +0.062 over TF-IDF |
| 5 to 6 required years | -1.23 log-odds median | Steepest boundary cliff in predicted positive probability (-1.25 spline delta) |
| Senior body terms / MS or PhD | 0.20× / 0.40× odds | Cuts positive odds fivefold and 2.5× relative to neutral body text |
| Explicit new-grad signal | 4.06× odds | Raises positive odds fourfold |
| 9 to 12 required years | +0.87 log-odds median | Unexpected upward monotonicity break (+0.89 spline delta) |

## Tracing the 9 to 12 Year Uptick to Teacher Label Noise

Between 9 and 12 required years, the fitted spline bent upward by a bootstrap median of $\Delta = +0.87$ log odds (95% CI [0.30, 1.57]). Moving the years slider across the live curve below exposes both the clean 5 to 6 year policy drop and that shaded 9 to 12 year reversal directly.

:::widget[classifier]

Pulling the sparse upper tail of the training split turned up **2 of 35 postings** stating 11 to 15 years of experience that Claude Haiku had labeled positive because generic role titles collided with senior body requirements. Because only 35 rows sat in that tail, two corrupted labels pulled the upper spline knot sharply upward while leaving overall F1 across the 286-row test split untouched.

## Why Shape Probes Catch What Spot-Checking Misses

Spot-checking random misclassifications works when errors spread evenly across the dataset, but label errors in distilled pipelines cluster on sparse slices like extreme experience floors or internships — where local error jumped to 12.5% against 3.45% on full-time rows, prompting the cascade to defer 100% of internships to Haiku. Pairing a high-capacity served encoder with a low-dimensional monotonic probe surfaces tail label corruption as a visible curve reversal before bad labels enter production weights.
