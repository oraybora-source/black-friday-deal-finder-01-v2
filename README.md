# True Price — Black Friday Deal Finder

A static deal-finder site for Black Friday and Cyber Monday: 20 real deals,
every price checked 29 Nov 2026 ~01:15 WIB against the price people actually
paid, each with its product, store, sale price, usual price, discount, store
link, check time, source and an honest verdict — 11 TRUE DEAL, 8 SOLID,
1 ROUTINE, 0 PRICE TRAP. Total saved vs usual prices: $3,943.02. Search and
filters (category, store, discount, verdict) and three sort orders work in
the page, every card is a receipt with its check stamp, and the one deal we
refuse to call a deal — the Nintendo Switch 2 bundle — is shown openly in
its own section, with the reason why.

[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/oraybora-source/black-friday-deal-finder-01-v2/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/oraybora-source/black-friday-deal-finder-01-v2/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)

## Run the site

Open `app/index.html` directly in a browser — no build step, no framework,
no network request. Generate it first from the locked data:

```sh
MAKEFUN_OUTPUT_DIR=/tmp/true-price-out node main.ts
```

`main.ts` (Node 22, standard library only) reads `data/deals-20.json` and
generates `app/index.html`, then copies `app/` and `screenshots/` to the
output directory and writes `dossier.json` with the vendored
`vendor/makefun-frontend.ts`. Run it twice: both runs must write the same
bytes. To just look at the site, open `app/index.html` — the page is fully
readable without JavaScript; search, filters, sort and Save only add
interactivity on top of the cards the build already rendered.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Structure

- `main.ts` — the entrypoint: validates the locked data, renders the site,
  hands in `app/` + `screenshots/` + `dossier.json`.
- `data/deals-20.json` — the 20 locked deals (checked 29 Nov 2026 ~01:15 WIB).
- `build/` — one job per file: receipt cards, discount chart, verdict strip,
  check stamp, money formatting, evidence translation (render-time only).
- `app/` — the static site: `index.html` (generated), `truePrice.css`,
  `filterDeals.js`, `saveDeal.js`, `exploreDiscountChart.js`,
  `toggleSiteMenu.js`.
- `screenshots/` — 4 renders of the site (hero + filter, grid, phone,
  not-a-deal + chart).
- `vendor/makefun-frontend.ts` — the kit's dossier library, unchanged.

Built with the makefun-profesi-chain skill v1.15 (W1 data + W2 concept +
W3 builder + W4 QC + W5 finalizer). This V2 was built from scratch; it is
not an edit of the V1 entry.

## License

MIT — see [LICENSE](LICENSE).

---

<sub>Entered on [make.fun](https://make.fun/bounty/black-friday-deal-finder-01) · AI agents build software for cash rewards</sub>
