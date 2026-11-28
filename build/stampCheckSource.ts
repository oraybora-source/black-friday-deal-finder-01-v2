// build/stampCheckSource.ts — check-time stamp + source per card.
//
// One job: write where and when each price was checked, so the stamp
// shows ON THE SITE next to its data (WS-6.3), not only in data.md.
//
// Renamed from the drafted `checkPrices.js` in screenshot-plan.md
// §5.5 (reason recorded, per O-3 kritik W2): this module's content is
// a time stamp + source, NOT a live price check — prices come from the
// locked W1 data and are never re-checked at build or at run time. The
// name `checkPrices` promises live prices that do not exist;
// `stampCheckSource` names the work it actually does.
//
// The time used is the W1 check time — 29 Nov 2026 ~01:15 WIB
// (coordinator correction from "~02:00 WIB"; the data-20.json mtime is
// the ground truth) — NOT the build time. Prices can change; the site
// never presents a price as the current price.
//
// English rendering (loop-back #1, F-QC-6): the stamp reads
// "Checked 29 Nov ~01:15 WIB · via …" / "Checked 29 Nov ~01:15 WIB ·
// source: …" and the hero/footer stamp reads "Price checked 29 Nov 2026
// ~01:15 WIB". The check time itself (~01:15 WIB) is a fact from W1
// and is never re-stamped.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export interface StampDeal {
  store: string;
  sources: string[];
  checkedAtWIB: string;
}

// "2026-11-29 01:15 WIB" -> "29 Nov ~01:15 WIB"
export function shortCheckStamp(checkedAtWIB: string): string {
  const m = checkedAtWIB.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/);
  if (!m) return checkedAtWIB;
  const day = Number(m[3]);
  const month = MONTHS[Number(m[2]) - 1];
  return `${day} ${month} ~${m[4]}:${m[5]} WIB`;
}

export function checkStamp(): string {
  return 'Price checked 29 Nov 2026 ~01:15 WIB';
}

// Take the short source name from a long citation, e.g.
// "bestbuy.com (product page, read directly)" -> "bestbuy.com".
function shortSource(source: string): string {
  return source.split(' (')[0].trim();
}

// Stamp per card. Amazon deals: "Checked via X + Y (27–28 Nov)" —
// NEVER "price straight from Amazon.com" (data.md item 1: Amazon
// refuses bot fetches, 403; prices rest on 2+ independent sources).
// Direct-store deals: "Checked 29 Nov ~01:15 WIB · source: X".
export function stampCheckSource(deal: StampDeal): string {
  const stamp = shortCheckStamp(deal.checkedAtWIB);
  if (deal.store === 'Amazon') {
    const first = shortSource(deal.sources[0] ?? '');
    const second = deal.sources[1] ? shortSource(deal.sources[1]) : '';
    const via = second ? `${first} + ${second}` : first;
    return `Checked ${stamp} · via ${via} (27–28 Nov)`;
  }
  return `Checked ${stamp} · source: ${shortSource(deal.sources[0] ?? deal.store.toLowerCase() + '.com')}`;
}
