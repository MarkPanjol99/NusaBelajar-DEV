/* NUSA module bottom navigation v36.
 * Module pages route all five tabs to the main NUSA home screen.
 * Query handling is provided by ui-redesign.js on the main page.
 */
(() => {
  'use strict';
  const nav = document.getElementById('nusaModuleBottomNav');
  if (!nav) return;
  const links = nav.querySelectorAll('[data-nusa-tab]');
  const path = window.location.pathname;
  links.forEach(link => {
    const tab = link.dataset.nusaTab;
    link.addEventListener('click', () => {
      try { sessionStorage.setItem('nusa:returnTab', tab); } catch (_) {}
    });
  });
  // Current module is a Learn destination; leave Learn visibly selected.
  nav.querySelectorAll('.nusa-bottom-nav-item').forEach(link => {
    const active = link.dataset.nusaTab === 'learn';
    link.classList.toggle('is-active', active);
    if (active) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
})();
