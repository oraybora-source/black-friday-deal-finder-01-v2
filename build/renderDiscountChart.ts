// build/renderDiscountChart.ts — average-discount bar chart per category.
//
// One job: from the 20 locked deals, compute the average % discount and
// total saved per category, then render them as horizontal bars sorted
// descending. The chart title states a FINDING, not a variable name
// (WS-7.1): "TV and Audio cut deepest — Gaming barely moves."
//
// Nilai yang harus keluar (hitung ulang kritik W2 §7.2):
//   TV 42.5% / $1,280.00 · Audio 42.4% / $661.99 · Kitchen 40.0% / $210.04
//   Laptop 32.3% / $1,100.00 · Wearable 29.0% / $250.00
//   Tablet 23.0% / $370.00 · Gaming 18.5% / $70.99 · total $3,943.02
// Grafik memakai SEMUA 20 deal, bukan hasil filter (WS-7.4).

import { formatUSD, formatPct } from './formatMoney.ts';

export interface ChartDeal {
  category: string;
  discountPct: number;
  salePrice: number;
  usualPrice: number;
}

export interface ChartRow {
  category: string;
  count: number;
  avgDiscount: number;
  saved: number;
}

export function discountChartData(deals: ChartDeal[]): ChartRow[] {
  const byCategory = new Map<string, ChartRow>();
  for (const deal of deals) {
    const row = byCategory.get(deal.category) ?? { category: deal.category, count: 0, avgDiscount: 0, saved: 0 };
    row.count += 1;
    row.avgDiscount += deal.discountPct;
    row.saved += deal.usualPrice - deal.salePrice;
    byCategory.set(deal.category, row);
  }
  const rows = [...byCategory.values()].map((row) => ({
    ...row,
    avgDiscount: Math.round((row.avgDiscount / row.count) * 10) / 10,
    saved: Math.round(row.saved * 100) / 100,
  }));
  rows.sort((a, b) => b.avgDiscount - a.avgDiscount);
  return rows;
}

export function totalSaved(deals: ChartDeal[]): number {
  return Math.round(deals.reduce((sum, d) => sum + (d.usualPrice - d.salePrice), 0) * 100) / 100;
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Horizontal bars: X axis 0–60% labelled, bars start at ZERO,
// % + save $ label right at the bar end (no legend), one blue accent
// only for the highest bar (TV), the rest slate grey.
export function renderDiscountChart(rows: ChartRow[]): string {
  const maxScale = 60;
  const bars = rows
    .map((row, i) => {
      const width = ((row.avgDiscount / maxScale) * 100).toFixed(1);
      const top = i === 0 ? ' chart-fill-top' : '';
      return `          <div class="chart-row">
            <button type="button" class="chart-bar" data-category="${escapeHtml(row.category)}" aria-label="Show only ${escapeHtml(row.category)} deals — average discount ${formatPct(row.avgDiscount)}, ${formatUSD(row.saved)} saved">
              <span class="chart-name">${escapeHtml(row.category)}</span>
              <span class="chart-track"><span class="chart-fill${top}" style="width: ${width}%"></span></span>
              <span class="chart-value">${formatPct(row.avgDiscount)} · ${formatUSD(row.saved)} saved</span>
            </button>
          </div>`;
    })
    .join('\n');
  return `<figure class="discount-chart" aria-label="Average discount by category">
        <figcaption class="chart-title">TV and Audio cut deepest — Gaming barely moves.</figcaption>
        <p class="chart-subtitle">Average discount per category, from all 20 deals. Click a bar to see only that category.</p>
${bars}
        <p class="chart-axis">0% — — — — — — — — — — 60% average discount</p>
        <p class="chart-note">Gaming includes the Switch 2 bundle ROUTINE (9%) — without that bundle, the Gaming average is 28%.</p>
        <p class="chart-source">Source: data-20.json, 20 deals, checked 29 Nov 2026 ~01:15 WIB. Average = mean discount % of deals in the category. This chart always uses all 20 deals, not the current filter.</p>
      </figure>`;
}
