// build/formatMoney.ts — US currency format, one system across the site.
//
// One job: write numbers as $X.XX (thousands commas, decimal point,
// always 2 decimals). Used by cards, chart, hero, and counter — so the
// site never mixes two writing systems (patch F-2 kritik W2:
// Indonesian format $3.943,02 is banned; US format $3,943.02 applies
// EVERYWHERE).

export function formatUSD(amount: number): string {
  const fixed = amount.toFixed(2);
  const [whole, cents] = fixed.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `$${grouped}.${cents}`;
}

export function formatPct(pct: number): string {
  const rounded = Math.round(pct * 10) / 10;
  return `${rounded.toFixed(1)}%`;
}
