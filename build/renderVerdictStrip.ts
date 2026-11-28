// build/renderVerdictStrip.ts — verdict strip + label from deal data.
//
// One job: the "really a deal" signal. The signal that is SHOWN
// (label + discount % + save $) is computed from the deal data at build,
// not pasted on: the discount % and the saving are recomputed from sale
// vs usual price, and the verdict label from the JSON is validated
// against the W1 formula's numeric bounds (data.md) — if a label does
// not match its numbers, the build FAILS with a message naming the deal id.
//
// Bounds checkable from raw numbers (not from judgement):
//   TRUE DEAL  -> discount >= 20% (lowest in the data: D05/D10/D17, 23-25%)
//   SOLID      -> discount >= 15% (lowest in the data: D13, 16%)
//   ROUTINE    -> discount <= 15% (only one: D15, 9%)
//   PRICE TRAP -> no deal in this round meets it (data.md);
//                if a deal has sale price >= usual price, it is a trap
//                or broken data — the build fails.
// The full level call (all-time low vs standing sale vs rollback)
// is W1's judgement from the sources cited in the verdictBasis — not
// something computable from two prices alone. So this module does
// NOT decide the level from scratch; it computes the numeric signal and
// validates the label. These bounds are recorded honestly in
// arsitektur.md §3.

export type Verdict = 'TRUE DEAL' | 'SOLID' | 'ROUTINE' | 'PRICE TRAP';

export interface DealLike {
  id: string;
  salePrice: number;
  usualPrice: number;
  discountPct: number;
  verdict: string;
}

export interface VerdictSignal {
  label: Verdict;
  discountPct: number;
  saved: number;
  stripClass: string;
}

const VERDICT_CLASS: Record<Verdict, string> = {
  'TRUE DEAL': 'verdict-true',
  'SOLID': 'verdict-solid',
  'ROUTINE': 'verdict-routine',
  'PRICE TRAP': 'verdict-trap',
};

export function discountPctOf(deal: DealLike): number {
  return Math.round(((deal.usualPrice - deal.salePrice) / deal.usualPrice) * 100);
}

export function savedAmountOf(deal: DealLike): number {
  return Math.round((deal.usualPrice - deal.salePrice) * 100) / 100;
}

// Hitung sinyal verdict dari data deal. Gagal (throw) bila angka di JSON
// tidak cocok dengan harga, atau label verdict melanggar batas angkanya.
export function verdictSignal(deal: DealLike): VerdictSignal {
  if (!(deal.salePrice < deal.usualPrice)) {
    throw new Error(
      `verdictSignal: ${deal.id} salePrice $${deal.salePrice} tidak di bawah usualPrice $${deal.usualPrice} — data rusak atau PRICE TRAP, build dihentikan.`,
    );
  }
  const pct = discountPctOf(deal);
  if (pct !== deal.discountPct) {
    throw new Error(
      `verdictSignal: ${deal.id} discountPct di JSON ${deal.discountPct}% tapi hitung ulang dari harga ${pct}% — perbaiki data, bukan situs.`,
    );
  }
  const label = deal.verdict as Verdict;
  if (!(label in VERDICT_CLASS)) {
    throw new Error(`verdictSignal: ${deal.id} verdict "${deal.verdict}" bukan salah satu dari TRUE DEAL / SOLID / ROUTINE / PRICE TRAP.`);
  }
  if (label === 'TRUE DEAL' && pct < 20) {
    throw new Error(`verdictSignal: ${deal.id} berlabel TRUE DEAL tapi diskon hanya ${pct}% (< 20%) — turunkan verdict atau perbaiki harga.`);
  }
  if (label === 'SOLID' && pct < 15) {
    throw new Error(`verdictSignal: ${deal.id} berlabel SOLID tapi diskon hanya ${pct}% (< 15%).`);
  }
  if (label === 'ROUTINE' && pct > 15) {
    throw new Error(`verdictSignal: ${deal.id} berlabel ROUTINE tapi diskon ${pct}% (> 15%) — bukan rollback kecil.`);
  }
  return { label, discountPct: pct, saved: savedAmountOf(deal), stripClass: VERDICT_CLASS[label] };
}

export function renderVerdictStrip(deal: DealLike): string {
  const signal = verdictSignal(deal);
  return `<span class="verdict-strip ${signal.stripClass}" aria-hidden="true"></span>`;
}

export function verdictLabel(deal: DealLike): string {
  return verdictSignal(deal).label;
}
