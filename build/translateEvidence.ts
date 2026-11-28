// build/translateEvidence.ts — render-layer English rendering of the locked
// W1 evidence prose (verdictBasis, notes, sources, model variant).
//
// One job: translate the Indonesian evidence sentences that W1 wrote into
// data-20.json into English with the same meaning, AT RENDER TIME ONLY.
// data-20.json itself is locked and is never touched — this module only
// changes what the built page shows, so the site reads fully English
// (F-QC-6, loop-back #1) while the locked data file stays byte-identical.
//
// Rules for every entry below:
//   - Facts are sacred: every price, date, percentage, SKU/ASIN, source
//     name, and quoted English fragment is carried over verbatim.
//   - Only the Indonesian connective prose changes; nothing is added,
//     nothing is dropped, no judgement is softened or sharpened.
//   - Lookup is by deal id (basis/notes) or by exact source string
//     (sources); an unknown string passes through unchanged, so a
//     missing entry can never crash the build — it only shows up in the
//     post-build Indonesian-token grep, which must read 0.
//   - Product names are NOT translated (they stay as W1 wrote them,
//     including "3 bln Switch Online" in the D15 name and "Midnight"
//     colour names) — see renderReceiptCard.ts.

const BASIS_EN: Record<string, string> = {
  D01: "Best Buy, read directly: 'Black Friday Deal' badge, Save $700 off a comp value of $1,399.99. A 50% cut on a 2026 OLED, not an old model.",
  D02: 'Best Buy, read directly: Save $100. A real discount but a modest one (25%), not a record low.',
  D03: "Walmart, read directly: current price $178, sold/shipped by Walmart.com. Usual price $318 from Slickdeals ('Walmart normally sells it for $318'). A 44% discount on a 58-inch 4K TV.",
  D04: "Walmart, read directly: Now $328, was $668, Save $340, sold/shipped by Walmart.com, '1K+ bought since yesterday'. Held at SOLID (not TRUE DEAL) because this model only launched in Nov 2026: no price history proves $668 was ever actually charged.",
  D05: "All-time low per CNN Underscored, 27 Nov 2026; $348 also at Best Buy/Sony. This year's flagship headphones at the lowest price ever recorded.",
  D06: 'List $359 confirmed by DealsSpy, PopSci, MacRumors. But $199 has applied since 16 Nov and was the most common price over 27 days (thelowprice) — this is a standing sale, not a new Black Friday cut. The discount vs list is real; the momentum is not.',
  D07: '$89.95 checked 28 Nov 2026 (getfindsy); the previous price was $99.95 on 8 Nov — this is a new low, not a repeat of an old price.',
  D08: "Best Buy, read directly: Black Friday Deal badge, $179.99 vs $299.99 (Sony's launch list price). CNN: 'nearly half off, lowest recorded price'.",
  D09: "Target, read directly (crawled 28 Nov 2026): $149.99, reg $349.99, save $200 (57% off), InStock. Matches the Black Friday 2025 low ($149.99) and sits $20 below the 90-day street price of $169.99 (cripsywire) — but it is not a new record: the Pink variant at Target is $139.99, and Beats itself already cut the list to $299.99 on 22 Sep 2026, so '57% off' overstates it vs the current list (vs the $299.99 list the discount is 50%). The $199 price from early Nov no longer applies — Target cut it again to $149.99.",
  D10: "MacObserver, checked 28 Nov 2026: $999 at Amazon, seller Amazon.com, In Stock, model MDHE4LL/A; $300 below Apple's $1,299 price and $200 below the $1,199 student price. The price fell in steps: $1,049 (23 Nov) then $999 (28 Nov). Honest caveat: Apple raised the price in June 2026 (launch $1,099 to $1,299) — $999 is still $100 below the original launch price. Slickdeals recorded $989.10 on 23 Nov for the same variant — prices move by day/colour.",
  D11: 'Best Buy, read directly: Save $450 off a comp value of $1,499.99. An RTX 5050 gaming laptop at $1,049.99 — a $450 cut verified on the store page.',
  D12: "Sale price $449.99 + usual price $799.99 verified directly on the Best Buy page (Save $350, Comp. Value $799.99 — W1's critic). Verdict held at SOLID because this new model's price history is still thin; the site must state the source of the usual price.",
  D13: "MacRumors: lowest post-hike price; Slickdeals: Blue/Silver $379 at Amazon; TweakTown, 27 Nov 2026: $379 for Blue and Silver. But the honest context: $279 last Black Friday, before Apple raised the price in June 2026 ($349 to $449). A real discount vs today's price, not an all-time record.",
  D14: "Confirmed by dealmania (updated 28 Nov 2026), dealectric (27 Nov 2026), 9to5Google. Honest caveat: the Tab S11 launched at $799.99; Samsung raised the list to $999.99 in April 2026, so $699.99 is only $100 below the launch price — and this price already ran in early fall (beastcompare, checked 28 Nov 2026). '30% off' is true vs today's list, misleading vs the launch price.",
  D15: "Best Buy, read directly: $499.99, 'Black Friday Deal! Save $50 from 11/22-12/5', InStock, SKU 6689812. But $499.99 is the console-only price AFTER Nintendo raised the price on 1 Sep 2026 ($449.99 to $499.99) — this bundle only restores launch math ($449.99 console + game), not a real cut. CNN: 'This $50 discount effectively negates the system's recent price bump, bringing this bundle back to its launch price.' This deal is deliberately kept as a ROUTINE example: an honest site has to be brave enough to say 'this is not a deal'.",
  D16: 'All-time low on Amazon per dealnews; below the $72 90-day average; checked 28 Nov 2026 at 03:42 and 07:45 AM PST (elite.deals). White $54, Midnight Black $54.99 (talospc, 28 Nov 2026).',
  D17: "MacObserver, checked 25 Nov 2026: $299 at Amazon, seller Amazon.com, In Stock, Black Friday Deal label, Light Gold/Sand S/M variant. MacRumors + AppleInsider + Kotaku (26 Nov) confirm $299. Better than Apple's own promo ($399 + $50 gift card, 27–30 Nov) — $100 cash off beats a $50 store credit.",
  D18: "MacObserver, checked 28 Nov 2026: $299.99 at Amazon, seller Amazon.com, In Stock, Cyber Monday Deal badge; garmin.com itself sells it at the same price ($299.99 vs the regular $449.99) — a real $150 cut from both sides. Record low (feldren, techresearchonline, dansdeals). Repreturn: late-Oct price $440, so the real cut is ~$140 vs the street price, not only vs the list.",
  D19: 'PopSci + productbible (24 Nov 2026): $349.95 vs a $499.99 list. Beastcompare (Keepa): lowest in 3 months, $78 below the 3-month average of $427.95; this price has applied since ~22 Oct. Not an all-time low (lowest $259, Dec 2019) and the street price is genuinely ~$350 — the discount vs list is real, but $349.95 is not a surprising price.',
  D20: "Walmart, read directly: Now $59.00, was $119.00, Save $60, Black Friday Deal badge, heavily bought ('bought since yesterday' moved between crawls: 5K+ then 2K+), sold/shipped by Walmart.com. Half the MSRP, official badge.",
};

