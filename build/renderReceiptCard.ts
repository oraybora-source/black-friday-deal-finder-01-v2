// build/renderReceiptCard.ts — Receipt Price Card: one deal -> one <article>.
//
// One job: render a receipt-shaped deal card from one locked deal.
// Card anatomy (always the same order, desain.md §3.1):
//   verdict strip 6 px on the left edge -> store + category line -> product name
//   -> big sale price + struck-through usual price -> % chip + save $
//   -> dashed receipt rule -> verdict label + one-line reason
//   -> check stamp + source -> store button + Save + detail view.
//
// One-line reason = CARD_REASON per deal (≤65 characters, desain.md
// §3.1; fix F-W3-1) — NOT the full verdictBasis (which used to break the
// limit: 84–535 characters on all 24 cards). The detail view per card
// ("Why this verdict", opened by click) holds the full verdictBasis
// + caveat notes + source list + model/ASIN/SKU — that is where the
// D03/D04/D05/D08/D09/D10/D12/D15/D17/D18/D20 caveats appear in full.
//
// US currency format everywhere (patch F-2): $1,399.99, $3,943.02.
// Save is always 2 decimals ($700.00) — one system, no exceptions
// (small deviation from desain.md §2, which allows round $700;
// recorded in arsitektur.md §3).
//
// English-only rendering (loop-back #1, F-QC-6): the visible card copy
// is English, and so is the detail view — the locked W1 evidence prose
// (verdictBasis / notes / sources, written in Indonesian in
// data-20.json) is rendered through build/translateEvidence.ts, which
// translates it at render time with the same meaning. data-20.json
// itself is never edited.

import { formatUSD } from './formatMoney.ts';
import { renderVerdictStrip, verdictSignal } from './renderVerdictStrip.ts';
import { stampCheckSource } from './stampCheckSource.ts';
import { translateBasis, translateModel, translateNote, translateSources } from './translateEvidence.ts';

