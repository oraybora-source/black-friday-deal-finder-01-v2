// app/exploreDiscountChart.js — the discount chart is explorable.
//
// One job: clicking a category bar in the "TV and Audio cut deepest"
// chart filters the deal grid to that category (and scrolls to it).
// Clicking the same bar again releases the filter. The chart is a tool,
// not a picture: every bar is a way into that category's deals.

(function () {
  'use strict';

  function exploreDiscountChart() {
    document.querySelectorAll('.chart-bar').forEach(function (bar) {
      bar.addEventListener('click', function () {
        if (!window.TruePriceFilter) return;
        var category = bar.dataset.category;
        var current = window.TruePriceFilter.getState().category;
        window.TruePriceFilter.setFilter('category', current === category ? 'all' : category);
        document.getElementById('deals').scrollIntoView({ behavior: 'smooth' });
      });
    });
  }

  window.TruePriceChart = { explore: exploreDiscountChart };
  exploreDiscountChart();
})();