const NOTES_EN: Record<string, string> = {
  D03: "Availability varies by location: some crawls show OutOfStock, others InStock. The site must write 'check stock in store', not 'available'.",
  D04: "Walmart showed 'Only 1 left' at the last crawl — stock is thin; the site must not claim stock is safe.",
  D05: 'Usual-price anchor variance: several sources cite a $459.99 list (PCWorld, Gizmodo, 9to5Google, Digital Trends); $449.99 is used — the conservative figure (a 23% discount, not 24%).',
  D08: "Best Buy shows a comp value of $328.00; the $299.99 used is Sony's launch list price (the conservative figure — a 40% discount vs 45% against the comp value).",
  D10: "ASIN B0GR1JTFP8 was taken from the MacObserver article's outlink URL (the link to the same product listing for the $999 MDHE4LL/A); a direct fetch of the Amazon page was refused (403), so the price rests on the 3 independent sources above, not a direct read of the Amazon page.",
  D12: "Usual price $799.99 verified on the Best Buy page (Save $350 / Comp. Value $799.99) by W1's critic — KEEP D12, verdict stays SOLID (this new model's price history is still thin).",
  D15: 'Amazon ASIN is ambiguous (two candidates, B0F5TD7BK7 vs B0HGHB3V16, for what looks like the same bundle) — Best Buy was deliberately chosen because its listing is unambiguous and verified directly.',
  D17: 'Price varies by variant/time: Slickdeals recorded $329 for the same variant in a 14 Nov thread; $299 is the price of the Light Gold S/M variant on 25–26 Nov.',
  D18: 'One tracker (techdeals.net) shows $295 as of 28 Nov 01:20 UTC — prices move; $299.99 is used because MacObserver + garmin.com confirmed it on 28 Nov.',
  D20: "One Walmart crawl briefly showed 'was $94.97' (not $119) — Walmart's struck-through price varies between crawls. The usual price used, $119, is the MSRP/product price; its variance is noted in data.md. The Tasting Table quote discusses the Vertuo Pop+ variant, not the Pop ENV90B — not used as a price source.",
};

