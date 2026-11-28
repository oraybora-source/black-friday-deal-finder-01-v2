// app/filterDeals.js — search + filter + sort + result count + empty state.
//
// One job: client-side sifting of the receipt cards the build already
// rendered. It never changes a price or a verdict and never loads data
// from outside the page — every card is already in the DOM with its
// facts on data-* attributes.
//
// Groups (one choice each): category (7), store (4), discount (>=25 /
// >=40 / >=50%), verdict (TRUE DEAL / SOLID / ROUTINE / PRICE TRAP).
// Sort (3 chips): "TRUE DEAL first" (default), "Biggest discount",
// "Lowest price". Tie-break, locked (patch F-7 kritik W2): TRUE DEAL
// first, then biggest discount — in Audio, D07 (47%) is the first card.
// Result count is always live: "Showing X of 20 deals".

(function () {
  'use strict';

  var VERDICT_RANK = { 'TRUE DEAL': 0, 'SOLID': 1, 'ROUTINE': 2, 'PRICE TRAP': 3 };
  var TOTAL = 20;

  var dealList = document.getElementById('dealList');
  var searchInput = document.getElementById('searchDeals');
  var resultCount = document.getElementById('resultCount');
  var savedCountWrap = document.getElementById('savedCount');
  var savedCountNum = document.getElementById('savedCountNum');
  var resetButton = document.getElementById('resetFilters');
  var emptyState = document.getElementById('emptyState');
  var emptyTitle = document.getElementById('emptyTitle');
  var emptyHint = document.getElementById('emptyHint');
  var emptyReset = document.getElementById('emptyReset');
  var filterToggle = document.getElementById('filterToggle');
  var finderBar = document.querySelector('.finder-bar');

  // Original DOM order (grouped by category) — restored for the default view.
  var originalOrder = Array.prototype.slice.call(dealList.children);
  var cards = Array.prototype.slice.call(dealList.querySelectorAll('.receipt-card'));
  var headings = Array.prototype.slice.call(dealList.querySelectorAll('.deal-group-heading'));

  var state = {
    query: '',
    category: 'all',
    store: 'all',
    discount: 'all',
    verdict: 'all',
    sort: 'verdict-first',
  };

  function searchDeals(query) {
    state.query = (query || '').trim().toLowerCase();
    applyFilters();
  }

  function dealMatches(deal) {
    if (state.query && deal.dataset.search.indexOf(state.query) === -1) return false;
    if (state.category !== 'all' && deal.dataset.category !== state.category) return false;
    if (state.store !== 'all' && deal.dataset.store !== state.store) return false;
    if (state.discount !== 'all' && Number(deal.dataset.discount) < Number(state.discount)) return false;
    if (state.verdict !== 'all' && deal.dataset.verdict !== state.verdict) return false;
    return true;
  }

  // Sort comparators. "verdict-first": TRUE DEAL first, tie-break biggest
  // discount (D07 47% first in Audio). "discount": biggest discount first,
  // tie-break lowest price. "price": lowest price first, tie-break biggest
  // discount.
  function sortDealsBestFirst(a, b) {
    if (state.sort === 'discount') {
      return Number(b.dataset.discount) - Number(a.dataset.discount) ||
        Number(a.dataset.price) - Number(b.dataset.price);
    }
    if (state.sort === 'price') {
      return Number(a.dataset.price) - Number(b.dataset.price) ||
        Number(b.dataset.discount) - Number(a.dataset.discount);
    }
    return (VERDICT_RANK[a.dataset.verdict] - VERDICT_RANK[b.dataset.verdict]) ||
      Number(b.dataset.discount) - Number(a.dataset.discount) ||
      Number(a.dataset.price) - Number(b.dataset.price);
  }

  function isDefaultView() {
    return state.query === '' && state.category === 'all' && state.store === 'all' &&
      state.discount === 'all' && state.verdict === 'all' && state.sort === 'verdict-first';
  }

  function renderResultCount(n) {
    resultCount.textContent = 'Showing ' + n + ' of ' + TOTAL + ' deals';
    var saved = window.TruePriceSaved ? window.TruePriceSaved.count() : 0;
    if (saved > 0) {
      savedCountNum.textContent = String(saved);
      savedCountWrap.hidden = false;
    } else {
      savedCountWrap.hidden = true;
    }
    var anyFilter = !isDefaultView();
    resetButton.hidden = !anyFilter;
  }

  function renderEmptyState() {
    var q = state.query;
    if (q) {
      emptyTitle.textContent = 'No deals match "' + q + '"';
      emptyHint.textContent = 'Try loosening the filters — drop the verdict filter, or search “TV”, “Sony”, “Garmin”.';
    } else {
      emptyTitle.textContent = 'No deals match these filters';
      emptyHint.textContent = 'Try loosening the filters — start by dropping the verdict or discount filter, then search again.';
    }
  }

  function applyFilters() {
    var visible = cards.filter(dealMatches);
    var visibleSet = new Set(visible);
    var flat = !isDefaultView();
    if (flat) {
      // Flat sorted view: headings hidden, cards re-appended in sort order.
      headings.forEach(function (h) { h.hidden = true; });
      visible.slice().sort(sortDealsBestFirst).forEach(function (card) { dealList.appendChild(card); });
      cards.forEach(function (card) { card.hidden = !visibleSet.has(card); });
    } else {
      // Default view: original grouped order restored.
      originalOrder.forEach(function (node) { dealList.appendChild(node); });
      headings.forEach(function (h) { h.hidden = false; });
      cards.forEach(function (card) { card.hidden = false; });
    }
    emptyState.hidden = visible.length !== 0;
    if (visible.length === 0) renderEmptyState();
    renderResultCount(visible.length);
  }

  function setChipPressed(group, value) {
    document.querySelectorAll('.chip[data-group="' + group + '"]').forEach(function (c) {
      c.setAttribute('aria-pressed', c.dataset.value === value ? 'true' : 'false');
    });
  }

  function setSortPressed(sort) {
    document.querySelectorAll('.chip-sort').forEach(function (c) {
      c.setAttribute('aria-pressed', c.dataset.sort === sort ? 'true' : 'false');
    });
  }

  function filterDealsByCategoryStoreDiscountVerdict(group, value) {
    state[group] = value;
    setChipPressed(group, value);
    applyFilters();
  }

  function resetFilters() {
    state.query = '';
    state.category = 'all';
    state.store = 'all';
    state.discount = 'all';
    state.verdict = 'all';
    state.sort = 'verdict-first';
    searchInput.value = '';
    ['category', 'store', 'discount', 'verdict'].forEach(function (g) { setChipPressed(g, 'all'); });
    setSortPressed('verdict-first');
    applyFilters();
  }

  function toggleDealDetail(button) {
    var panel = document.getElementById(button.dataset.detailTarget || ('detail-' + button.dataset.detail));
    if (!panel) return;
    var open = panel.hidden;
    panel.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    button.textContent = open ? 'Hide the detail' : 'Why this verdict';
  }

  // Expose the pieces the other app modules call (chart explore + save count).
  window.TruePriceFilter = {
    applyFilters: applyFilters,
    resetFilters: resetFilters,
    setFilter: filterDealsByCategoryStoreDiscountVerdict,
    renderResultCount: renderResultCount,
    getState: function () { return state; },
  };

  // Wire up: chips, sort chips, search, reset, detail toggles, mobile filter drawer.
  document.querySelectorAll('.chip[data-group]').forEach(function (c) {
    c.addEventListener('click', function () {
      filterDealsByCategoryStoreDiscountVerdict(c.dataset.group, c.dataset.value);
    });
  });
  document.querySelectorAll('.chip-sort').forEach(function (c) {
    c.addEventListener('click', function () {
      state.sort = c.dataset.sort;
      setSortPressed(c.dataset.sort);
      applyFilters();
    });
  });
  searchInput.addEventListener('input', function () { searchDeals(searchInput.value); });
  resetButton.addEventListener('click', resetFilters);
  emptyReset.addEventListener('click', resetFilters);
  document.addEventListener('click', function (event) {
    var button = event.target.closest('[data-detail]');
    if (button) toggleDealDetail(button);
  });
  if (filterToggle) {
    filterToggle.addEventListener('click', function () {
      var open = finderBar.classList.toggle('filters-open');
      filterToggle.setAttribute('aria-expanded', String(open));
      filterToggle.textContent = open ? 'Close' : 'Filter';
    });
  }

  renderResultCount(TOTAL);
})();