export interface ReceiptDeal {
  id: string;
  category: string;
  product: string;
  store: string;
  storeUrl: string;
  salePrice: number;
  usualPrice: number;
  discountPct: number;
  verdict: string;
  verdictBasis: string;
  sources: string[];
  checkedAtWIB: string;
  model?: string;
  notes?: string;
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// One-line reason on the card (fix F-W3-1, 29 Nov 2026 ~02:45 WIB).
// desain.md §3.1 + §2: the one-line verdict reason on the card is capped
// at ±65 characters. The short reason is written per deal in CARD_REASON —
// honest, holding the core of the verdictBasis, and the key caveats
// demanded by desain.md still reach the card: D10 carries "$989.10";
// D15 carries the core "only undoes the 1 Sep price hike"; D09 carries
// "Pink $139.99". The full evidence is NOT lost: the "Why this verdict"
// detail panel on every card still holds the FULL verdictBasis + notes +
// sources (see below). cardReason() throws on any reason over 65
// characters, so a breach of the cap cannot slip through silently at build.
// Note: the W2-critic-locked D10 sentence ("Post-hike low — $999, $100
// below Apple's launch price; but $989.10 was seen on 23 Nov, $9.90
// cheaper.", 101 characters) is NO longer used on the card — it breaks
// the 65-character cap. What it carried that the card loses ($100 below
// launch price, $9.90 cheaper) stays in the detail panel via the full
// verdictBasis. The ~101-character exception in kritik W3 §7 was revoked
// by the fix order (all 24 cards ≤65, no exceptions).
const CARD_REASON: Record<string, string> = {
  D01: 'Black Friday badge, save $700 — 50% off a 2026 OLED.',
  D02: 'Real $100 saving, but a modest 25% — not a record low.',
  D03: 'Walmart $178 vs $318 usual — 44% off a 58-inch 4K TV.',
  D04: '$340 off a 75-inch TV — no history proves $668 was charged.',
  D05: 'All-time low, confirmed 27 Nov 2026.',
  D06: '$199 since 16 Nov — a standing sale, not a new Black Friday cut.',
  D07: 'New low: $89.95, down from $99.95 on 8 Nov.',
  D08: 'Lowest recorded price — $179.99 vs $299.99 launch list.',
  D09: 'Matches BF 2025 low — but Pink $139.99 is $10 cheaper.',
  D10: 'Post-hike low $999 — but $989.10 was seen 23 Nov.',
  D11: 'Save $450 on an RTX 5050 laptop — verified on Best Buy.',
  D12: 'Save $350, usual price verified — but thin price history.',
  D13: 'Lowest post-hike price — but $279 last Black Friday.',
  D14: 'Only $100 below launch — same price ran in early fall.',
  D15: 'Only undoes the 1 Sep price hike — back to launch price.',
  D16: 'All-time low on Amazon — below the $72 90-day average.',
  D17: "$100 cash off beats Apple's $50 gift-card promo.",
  D18: 'Record low — Garmin itself sells it at the same price.',
  D19: 'Lowest in 3 months, $78 below the $427.95 average.',
  D20: 'Half of MSRP $119, with a Black Friday badge.',
};

// Stock lines for D03/D04 (desain.md §3.1, M-2 kritik W1) still show ON
// THE CARD, but as a SEPARATE line under the verdict reason — not part
// of the reason, so not counted in the 65-character cap. This is
// recorded explicitly (fix order F-W3-1): the stock line is a stock fact,
// not a verdict reason; the reason itself stays ≤65. The line is a short
// paraphrase of the deal notes; the full notes stay in the detail panel.
const STOCK_NOTE: Record<string, string> = {
  D03: 'Stock varies by location — check in store.',
  D04: 'Only 1 left at last check — stock is thin.',
};

export function cardReason(deal: ReceiptDeal): string {
  const reason = CARD_REASON[deal.id];
  if (!reason) {
    throw new Error(`renderReceiptCard: no short card reason for deal ${deal.id} — add one to CARD_REASON (≤65 characters).`);
  }
  if (reason.length > 65) {
    throw new Error(`renderReceiptCard: card reason for deal ${deal.id} is ${reason.length} characters, over the 65-character limit in desain.md §3.1.`);
  }
  return reason;
}

const SPOTLIGHT_WHY: Record<string, string> = {
  D01: 'Biggest saving of all 20 deals — $700.00 off.',
  D05: 'All-time low, confirmed 27 Nov 2026.',
  D18: 'Record low — Garmin itself sells it at the same price.',
};

export interface CardOptions {
  spotlight?: boolean;
  // Suffix for the detail panel id — a deal can appear twice on the page
  // (spotlight + grid, or grid + "Not a deal"), and duplicate element ids
  // would make the wrong panel open. Default: no suffix (grid card).
  instance?: string;
}

export function renderReceiptCard(deal: ReceiptDeal, opts: CardOptions = {}): string {
  const signal = verdictSignal(deal);
  const reason = cardReason(deal);
  const stamp = stampCheckSource(deal);
  const spotlightClass = opts.spotlight ? ' receipt-spotlight' : '';
  const detailId = `detail-${deal.id}${opts.instance ? `-${opts.instance}` : ''}`;
  const spotlightLine = opts.spotlight && SPOTLIGHT_WHY[deal.id]
    ? `\n        <p class="card-spotlight-why">${escapeHtml(SPOTLIGHT_WHY[deal.id])}</p>`
    : '';
  const caveat = deal.notes
    ? `\n          <p class="card-caveat"><strong>Note:</strong> ${escapeHtml(translateNote(deal.id, deal.notes))}</p>`
    : '';
  // Separate stock line (F-W3-1): D03/D04 only; outside .verdict-reason,
  // so not counted in the 65-character card-reason cap.
  const stockLine = STOCK_NOTE[deal.id]
    ? `\n          <p class="card-stock-note">${escapeHtml(STOCK_NOTE[deal.id])}</p>`
    : '';
  const sources = translateSources(deal.id, deal.sources).map((s) => escapeHtml(s)).join('; ');
  const searchText = `${deal.product} ${deal.store} ${deal.category} ${deal.model ?? ''}`.toLowerCase();
  return `<article class="receipt-card ${signal.stripClass}${spotlightClass}" data-id="${deal.id}" data-category="${escapeHtml(deal.category)}" data-store="${escapeHtml(deal.store)}" data-verdict="${signal.label}" data-discount="${signal.discountPct}" data-price="${deal.salePrice.toFixed(2)}" data-search="${escapeHtml(searchText)}">
        ${renderVerdictStrip(deal)}
        <div class="card-body">
          <p class="card-kicker">${escapeHtml(deal.store.toUpperCase())} · ${escapeHtml(deal.category.toUpperCase())}</p>
          <h3 class="card-name">${escapeHtml(deal.product)}</h3>${spotlightLine}
          <p class="card-price"><span class="currency">$</span>${formatUSD(deal.salePrice).slice(1)} <s class="card-usual">${formatUSD(deal.usualPrice)}</s></p>
          <p class="card-discount">−${signal.discountPct}% · <span class="card-save">Save ${formatUSD(signal.saved)}</span></p>
          <hr class="receipt-rule">
          <p class="card-verdict"><strong class="verdict-label ${signal.stripClass}">${signal.label}</strong> <span class="verdict-reason">${escapeHtml(reason)}</span></p>${stockLine}
          <p class="card-stamp">${escapeHtml(stamp)}</p>
          <div class="card-actions">
            <a class="btn-store" href="${escapeHtml(deal.storeUrl)}" target="_blank" rel="noopener">View at ${escapeHtml(deal.store)} →</a>
            <button type="button" class="btn-save" data-save="${deal.id}" aria-pressed="false">Save</button>
            <button type="button" class="btn-detail" data-detail="${deal.id}" data-detail-target="${detailId}" aria-expanded="false" aria-controls="${detailId}">Why this verdict</button>
          </div>
          <div class="card-detail" id="${detailId}" hidden>
            <p class="card-detail-basis">${escapeHtml(translateBasis(deal.id, deal.verdictBasis))}</p>${caveat}
            <p class="card-detail-facts">Usual price ${formatUSD(deal.usualPrice)} · Sale price ${formatUSD(deal.salePrice)} · Save ${formatUSD(signal.saved)} (−${signal.discountPct}%)${deal.model ? ` · ${escapeHtml(translateModel(deal.id, deal.model))}` : ''}</p>
            <p class="card-detail-sources"><strong>Sources:</strong> ${sources}</p>
          </div>
        </div>
      </article>`;
}
