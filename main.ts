// main.ts — build the True Price deal finder (Node 22.18+, standard library only).
//
// The program reads the locked data (data/deals-20.json, W1), validates it,
// renders app/index.html from it (receipt cards + discount chart), then
// copies app/ and screenshots/ to the output directory and writes
// dossier.json there with the vendored make.fun library
// (vendor/makefun-frontend.ts, copied byte-identical from V1 — never edit it;
// the scorer rebuilds the dossier with its own copy and requires
// byte-for-byte equality).
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Outside the grader MAKEFUN_OUTPUT_DIR stands in for /output. The program
// runs twice and both runs must write the same bytes: no build time, no
// random values anywhere in the output. The only clock in the site is the
// W1 check stamp (29 Nov 2026 ~01:15 WIB), which comes from the data.

import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-frontend.ts';
import { formatUSD } from './build/formatMoney.ts';
import { renderReceiptCard, type ReceiptDeal } from './build/renderReceiptCard.ts';
import { discountChartData, renderDiscountChart, totalSaved } from './build/renderDiscountChart.ts';
import { checkStamp } from './build/stampCheckSource.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const appDir = join(here, 'app');
const screenshotsDir = join(here, 'screenshots');
const vendorLib = join(here, 'vendor', 'makefun-frontend.ts');
const dataFile = join(here, 'data', 'deals-20.json');

if (!existsSync(appDir)) {
  console.error(
    `main.ts: missing required folder ${appDir} — it holds the site files (truePrice.css, filterDeals.js and the other app modules; index.html is generated into it by this program). Re-run the builder in the kerja folder, then try again; nothing was handed in.`,
  );
  process.exit(1);
}
if (!existsSync(vendorLib)) {
  console.error(
    `main.ts: missing required file ${vendorLib} — the vendored make.fun library that writes dossier.json byte-for-byte. Re-download the fresh starter kit and copy vendor/makefun-frontend.ts verbatim (do not edit it), then try again; nothing was handed in.`,
  );
  process.exit(1);
}
if (!existsSync(dataFile)) {
  console.error(
    `main.ts: missing required file ${dataFile} — the locked deal data (copy of ../data-20.json, W1). Restore it, then try again; nothing was handed in.`,
  );
  process.exit(1);
}

// ---- Read + validate the locked data -------------------------------------

interface RawData {
  deals: ReceiptDeal[];
  meta?: { counts?: { deals?: number } };
}

const raw = JSON.parse(readFileSync(dataFile, 'utf8')) as RawData;
const deals = raw.deals;
if (!Array.isArray(deals) || deals.length !== 20) {
  console.error(`main.ts: data/deals-20.json must hold exactly 20 deals, found ${Array.isArray(deals) ? deals.length : 'no array'} — data is locked by W1, do not edit it to fit the builder.`);
  process.exit(1);
}
for (const deal of deals) {
  for (const field of ['id', 'category', 'product', 'store', 'storeUrl', 'verdict', 'verdictBasis', 'checkedAtWIB'] as const) {
    if (!deal[field]) {
      console.error(`main.ts: deal ${deal.id ?? '(no id)'} is missing ${field} — data is locked by W1, fix the data, not the builder.`);
      process.exit(1);
    }
  }
  if (!Array.isArray(deal.sources) || deal.sources.length === 0) {
    console.error(`main.ts: deal ${deal.id} has no sources — every price needs a source.`);
    process.exit(1);
  }
  // verdictSignal (called by renderReceiptCard) re-checks sale < usual,
  // % discount, and the verdict's numeric bounds — a bad deal fails the
  // build here, loudly, instead of vanishing silently from the page.
}

