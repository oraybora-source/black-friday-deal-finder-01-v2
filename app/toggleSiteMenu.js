// app/toggleSiteMenu.js — mobile navigation drawer.
//
// One job: the "Menu" button in the header (phones only). It opens and
// closes the section navigation as a dropdown under the header; on
// desktop the navigation is always visible and the button is hidden by
// CSS. Tapping a nav link closes the menu again.

(function () {
  'use strict';

  var button = document.getElementById('navMenu');
  var nav = document.getElementById('siteNav');
  var header = document.querySelector('.site-header');
  if (!button || !nav || !header) return;

  function toggleSiteMenu() {
    var open = header.classList.toggle('nav-open');
    button.setAttribute('aria-expanded', String(open));
    button.textContent = open ? 'Close' : 'Menu';
  }

  button.addEventListener('click', toggleSiteMenu);
  nav.addEventListener('click', function (event) {
    if (event.target.closest('a') && header.classList.contains('nav-open')) toggleSiteMenu();
  });
})();
