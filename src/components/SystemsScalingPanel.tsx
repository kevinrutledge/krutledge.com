"use client";

import { useCallback, useState } from "react";
import type * as echarts from "echarts";
import { buildSystemsScalingOption, type ChartPalette } from "@/lib/charts";
import { EChartCanvas } from "./EChartCanvas";

interface SystemsScalingPanelProps {
  mode?: "full" | "deck" | "article";
}

const FAULT_BOUNDARIES = [
  {
    id: "mpi",
    label: "MPI Barrier Skew",
    mechanism: "Synchronous MPI_Allreduce(SUM) · SDSC Expanse P = 1–8",
    fault:
      "Rank 0 runs periodic accuracy evaluation while ranks 1–7 block inside MPI_Allreduce, inflating reported communication overhead to 24.68%.",
    mitigation:
      "Isolate steady compute (iters 5 to 45, 7.99x speedup and +1.2 μs over ideal) from barrier wait and startup or tail skew before tuning the interconnect.",
    mlEquivalent: "PyTorch DDP / NCCL straggler stalls appearing as network bottlenecks",
  },
  {
    id: "consensus",
    label: "Paxos + Raft Quorum",
    mechanism: "Single-Decree Paxos (5/8 majority) + Raft Leader Election",
    fault:
      "Dueling proposers livelock under deterministic retries, and fixed election timers loop split votes when a leader dies.",
    mitigation:
      "Disjoint (seq, nodeID) proposals with 100-500 ms backoff adopt the highest prior accepted value, while Raft pairs 50 ms heartbeats with 150-300 ms randomized timeouts.",
    mlEquivalent: "Kubernetes / etcd control-plane leader election and split-brain protection",
  },
  {
    id: "mapreduce",
    label: "MapReduce Failover",
    mechanism: "Go RPC Coordinator/Worker Broker + Hot-Standby Coordinator",
    fault:
      "Worker process exits mid-shard without reporting or primary coordinator dies before the Map → hash % R → Reduce barrier completes.",
    mitigation:
      "A background sweeper polls every 2.5s and resets tasks stalled past 5s back to idle for reassignment, while a hot-standby coordinator promotes itself on primary loss.",
    mlEquivalent: "Ray / Spark stateless worker retry and head-node failover under spot loss",
  },
  {
    id: "storage",
    label: "TinyFS & LWP Safety",
    mechanism: "x86-64 mmap LWP Threads + 256B Linked-Extent TinyFS",
    fault:
      "An out-of-space write leaves half-written extent chains, while bad magic, loops, or double-claimed blocks corrupt mounted disks.",
    mitigation:
      "Atomic writeFile pre-checks free plus reclaimable blocks before unlinking old chains, and mount-time fsck walks every block to reject four corruption classes.",
    mlEquivalent: "Atomic model checkpoint commits and weight integrity verification on mount",
  },
] as const;