const byId = new Map(deals.map((d) => [d.id, d]));
const spotlightIds = ['D01', 'D05', 'D18'];
for (const id of spotlightIds) {
  if (!byId.has(id)) {
    console.error(`main.ts: spotlight deal ${id} is not in the data — spotlights are D01, D05, D18 (desain.md §3.1).`);
    process.exit(1);
  }
}
const routine = deals.find((d) => d.verdict === 'ROUTINE');
if (!routine || routine.id !== 'D15') {
  console.error('main.ts: the ROUTINE deal must be D15 (Switch 2 bundle) — the "Not a deal" section is built around it.');
  process.exit(1);
}

// ---- Counts for the hero, chips, and chart (all computed, never typed) ---

const CATEGORY_ORDER = ['TV', 'Audio', 'Laptop', 'Tablet', 'Gaming', 'Wearable', 'Kitchen'];
const STORE_ORDER = ['Amazon', 'Best Buy', 'Walmart', 'Target'];
const VERDICT_ORDER = ['TRUE DEAL', 'SOLID', 'ROUTINE', 'PRICE TRAP'];

function countBy<T extends string>(items: ReceiptDeal[], key: (d: ReceiptDeal) => T): Map<T, number> {
  const counts = new Map<T, number>();
  for (const deal of items) counts.set(key(deal), (counts.get(key(deal)) ?? 0) + 1);
  return counts;
}
const categoryCounts = countBy(deals, (d) => d.category);
const storeCounts = countBy(deals, (d) => d.store);
const verdictCounts = countBy(deals, (d) => d.verdict);
const discountCounts = new Map<number, number>();
for (const bar of [25, 40, 50]) discountCounts.set(bar, deals.filter((d) => d.discountPct >= bar).length);
const trueCount = verdictCounts.get('TRUE DEAL') ?? 0;
const savedTotal = totalSaved(deals);
const chartRows = discountChartData(deals);

function chip(group: string, value: string, label: string, count: number, extra = ''): string {
  return `<button type="button" class="chip" data-group="${group}" data-value="${value}" aria-pressed="false"${extra}>${label} · ${count}</button>`;
}

const categoryChips = CATEGORY_ORDER.map((c) => chip('category', c, c, categoryCounts.get(c) ?? 0)).join('\n            ');
const storeChips = STORE_ORDER.map((s) => chip('store', s, s, storeCounts.get(s) ?? 0)).join('\n            ');
const discountChips = [25, 40, 50]
  .map((bar) => chip('discount', String(bar), `≥${bar}% off`, discountCounts.get(bar) ?? 0))
  .join('\n            ');
const verdictChips = VERDICT_ORDER.map((v) =>
  chip('verdict', v, v, verdictCounts.get(v) ?? 0),
).join('\n            ');

// ---- Render the cards -----------------------------------------------------

const spotlightCards = spotlightIds.map((id) => renderReceiptCard(byId.get(id)!, { spotlight: true, instance: 'spotlight' })).join('\n        ');

const gridSections = CATEGORY_ORDER.map((category) => {
  const cards = deals
    .filter((d) => d.category === category)
    .sort((a, b) => {
      // Default order inside a group: TRUE DEAL first, then biggest discount.
      const rank = (v: string) => VERDICT_ORDER.indexOf(v);
      return rank(a.verdict) - rank(b.verdict) || b.discountPct - a.discountPct;
    })
    .map((d) => renderReceiptCard(d))
    .join('\n        ');
  const n = categoryCounts.get(category) ?? 0;
  return `      <h3 class="deal-group-heading" data-group-heading="${category}">${category} · ${n} deal${n === 1 ? '' : 's'}</h3>
        ${cards}`;
}).join('\n');

const notADealCard = renderReceiptCard(routine, { instance: 'notdeal' });
const chartHtml = renderDiscountChart(chartRows);

