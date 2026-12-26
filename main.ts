// Wave Rider, December Sprint, revised
// Deterministic hourly wave/momentum bot for bars-replay/v1.
// JSON lines in on stdin, one reply JSON line per batch on stdout.

type Bar = { symbol: string; c: string; h: string; l: string };
type Position = { symbol: string; qty: string; cost_quote_units: string };
type Order = Record<string, unknown>;

const SHORT_WINDOW = 8;
const LONG_WINDOW = 32;
const ORDER_CAP = 4;
const WEIGHT = 0.16;
const FLOOR_NOTIONAL = 1000000n;

let warmupBars = 24;
let counter = 0;
const series = new Map<string, number[]>();

function average(xs: number[]): number {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
}

function stdev(xs: number[]): number {
  if (xs.length < 2) return 0;
  const m = average(xs);
  return Math.sqrt(average(xs.map((x) => (x - m) * (x - m))));
}

function waveScore(history: number[]): number {
  if (history.length < LONG_WINDOW + 1) return 0;
  const last = history[history.length - 1];
  const shortAvg = average(history.slice(-SHORT_WINDOW));
  const longAvg = average(history.slice(-LONG_WINDOW));
  const vol = stdev(history.slice(-LONG_WINDOW));
  const stretch = vol > 0 ? (last - longAvg) / vol : 0;
  const slope = longAvg > 0 ? shortAvg / longAvg - 1 : 0;
  // Ride a rising wave, but fade names stretched too far above it.
  return slope * 3 - Math.max(0, stretch - 1.6) * 0.01;
}

function makeId(symbol: string, side: string): string {
  counter += 1;
  return `wave-${side}-${symbol.toLowerCase()}-${counter}`;
}

function onBatch(msg: any): void {
  const bars: Bar[] = Array.isArray(msg.bars) ? msg.bars : [];
  for (const bar of bars) {
    if (!series.has(bar.symbol)) series.set(bar.symbol, []);
    series.get(bar.symbol)!.push(Number(bar.c) / 1e6);
  }
  const seq = Number(msg.seq ?? 0);
  const orders: Order[] = [];
  if (seq >= warmupBars) {
    const account = msg.account ?? {};
    const cash = BigInt(account.cash_quote_units ?? "0");
    const equity = BigInt(account.equity_quote_units ?? account.cash_quote_units ?? "0");
    const positions: Position[] = Array.isArray(account.positions) ? account.positions : [];
    const held = new Map<string, Position>(positions.map((p) => [p.symbol, p]));
    const ranked = bars
      .map((bar) => ({ symbol: bar.symbol, score: waveScore(series.get(bar.symbol) ?? []) }))
      .sort((a, b) => b.score - a.score || a.symbol.localeCompare(b.symbol));
    const rising = ranked.filter((r) => r.score > 0).length;
    for (const row of ranked) {
      if (orders.length >= ORDER_CAP) break;
      const pos = held.get(row.symbol);
      if (pos && row.score < -0.003 && BigInt(pos.qty) > 0n) {
        orders.push({
          client_id: makeId(row.symbol, "sell"),
          symbol: row.symbol,
          side: "sell",
          qty: String(pos.qty),
          max_slippage_bps: 100,
        });
        held.delete(row.symbol);
      }
    }
    if (rising >= 3) {
      let spendable = cash;
      for (const row of ranked) {
        if (orders.length >= ORDER_CAP) break;
        if (row.score <= 0.0015 || held.has(row.symbol)) continue;
        const target = BigInt(Math.floor(Number(equity) * WEIGHT));
        const notional = target < spendable ? target : spendable;
        if (notional < FLOOR_NOTIONAL) continue;
        orders.push({
          client_id: makeId(row.symbol, "buy"),
          symbol: row.symbol,
          side: "buy",
          notional_quote_units: notional.toString(),
          max_slippage_bps: 100,
        });
        spendable -= notional;
        held.set(row.symbol, { symbol: row.symbol, qty: "0", cost_quote_units: "0" });
      }
    }
  }
  process.stdout.write(JSON.stringify({ type: "reply", seq, orders }) + "\n");
}

let pending = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk: string) => {
  pending += chunk;
  let cut = pending.indexOf("\n");
  while (cut >= 0) {
    const line = pending.slice(0, cut).trim();
    pending = pending.slice(cut + 1);
    cut = pending.indexOf("\n");
    if (!line) continue;
    let msg: any;
    try {
      msg = JSON.parse(line);
    } catch {
      continue;
    }
    if (msg.type === "hello" && Number.isFinite(msg.warmup_bars)) {
      warmupBars = Number(msg.warmup_bars);
    } else if (msg.type === "batch") {
      onBatch(msg);
    }
  }
});