export function SystemsScalingPanel({ mode = "full" }: SystemsScalingPanelProps) {
  const [activeTab, setActiveTab] = useState<"speedup" | "breakdown" | "whiteboard">("speedup");
  const [boundaryId, setBoundaryId] = useState<(typeof FAULT_BOUNDARIES)[number]["id"]>("mpi");

  const buildSpeedup = useCallback(
    (palette: ChartPalette): echarts.EChartsCoreOption => buildSystemsScalingOption(palette, "speedup"),
    [],
  );

  const buildBreakdown = useCallback(
    (palette: ChartPalette): echarts.EChartsCoreOption => buildSystemsScalingOption(palette, "breakdown"),
    [],
  );

  const selectedBoundary =
    FAULT_BOUNDARIES.find((item) => item.id === boundaryId) ?? FAULT_BOUNDARIES[0];
  const isDeck = mode === "deck";
  const chartHeight = mode === "article" ? 310 : isDeck ? 250 : 290;

  return (
    <div className={`rounded-xl border border-[var(--border)] bg-[var(--surface)] ${isDeck ? "p-4" : "p-4 sm:p-6"}`}>
      <div className={`${isDeck ? "mb-4" : "mb-5"} flex flex-wrap items-center justify-between gap-3`}>
        <div className="inline-flex max-w-full flex-wrap gap-1 rounded-lg bg-[var(--control-track)] p-1">
          {(
            [
              { id: "speedup", label: "Expanse Speedup (7.99x)" },
              { id: "breakdown", label: "Compute vs Barrier Wait" },
              { id: "whiteboard", label: "4-Boundary Fault Map" },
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
          Expanse 24.68% wait vs &gt;80% local oversubscription
        </span>
      </div>

      {activeTab === "speedup" && (
        <div>
          <EChartCanvas
            buildOption={buildSpeedup}
            height={chartHeight}
            minWidth={420}
            ariaLabel="Line chart comparing ideal linear speedup, 7.99x steady-state compute speedup, and 6.53x end-to-end wall speedup across 1 to 8 MPI processes on SDSC Expanse"
          />
          {!isDeck && (
            <p className="mt-4 max-w-[65ch] border-t border-[var(--border)] pt-3 text-sm leading-relaxed text-[var(--ink-muted)]">
              <strong className="text-[var(--ink)]">Method:</strong> Synchronous MPI logistic
              regression (100,000 samples, 10 features, 50 iterations) on SDSC Expanse. All four runs
              converged to identical 0.51 loss and 97.9% accuracy, while steady step time (iters 5 to
              45) scaled 7.99x from 7.973 ms down to 0.998 ms.
            </p>
          )}
        </div>
      )}

      {activeTab === "breakdown" && (
        <div>
          <EChartCanvas
            buildOption={buildBreakdown}
            height={chartHeight}
            minWidth={460}
            ariaLabel="Stacked bar chart of compute milliseconds versus MPI_Allreduce and barrier wait milliseconds from P=1 to P=8 on SDSC Expanse"
          />
          {!isDeck && (
            <p className="mt-4 max-w-[65ch] border-t border-[var(--border)] pt-3 text-sm leading-relaxed text-[var(--ink-muted)]">
              <strong className="text-[var(--ink)]">Note:</strong> At P = 8, total runtime drops from
              401.4 ms to 61.5 ms (6.53x wall). Most of the 15.2 ms allreduce timer (24.68%) reflects
              barrier wait skew during rank-0 accuracy passes plus 4.47 ms startup and 7.7 ms tail.
            </p>
          )}
        </div>
      )}

      {activeTab === "whiteboard" && (
        <div className="space-y-5">
          <div className="grid gap-1.5 rounded-lg bg-[var(--control-track)] p-1 sm:grid-cols-2 lg:grid-cols-4">
            {FAULT_BOUNDARIES.map((item) => {
              const selected = item.id === selectedBoundary.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setBoundaryId(item.id)}
                  className={`rounded-md px-3 py-2 text-left font-mono text-xs font-semibold transition-colors ${
                    selected
                      ? "bg-[var(--surface)] text-[var(--ink)]"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  }`}
                  style={{
                    boxShadow: selected ? "inset 0 0 0 1px var(--border-strong)" : "none",
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="border-t-2 border-[var(--danger)] pt-3.5">
              <p className="font-mono text-xs font-semibold uppercase text-[var(--danger)]">
                Failure Injected
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink)]">
                {selectedBoundary.fault}
              </p>
            </div>
            <div className="border-t-2 border-[var(--positive)] pt-3.5">
              <p className="font-mono text-xs font-semibold uppercase text-[var(--positive)]">
                Protocol Mitigation
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink)]">
                {selectedBoundary.mitigation}
              </p>
            </div>
            <div className="border-t-2 border-[var(--accent)] pt-3.5">
              <p className="font-mono text-xs font-semibold uppercase text-[var(--accent)]">
                Production ML Equivalent
              </p>
              <p className="mt-2 text-sm font-medium leading-relaxed text-[var(--ink)]">
                {selectedBoundary.mlEquivalent}
              </p>
              <p className="mt-2 font-mono text-xs text-[var(--ink-muted)]">
                {selectedBoundary.mechanism}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