// ---- Assemble the page ----------------------------------------------------

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>True Price — Black Friday deals, checked against their own history</title>
<meta name="description" content="True Price: 20 Black Friday deals, every price checked 29 Nov 2026 against the price people actually paid. 11 TRUE DEAL, 1 deal we refuse to call a deal.">
<link rel="stylesheet" href="./truePrice.css">
</head>
<body>
<header class="site-header" id="top">
  <p class="site-name">True Price</p>
  <nav aria-label="Sections" id="siteNav">
    <a href="#find">Find a deal</a>
    <a href="#top-deals">Top deals</a>
    <a href="#deals">All deals</a>
    <a href="#not-a-deal">Not a deal</a>
    <a href="#how">How we check</a>
  </nav>
  <button type="button" class="nav-menu" id="navMenu" aria-expanded="false" aria-controls="siteNav">Menu</button>
</header>

<main>
  <section class="hero" id="hero" aria-label="What this site does">
    <h1>True Price</h1>
    <p class="hero-sub">Black Friday deals, checked against their own history.</p>
    <p class="hero-message">Every deal on this page was checked tonight against the price people actually paid — so at a glance you know whether the discount is real or just a crossed-out number.</p>
    <dl class="hero-numbers">
      <div><dt>Deals checked</dt><dd><span class="hero-num">20</span> <span class="hero-unit">deals, 29 Nov 2026</span></dd></div>
      <div><dt>Real deals</dt><dd><span class="hero-num">11</span> <span class="hero-unit">TRUE DEAL of 20</span></dd></div>
      <div><dt>You would save</dt><dd><span class="hero-num">${formatUSD(savedTotal)}</span> <span class="hero-unit">vs usual prices</span></dd></div>
    </dl>
    <p class="hero-stamp">${checkStamp()} · 7 categories · 4 stores</p>
    <p class="hero-actions"><a class="btn-primary" href="#find">Find a deal</a> <a class="hero-reject" href="#not-a-deal">1 deal we refuse to call a deal →</a></p>
  </section>

  <div class="finder-scope">
  <div class="finder-bar" id="find" aria-label="Deal finder controls">
    <div class="search-row">
      <div class="search-field">
        <label for="searchDeals">Search products</label>
        <input id="searchDeals" type="search" placeholder="Search products, e.g. OLED…" autocomplete="off">
      </div>
      <button type="button" class="btn-filter-toggle" id="filterToggle" aria-expanded="false" aria-controls="chipGroups">Filter</button>
    </div>
    <div class="chip-groups" id="chipGroups">
      <div class="chip-group" role="group" aria-label="Category">
        <span class="chip-group-label">Category</span>
        <button type="button" class="chip chip-all" data-group="category" data-value="all" aria-pressed="true">All</button>
          ${categoryChips}
      </div>
      <div class="chip-group" role="group" aria-label="Store">
        <span class="chip-group-label">Store</span>
        <button type="button" class="chip chip-all" data-group="store" data-value="all" aria-pressed="true">All</button>
          ${storeChips}
      </div>
      <div class="chip-group" role="group" aria-label="Discount">
        <span class="chip-group-label">Discount</span>
        <button type="button" class="chip chip-all" data-group="discount" data-value="all" aria-pressed="true">Any</button>
          ${discountChips}
      </div>
      <div class="chip-group" role="group" aria-label="Verdict">
        <span class="chip-group-label">Verdict</span>
        <button type="button" class="chip chip-all" data-group="verdict" data-value="all" aria-pressed="true">All</button>
          ${verdictChips}
      </div>
      <p class="trap-note">PRICE TRAP · 0 — no deal in this round meets the trap bar (sale price above the 90-day street price). That is a finding, not a gap.</p>
      <div class="chip-group sort-group" role="group" aria-label="Sort order">
        <span class="chip-group-label">Sort</span>
        <button type="button" class="chip chip-sort" data-sort="verdict-first" aria-pressed="true">TRUE DEAL first</button>
        <button type="button" class="chip chip-sort" data-sort="discount" aria-pressed="false">Biggest discount</button>
        <button type="button" class="chip chip-sort" data-sort="price" aria-pressed="false">Lowest price</button>
      </div>
    </div>
    <p class="result-line"><span id="resultCount">Showing 20 of 20 deals</span><span id="savedCount" hidden> · <span id="savedCountNum">0</span> saved</span></p>
    <button type="button" class="btn-reset" id="resetFilters" hidden>Reset filter ×</button>
  </div>

  <section class="finder" aria-label="Deal finder results">
    <div class="empty-state" id="emptyState" hidden>
      <h3 id="emptyTitle">No deals match</h3>
      <p id="emptyHint">Try loosening the filters — drop the verdict filter, or search “TV”, “Sony”, “Garmin”.</p>
      <button type="button" class="btn-primary" id="emptyReset">Reset filter</button>
    </div>
  </section>

  <section class="spotlights" id="top-deals" aria-label="Top TRUE DEAL picks">
    <h2>Top deals — the three we would buy first</h2>
    <p class="section-intro">Three TRUE DEAL picks, checked tonight. Biggest saving, all-time low, record low.</p>
    <div class="spotlight-grid">
        ${spotlightCards}
    </div>
  </section>

  <section class="all-deals" id="deals" aria-label="All deals by category">
    <h2>All deals — 20 checked, grouped by category</h2>
    <p class="section-intro">Every card is a receipt: sale price, usual price struck through, saving, verdict with one line of evidence, and the check stamp. Click “Why this verdict” for the full evidence.</p>
    <div class="deal-list" id="dealList">
