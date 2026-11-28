// app/saveDeal.js — toggle Save/Saved + live saved counter.
//
// One job: saving deals. Click "Save" on a card and the button becomes
// "Saved ✓" (green-tinted background #DCFCE7, dark green text #166534,
// 6,49:1 — patch F-4 kritik W2) and the "· N saved" counter in the
// filter bar goes up. Click again and it unsaves. Saved ids persist in
// localStorage (key trueprice-saved-v2) so the state survives a reload —
// the Shot 1 -> Shot 2 consistency in screenshot-plan.md (same session,
// no reload) holds either way; localStorage is the backup, not the proof.

(function () {
  'use strict';

  var KEY = 'trueprice-saved-v2';

  // In-memory list is the source of truth; localStorage is a best-effort
  // mirror (it can be unavailable — private mode, or file:// in some
  // test harnesses — and the toggle must still work then).
  var memory = (function () {
    try {
      var raw = localStorage.getItem(KEY);
      var ids = raw ? JSON.parse(raw) : [];
      return Array.isArray(ids) ? ids : [];
    } catch (err) {
      return [];
    }
  })();

  function readSaved() {
    return memory.slice();
  }

  function writeSaved(ids) {
    memory = ids.slice();
    try {
      localStorage.setItem(KEY, JSON.stringify(memory));
    } catch (err) {
      // Private mode / storage off: saving still works for this page load.
    }
  }

  function savedDealIds() {
    return readSaved();
  }

  function renderSavedCount() {
    var n = readSaved().length;
    if (window.TruePriceFilter) window.TruePriceFilter.renderResultCount(
      document.querySelectorAll('#dealList .receipt-card:not([hidden])').length,
    );
    return n;
  }

  function paintButton(button, saved) {
    button.setAttribute('aria-pressed', String(saved));
    button.textContent = saved ? 'Saved ✓' : 'Save';
  }

  function saveDeal(id) {
    var ids = readSaved();
    if (ids.indexOf(id) === -1) ids.push(id);
    writeSaved(ids);
    document.querySelectorAll('[data-save="' + id + '"]').forEach(function (b) { paintButton(b, true); });
    renderSavedCount();
  }

  function unsaveDeal(id) {
    writeSaved(readSaved().filter(function (x) { return x !== id; }));
    document.querySelectorAll('[data-save="' + id + '"]').forEach(function (b) { paintButton(b, false); });
    renderSavedCount();
  }

  window.TruePriceSaved = {
    count: function () { return readSaved().length; },
    ids: savedDealIds,
    save: saveDeal,
    unsave: unsaveDeal,
  };

  document.addEventListener('click', function (event) {
    var button = event.target.closest('[data-save]');
    if (!button) return;
    var id = button.dataset.save;
    if (readSaved().indexOf(id) === -1) saveDeal(id);
    else unsaveDeal(id);
  });

  // Restore saved state on load (same deal can appear twice: spotlight + grid).
  readSaved().forEach(function (id) {
    document.querySelectorAll('[data-save="' + id + '"]').forEach(function (b) { paintButton(b, true); });
  });
  renderSavedCount();
})();
