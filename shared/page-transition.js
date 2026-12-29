/* NUSA smooth page transition DEV v55. Visual-only; no app/backend state changes. */
(() => {
  'use strict';
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const style = document.createElement('style');
  style.textContent = `
    html.nusa-transition-ready body { opacity: 1; }
    body { opacity: 0; transition: opacity ${reduceMotion ? '0ms' : '160ms'} ease-out; }
    body.nusa-page-enter { opacity: 1; }
    body.nusa-page-leave { opacity: 0; }
    @media (prefers-reduced-motion: reduce) { body { transition: none !important; } }
  `;
  document.head.appendChild(style);
  const ready = () => {
    document.documentElement.classList.add('nusa-transition-ready');
    requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('nusa-page-enter')));
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready, { once: true });
  else ready();

  // Fade only for internal navigation between the main hub and module pages.
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const anchor = event.target && event.target.closest ? event.target.closest('a[href]') : null;
    if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download')) return;
    let target;
    try { target = new URL(anchor.href, window.location.href); } catch (_) { return; }
    if (target.origin !== window.location.origin) return;
    const currentIsModule = /\/modules\//.test(window.location.pathname);
    const targetIsModule = /\/modules\//.test(target.pathname);
    const hubToModule = !currentIsModule && targetIsModule;
    const moduleToHub = currentIsModule && !targetIsModule && /index\.html?$/.test(target.pathname);
    if (!hubToModule && !moduleToHub) return;
    if (reduceMotion || event.defaultPrevented) return;
    event.preventDefault();
    document.body.classList.remove('nusa-page-enter');
    document.body.classList.add('nusa-page-leave');
    window.setTimeout(() => { window.location.href = target.href; }, 140);
  }, true);
})();
