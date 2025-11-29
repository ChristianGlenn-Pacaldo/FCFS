"use client";

import { useMemo, useState } from "react";

// Types
interface ProcessInput {
  pid: string;
  arrival: number; // arrival time
  burst: number; // burst time
}

interface ScheduledProcess extends ProcessInput {
  idx: number; // original input order index
  start: number;
  finish: number;
  waiting: number; // start - arrival
  turnaround: number; // finish - arrival
}

// Result shapes for FCFS computation
type FCFSResult = {
  schedule: ScheduledProcess[];
  avgWaiting: number;
  avgTurnaround: number;
  totalTime: number;
};

type FCFSResultError = { error: string };

export default function Home() {
  const [rows, setRows] = useState<ProcessInput[]>([
    { pid: "P1", arrival: 0, burst: 0 },
  ]);
  const [runRequested, setRunRequested] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // FCFS scheduler
  const result = useMemo<FCFSResult | FCFSResultError | null>(() => {
    if (!runRequested) return null;

    // Validation
    for (const r of rows) {
      if (!r.pid.trim()) return { error: "PID cannot be empty" };
      if (!Number.isFinite(r.arrival) || r.arrival < 0)
        return { error: `Invalid arrival time for ${r.pid}` };
      if (!Number.isFinite(r.burst) || r.burst <= 0)
        return { error: `Invalid burst time for ${r.pid}` };
    }

    // Sort by arrival time (stable to preserve input order on ties)
    const withIndex = rows.map((r, i) => ({ ...r, _i: i }));
    withIndex.sort((a, b) => (a.arrival !== b.arrival ? a.arrival - b.arrival : a._i - b._i));

    const schedule: ScheduledProcess[] = [];
    let time = 0;
    for (const r of withIndex) {
      const start = Math.max(time, r.arrival);
      const finish = start + r.burst;
      const waiting = start - r.arrival;
      const turnaround = finish - r.arrival;
      schedule.push({ idx: r._i, pid: r.pid, arrival: r.arrival, burst: r.burst, start, finish, waiting, turnaround });
      time = finish;
    }

    const avgWaiting = schedule.reduce((acc, p) => acc + p.waiting, 0) / schedule.length;
    const avgTurnaround = schedule.reduce((acc, p) => acc + p.turnaround, 0) / schedule.length;
    const totalTime = schedule.length ? schedule[schedule.length - 1].finish - Math.min(...schedule.map(p => p.arrival)) : 0;

    return { schedule, avgWaiting, avgTurnaround, totalTime };
  }, [rows, runRequested]);

  const handleChange = (index: number, field: keyof ProcessInput, value: string) => {
    setRows(prev => {
      const next = [...prev];
      if (field === "pid") {
        next[index].pid = value;
      } else if (field === "arrival") {
        const v = value === "" ? (NaN as unknown as number) : Number(value);
        next[index].arrival = v;
      } else if (field === "burst") {
        const v = value === "" ? (NaN as unknown as number) : Number(value);
        next[index].burst = v;
      }
      return next;
    });
  };

  const addRow = () => {
    setRows(prev => [...prev, { pid: `P${prev.length + 1}`, arrival: 0, burst: 1 }]);
  };

  const removeRow = (index: number) => {
    setRows(prev => prev.filter((_, i) => i !== index));
  };

  const run = () => {
    setError(null);
    setRunRequested(false);
    // Defer to next tick so useMemo recalculates after state update
    requestAnimationFrame(() => setRunRequested(true));
  };

  const reset = () => {
    setRows([{ pid: "P1", arrival: 0, burst: 4 }, { pid: "P2", arrival: 1, burst: 3 }, { pid: "P3", arrival: 2, burst: 1 }]);
    setRunRequested(false);
    setError(null);
  };

  const loadSample = () => {
    setRows([
      { pid: "P1", arrival: 0, burst: 5 },
      { pid: "P2", arrival: 2, burst: 3 },
      { pid: "P3", arrival: 3, burst: 8 },
      { pid: "P4", arrival: 9, burst: 6 },
    ]);
    setRunRequested(false);
    setError(null);
  };

  // Narrow result for rendering
  const scheduleResult = result && "schedule" in result ? result : null;
  const computedError = result && "error" in result ? result.error : null;

  return (
    <div
      className="min-h-screen w-full text-zinc-900 antialiased dark:text-zinc-100"
      style={{
        backgroundImage: `
          radial-gradient(1px 1px at 20% 30%, rgba(255,255,255,0.8), rgba(255,255,255,0) 2px),
          radial-gradient(1px 1px at 80% 20%, rgba(255,255,255,0.7), rgba(255,255,255,0) 2px),
          radial-gradient(1px 1px at 60% 70%, rgba(255,255,255,0.6), rgba(255,255,255,0) 2px),
          radial-gradient(1px 1px at 30% 80%, rgba(255,255,255,0.6), rgba(255,255,255,0) 2px),
          radial-gradient(1px 1px at 50% 40%, rgba(255,255,255,0.5), rgba(255,255,255,0) 2px),
          radial-gradient(600px 600px at 50% 50%, #5b21b6 0%, #6d28d9 40%, #7c3aed 60%, #a78bfa 100%)
        `,
        backgroundColor: '#5b21b6',
        backgroundBlendMode: 'screen, screen, screen, screen, screen, normal',
      }}
    >
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
        <header className="mb-6 sm:mb-8">
          <div className="mb-4">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">CPU Scheduling - First Come First Serve (FCFS)</h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">Enter processes with Arrival and Burst times. FCFS executes in order of arrival.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={loadSample} className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm font-medium shadow-sm hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800">Load sample</button>
            <button onClick={reset} className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm font-medium shadow-sm hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800">Reset</button>
            <button onClick={run} className="rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white shadow-sm hover:bg-zinc-800 dark:bg-zinc-100 dark:text-black dark:hover:bg-zinc-200">Run FCFS</button>
          </div>
        </header>

        {/* Input Table */}
        <section className="rounded-xl border border-zinc-200 bg-white p-3 shadow-sm sm:p-4 dark:border-zinc-800 dark:bg-zinc-950">
          <div className="overflow-x-auto -mx-3 sm:mx-0">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500 dark:border-zinc-800">
                <tr>
                  <th className="px-2 py-2 sm:px-3">PID</th>
                  <th className="px-2 py-2 sm:px-3">Arrival</th>
                  <th className="px-2 py-2 sm:px-3">Burst</th>
                  <th className="px-2 py-2 sm:px-3"></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className="border-b border-zinc-100 last:border-0 dark:border-zinc-800">
                    <td className="px-2 py-2 sm:px-3">
                      <input
                        className="w-16 rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-zinc-400 sm:w-24 dark:border-zinc-700 dark:bg-zinc-900"
                        value={r.pid}
                        onChange={(e) => handleChange(i, "pid", e.target.value)}
                        placeholder="P1"
                      />
                    </td>
                    <td className="px-2 py-2 sm:px-3">
                      <input
                        type="number"
                        min={0}
                        className="w-20 rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-zinc-400 sm:w-28 dark:border-zinc-700 dark:bg-zinc-900"
                        value={Number.isFinite(r.arrival) ? r.arrival : ""}
                        onChange={(e) => handleChange(i, "arrival", e.target.value)}
                        placeholder="0"
                      />
                    </td>
                    <td className="px-2 py-2 sm:px-3">
                      <input
                        type="number"
                        min={1}
                        className="w-20 rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-zinc-400 sm:w-28 dark:border-zinc-700 dark:bg-zinc-900"
                        value={Number.isFinite(r.burst) ? r.burst : ""}
                        onChange={(e) => handleChange(i, "burst", e.target.value)}
                        placeholder="1"
                      />
                    </td>
                    <td className="px-2 py-2 text-right sm:px-3">
                      <button
                        onClick={() => removeRow(i)}
                        className="rounded-md border border-red-300 px-2 py-1 text-xs text-red-600 hover:bg-red-50 dark:border-red-800 dark:hover:bg-red-950"
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3">
            <button onClick={addRow} className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800">+ Add process</button>
          </div>
        </section>

        {/* Output */}
        <section className="mt-8 space-y-6">
          {(error || computedError) && (
            <div className="rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-200">
              {error || computedError}
            </div>
          )}

          {scheduleResult && (
            <>
              {/* Gantt Chart */}
              <div className="rounded-2xl border border-white/60 bg-white/80 p-4 shadow-lg backdrop-blur-sm sm:p-6 dark:border-white/10 dark:bg-white/5">
                <h2 className="mb-3 text-base font-medium sm:text-lg">Gantt Chart</h2>
                {scheduleResult.schedule.length === 0 ? (
                  <p className="text-sm text-zinc-500">No processes</p>
                ) : (
                  <Gantt schedule={scheduleResult.schedule} />
                )}
              </div>

              {/* Metrics */}
              <div className="rounded-2xl border border-white/60 bg-white/80 p-4 shadow-lg backdrop-blur-sm sm:p-6 dark:border-white/10 dark:bg-white/5">
                <h2 className="mb-3 text-base font-medium sm:text-lg">Results</h2>
                <div className="overflow-x-auto -mx-4 sm:mx-0">
                  <table className="min-w-full text-left text-sm">
                    <thead className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500 dark:border-zinc-800">
                      <tr>
                        <th className="px-2 py-2 sm:px-3">PID</th>
                        <th className="px-2 py-2 sm:px-3">Arrival</th>
                        <th className="px-2 py-2 sm:px-3">Burst</th>
                        <th className="px-2 py-2 sm:px-3 whitespace-nowrap">CT</th>
                        <th className="px-2 py-2 sm:px-3 whitespace-nowrap">TAT</th>
                        <th className="px-2 py-2 sm:px-3">Wait</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...scheduleResult.schedule]
                        .sort((a, b) => a.idx - b.idx)
                        .map((p) => (
                          <tr key={`${p.pid}-${p.idx}`} className="border-b border-zinc-100 last:border-0 odd:bg-white even:bg-zinc-50 hover:bg-zinc-100/60 transition-colors dark:border-zinc-800 dark:odd:bg-zinc-950 dark:even:bg-zinc-900 dark:hover:bg-zinc-800/60">
                            <td className="px-2 py-2 sm:px-3">{p.pid}</td>
                            <td className="px-2 py-2 sm:px-3">{p.arrival}</td>
                            <td className="px-2 py-2 sm:px-3">{p.burst}</td>
                            <td className="px-2 py-2 sm:px-3">{p.finish}</td>
                            <td className="px-2 py-2 sm:px-3">{p.turnaround}</td>
                            <td className="px-2 py-2 sm:px-3">{p.waiting}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-4 flex flex-wrap gap-4 text-sm">
                  <Metric label="Average waiting time" value={scheduleResult.avgWaiting.toFixed(2)} />
                  <Metric label="Average turnaround time" value={scheduleResult.avgTurnaround.toFixed(2)} />
                </div>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-white/60 bg-white/80 px-3 py-2 text-zinc-800 shadow-md backdrop-blur-sm sm:flex-row sm:items-center sm:gap-2 sm:rounded-full dark:border-white/10 dark:bg-white/10 dark:text-zinc-100">
      <span className="text-xs uppercase tracking-wide text-zinc-500">{label}</span>
      <span className="font-mono text-sm">{value}</span>
    </div>
  );
}

function Gantt({ schedule }: { schedule: ScheduledProcess[] }) {
  if (schedule.length === 0) return null;

  // Execution window from first start to last finish
  const firstStart = schedule[0].start;
  const lastFinish = schedule[schedule.length - 1].finish;
  const total = Math.max(1, lastFinish - firstStart);

  type Segment =
    | { type: "idle"; start: number; end: number }
    | { type: "proc"; p: ScheduledProcess; start: number; end: number };

  // Build linear segments with explicit idle blocks and their boundaries
  const segments: Segment[] = [];
  let cursor = firstStart;
  for (const p of schedule) {
    if (p.start > cursor) {
      segments.push({ type: "idle", start: cursor, end: p.start });
      cursor = p.start;
    }
    segments.push({ type: "proc", p, start: p.start, end: p.finish });
    cursor = p.finish;
  }

  // Boundary ticks at each segment boundary
  const boundaries: number[] = [];
  boundaries.push(firstStart);
  for (const seg of segments) {
    boundaries.push(seg.end);
  }

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[500px] space-y-3">
        <div className="relative w-full overflow-hidden rounded-md border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex h-10 sm:h-12">
          {segments.map((seg, idx) => {
            const length = seg.type === "idle" ? seg.end - seg.start : seg.end - seg.start;
            const widthPct = (length / total) * 100;
            if (seg.type === "idle") {
              return (
                <div
                  key={`idle-${idx}`}
                  className="h-full"
                  style={{
                    width: `${widthPct}%`,
                    backgroundImage:
                      "repeating-linear-gradient(45deg, rgba(0,0,0,0.08), rgba(0,0,0,0.08) 6px, rgba(0,0,0,0.12) 6px, rgba(0,0,0,0.12) 12px)",
                  }}
                  title={`Idle: ${seg.end - seg.start}`}
                />
              );
            }
            return (
              <div
                key={`proc-${seg.p.pid}-${idx}`}
                className="flex h-full items-center justify-center border-x border-white/60 bg-gradient-to-r from-blue-500 to-indigo-500 text-white dark:border-black/30"
                style={{ width: `${widthPct}%` }}
                title={`${seg.p.pid}: ${seg.start}-${seg.end}`}
              >
                <span className="text-xs font-medium drop-shadow">{seg.p.pid}</span>
              </div>
            );
          })}
        </div>
      </div>

        {/* Boundary time markers */}
        <div className="relative h-6">
          {boundaries.map((t, i) => {
            const leftPct = ((t - firstStart) / total) * 100;
            return (
              <div key={`tick-${i}`} className="absolute top-0" style={{ left: `${leftPct}%` }}>
                <div className="mx-auto h-3 w-px bg-zinc-400 dark:bg-zinc-600" />
                <div className="-translate-x-1/2 text-[10px] text-zinc-600 dark:text-zinc-400">{t}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