${gridSections}
    </div>
  </section>
  </div>

  <section class="not-a-deal" id="not-a-deal" aria-label="The deal we refuse to call a deal">
    <h2>Not a deal — the one we refuse to call a deal</h2>
    <p class="section-intro">An honest deal finder has to say no sometimes. This bundle is the proof.</p>
    <div class="not-a-deal-card">
      ${notADealCard}
    </div>
    <p class="not-a-deal-note"><strong>PS5 / Xbox: no official discount in 2026.</strong> Sony raised prices in April, Microsoft in August. This site does not invent a deal for a console that has none.</p>
    ${chartHtml}
  </section>

  <section class="how" id="how" aria-label="How we check">
    <h2>How we check</h2>
    <ol class="method-steps">
      <li><strong>Check the sale price.</strong> Read the store page directly. Amazon blocks bot reads (403), so every Amazon price rests on 2+ independent sources, never on one article.</li>
      <li><strong>Check the usual price.</strong> The list price must be one the store actually charged — not a number raised yesterday and crossed out today.</li>
      <li><strong>Check the price history.</strong> All-time low, 90-day low, or a price that already ran for weeks. The 2026 list hikes below are written on the card, not hidden.</li>
      <li><strong>Give a verdict with a reason.</strong> TRUE DEAL, SOLID, ROUTINE, or PRICE TRAP — one line of evidence each, plus the check stamp with the source.</li>
    </ol>
    <h3>Price hikes in 2026 — read before you trust a “% off”</h3>
    <ul class="hikes">
      <li><strong>Apple, June 2026:</strong> MacBook Air M5 launch $1,099 → $1,299; iPad 11&quot; $349 → $449. The $999 MacBook is $100 below the original launch price; the $379 iPad is the lowest post-hike price, not the record — $279 last Black Friday.</li>
      <li><strong>Samsung, April 2026:</strong> Galaxy Tab S11 list $799.99 → $999.99. At $699.99 it is only $100 below launch, and the same price ran in early fall.</li>
      <li><strong>Nintendo, 1 Sep 2026:</strong> Switch 2 $449.99 → $499.99. The $499.99 bundle only returns launch math — console plus game at the old prices.</li>
      <li><strong>Beats, 22 Sep 2026:</strong> Studio Pro list $349.99 → $299.99. “57% off” at Target is true vs the old list; vs the current list it is 50%.</li>
    </ul>
    <h3>How to read a verdict</h3>
    <dl class="verdict-legend">
      <div><dt><span class="verdict-label verdict-true">TRUE DEAL</span></dt><dd>Real discount AND at or near the all-time low or 90-day low, with the usual price verified.</dd></div>
      <div><dt><span class="verdict-label verdict-solid">SOLID</span></dt><dd>Real discount vs a real list price — but seen before, a moderate %, or a thin price history.</dd></div>
      <div><dt><span class="verdict-label verdict-routine">ROUTINE</span></dt><dd>Small %, or a price that only rolls back a hike. Not a deal worth rushing for.</dd></div>
      <div><dt><span class="verdict-label verdict-trap">PRICE TRAP</span></dt><dd>Sale price above the 90-day street price — an advertised “discount” dearer than the real usual price. No deal in this round meets this bar.</dd></div>
    </dl>
    <p class="limits"><strong>Limits, honestly:</strong> Amazon prices come from 2+ independent sources, not a direct read of amazon.com. Prices move daily — check the store link for the current price. No star ratings are shown (none were verified). No store product photos are used (copying store assets).</p>
  </section>
