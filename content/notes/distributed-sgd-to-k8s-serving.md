---
title: "MPI Barriers to Kubernetes Rollbacks and Where Distributed Failures Repeat"
takeaway: "Building MPI training, Raft, MapReduce, and a small filesystem from scratch showed how the same barrier waits, worker timeouts, and partial restarts break ML clusters."
kind: "notes"
category: "Distributed Systems"
publishedAt: "2026-04-16"
readingMinutes: 2
---

While building [synchronous MPI distributed SGD, Paxos and Raft, Go MapReduce, and TinyFS](/projects/distributed-systems-ml-scaling/) from scratch, I kept running into the exact failure modes that later showed up when training and serving ML models. Three patterns repeated across both worlds.

## Barrier Wait Skew Appearing as Network Latency

On SDSC Expanse, synchronous data-parallel SGD over MPI scaled steady-state compute **7.99×** across $P = 8$ processes — **8.0 ms down to 1.0 ms** per step — with identical convergence (0.51 loss and 97.9% accuracy). Yet the naive `MPI_Allreduce` timer reported about **25% communication overhead** and **6.53× wall speedup**:

$$
\begin{aligned}
S_{\text{steady}}(P) &= \frac{t_{\text{step}}(1)}{t_{\text{step}}(P)} = 7.99\times \\[6pt]
T_{\text{wall}}(P) &= T_{\text{compute}}(P) + T_{\text{barrier skew}}(P) + T_{\text{allreduce}}(P)
\end{aligned}
$$

:::derivation[Derivation: Separating Compute Scaling from Barrier Wait]
1. Measure per-step gradient compute $t_{\text{step}}(P)$ over steady iterations 5 through 45, excluding process startup and Rank 0 evaluation passes.
2. At $P = 8$, $t_{\text{step}}(8) = 0.998\text{ ms}$ against $t_{\text{step}}(1) = 7.973\text{ ms}$ (+1.2 μs over ideal $7.973 / 8 = 0.997\text{ ms}$), giving $S_{\text{steady}}(8) = 7.99\times$.
3. Because Ranks 1–7 block inside `MPI_Allreduce` while Rank 0 evaluates accuracy, total wall time drops from $0.401\text{ s}$ to $0.061\text{ s}$ ($S_{\text{wall}}(8) = 6.53\times$), and naive collective timers charge that idle wait to communication.
:::

:::diagram[mpi-barrier-skew]

Splitting steady compute from collective wait showed that worker ranks 1 through 7 were simply idling inside `MPI_Allreduce` while Rank 0 ran periodic accuracy passes. Inspecting the Expanse scaling and breakdown curves below shows why profiling step compute separately from barrier wait keeps teams from blaming interconnect bandwidth for straggler or evaluation skew.

:::widget[systems-scaling]

## Partial State Resumption and Unreported Worker Stalls

Resuming a distributed job or storage write only works when every piece of coupled state moves atomically. When MLX QLoRA training resumed from a saved checkpoint in [job-posting-classifier](/projects/job-posting-classifier/) without restoring Adam optimizer moments, dev loss **jumped 4×** on the next step (`0.015` to `0.062`). The same recovery rule showed up across the storage and broker layers I built from scratch.

| System | Unprotected Failure Cut | Recovery Invariant |
| --- | --- | --- |
| MLX QLoRA training | Reloaded adapter weights without Adam optimizer moments | Restore full optimizer state alongside weights so loss stays flat across resumes |
| Go MapReduce broker | Worker hangs mid-shard without reporting or primary coordinator dies | 2.5s sweeper resets tasks stalled past 5s and hot-standby coordinator promotes on primary loss |
| TinyFS disk image | Write fails when the disk fills mid-chain | Precheck free plus reclaimable blocks before unlinking old extents and verify four invariants on mount |

## Rehearsing Graceful Drains Before Shipping Model Weights

When I deployed the fp32 ONNX classifier behind FastAPI on Kubernetes, rolling updates stayed clean under load only after adding readiness probes and a `preStop: sleep 5` hook so `kube-proxy` could remove exiting pods before sockets closed.

:::diagram[k8s-prestop-drain]

Rehearsing the five-second rollback path under `k6` load before trusting new weights made serving rollbacks routine pointer switches. Across cluster training, consensus, and online inference, most production failures happen at barriers, crash boundaries, and handoffs rather than in the core math.