// Source lists, per deal, in English. Keyed by deal id (not by the
// original string) so this file holds no source-language literals at
// all: the English list is the rendering of the locked source list for
// that deal, same order, same facts, only the parenthetical prose
// translated (e.g. a "checked …" date note, a "product page, read
// directly" note). A deal with no entry falls back to its locked list.
const SOURCES_EN_BY_DEAL: Record<string, string[]> = {
  D01: ['bestbuy.com (product page, read directly)'],
  D02: ['bestbuy.com (product page, read directly)'],
  D03: ['walmart.com (product page, read directly)', 'Slickdeals (usual price $318)'],
  D04: ['walmart.com (product page, read directly)', 'PopSci 12 Nov 2026', 'dealnews (verified 16 hours ago)', 'Slickdeals'],
  D05: ['CNN Underscored (27 Nov 2026, all-time low)', 'Digital Trends ($348, all-time low; list $459.99)', '9to5Google ($348, Reg. $460)'],
  D06: ['DealsSpy / PopSci / MacRumors (list $359)', 'thelowprice (history: $199 since 16 Nov)'],
  D07: ['getfindsy (checked 28 Nov 2026)', 'MacObserver ($89.95 vs $169.95)', 'MacRumors ($89.95, 47% off)'],
  D08: ['bestbuy.com (product page, read directly)', 'CNN Underscored (lowest recorded price)'],
  D09: ['target.com (product page, crawled 28 Nov 2026)', 'cripsywire (90-day street price $169.99)', 'beastcompare (BF 2025 low $149.99; list cut to $299.99 on 22 Sep 2026)', 'MacRumors 18 Nov 2026 ($199 at the time)'],
  D10: ['MacObserver (checked 28 Nov 2026, seller Amazon.com)', 'Slickdeals ($1,049 on 23 Nov; $989.10 recorded 23 Nov)', 'AppleInsider price tracker ($999, update 28 Nov 2026 03:14 UTC)'],
  D11: ['bestbuy.com (product page, read directly)'],
  D12: ["bestbuy.com (sale price $449.99 + Save $350 + Comp. Value $799.99, read directly — W1's critic, crawled 29 Nov 01:17 WIB)", "TradingView/Benzinga (usual price $799.99, 'down $350')"],
  D13: ['MacRumors (lowest post-hike price)', 'Slickdeals ($379 Blue/Silver)', 'TweakTown 27 Nov 2026', 'SanePrice ($379 per 27 Nov 2026 12:32 AM PST)'],
  D14: ['dealmania (28 Nov 2026)', 'dealectric (27 Nov 2026)', '9to5Google', 'beastcompare (same price in early fall)'],
  D15: ['bestbuy.com (product page, read directly)', "CNN Underscored ('negates the recent price bump')", 'Polygon (22 Nov–5 Dec 2026)', 'XDA / TweakTown ($499.99 at Amazon, Best Buy, Walmart)'],
  D16: ['dealnews (all-time low Amazon)', 'elite.deals (checked 28 Nov 2026, 2x)', 'talospc ($54.99 Midnight Black, 28 Nov 2026)'],
  D17: ['MacObserver (checked 25 Nov 2026, seller Amazon.com)', 'MacRumors', 'AppleInsider', 'Kotaku (26 Nov 2026)'],
  D18: ['MacObserver (checked 28 Nov 2026)', 'productbible (checked 22 Nov 2026; garmin.com same)', 'garminnews / gearculture / feldren (record low)', 'repreturn (Oct baseline $440)'],
  D19: ['PopSci', 'productbible (24 Nov 2026)', 'beastcompare/Keepa (3-month low, average $427.95)', 'the-gadgeteer ($349 Juniper/Milkshake)'],
  D20: ['walmart.com (product page, read directly, several crawls)', 'dealnews ($59, was $119)', 'TechRadar'],
};

export function translateBasis(dealId: string, text: string): string {
  return BASIS_EN[dealId] ?? text;
}

export function translateNote(dealId: string, text: string): string {
  return NOTES_EN[dealId] ?? text;
}

export function translateSources(dealId: string, sources: string[]): string[] {
  return SOURCES_EN_BY_DEAL[dealId] ?? sources;
}

// Model variant descriptor, per deal: the only non-English word in any
// model value is the colour prefix on D06; the colour name itself is
// the descriptor, so the prefix is dropped, not paraphrased.
const MODEL_EN: Record<string, string> = {
  D06: 'ASIN B0GXW4L6TX, Dewdrop Mint',
};

export function translateModel(dealId: string, text: string): string {
  return MODEL_EN[dealId] ?? text;
}