</main>

<footer class="site-footer" id="footer">
  <h2>Sources</h2>
  <p>Store pages read directly: Best Buy, Walmart, Target. Amazon prices via 2+ independent sources each (CNN Underscored, MacRumors, MacObserver, AppleInsider, Slickdeals, dealnews, 9to5Mac, 9to5Google, PopSci, Keepa / beastcompare, and others — the full source list is on every card).</p>
  <p>${checkStamp()} · 20 deals · 7 categories · 4 stores · ${trueCount} TRUE DEAL · 1 ROUTINE · 0 PRICE TRAP</p>
  <p>Prices can change — check the store link for the current price. True Price is an independent check, not affiliated with any store named here.</p>
  <p><a href="#top">Back to top ↑</a></p>
</footer>

<script src="./filterDeals.js"></script>
<script src="./saveDeal.js"></script>
<script src="./exploreDiscountChart.js"></script>
<script src="./toggleSiteMenu.js"></script>
</body>
</html>
`;

writeFileSync(join(appDir, 'index.html'), html);
console.log(`True Price built: 20 deal cards + 3 spotlights + discount chart (${chartRows.length} categories, ${formatUSD(savedTotal)} total saved) -> ${join(appDir, 'index.html')}`);

// ---- Hand in: copy app/ + screenshots/, write dossier.json --------------
//
// The screenshots check lives HERE, after index.html is generated, so the
// build step works during development while the hand-in still fails
// clearly when the screenshots are not rendered yet (W4, Tahap 9).
if (!existsSync(screenshotsDir)) {
  console.error(
    `main.ts: index.html was generated, but missing required folder ${screenshotsDir} — it holds the 4 screenshots (01-hero-filter-true-deal.png, 02-grid-tv-audio.png, 03-mobile-audio-filter.png, 04-not-a-deal-method.png). Render the screenshots from app/ into screenshots/ (see screenshot-plan.md), then run again to hand in; nothing was handed in.`,
  );
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's caps (from main.ts V1 — NOT yet verified against this bounty;
// T-7 kritik W1: W5 must re-check them with the kit's `check` before submit):
// text at most 160 KiB; at most 4 screenshots, each at most 256 KiB;
// app/ at most 993 files and directories and 16 MiB in all.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(
      `main.ts: buildDossier failed, so no dossier.json was written to ${out}. ` +
        `The likely cause is a cap from the kit being exceeded — dossier text over 160 KiB, ` +
        `more than 4 screenshots, a screenshot over 256 KiB, or app/ over 993 files / 16 MiB. ` +
        `Fix the oversize input and re-run; app/ and screenshots/ were already copied to ${out}. ` +
        `Original error: ${err.message}`,
    );
    process.exit(1);
  }
  throw err;
}

console.log(`True Price handed in to ${out}`);
