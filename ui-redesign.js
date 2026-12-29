/* NUSA UI structural redesign v34 — student profile navigation fix.
 * Preserves original hub.js and backend API behavior.
 */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const hub = $('studentHub');
  const dashboard = $('teacherDashboard');
  if (!hub) return;

  const hero = hub.querySelector('.hero');
  const overview = $('homeOverview');
  const worlds = $('worldsSection');
  const learnHeading = $('learnPageHeading');
  const profilePage = $('studentProfilePage');
  const nav = $('studentBottomNav');
  const tabs = Array.from(document.querySelectorAll('.bottom-nav-item'));

  function setTab(tab, opts = {}) {
    const isTeacher = dashboard && !dashboard.classList.contains('hidden');
    if (isTeacher) return;
    const normalized = ['home','learn','games','rewards','profile'].includes(tab) ? tab : 'home';

    const isProfile = normalized === 'profile';
    if (hero) hero.classList.toggle('view-hidden', normalized !== 'home');
    if (overview) overview.classList.toggle('view-hidden', normalized !== 'home');
    if (profilePage) profilePage.classList.toggle('view-hidden', !isProfile);
    if (worlds) worlds.classList.toggle('view-hidden', !['learn','games'].includes(normalized));
    if (learnHeading) {
      learnHeading.classList.toggle('view-hidden', !['learn','games'].includes(normalized));
      const h2 = learnHeading.querySelector('h2');
      const p = learnHeading.querySelector('p');
      if (h2) h2.textContent = normalized === 'games' ? 'Let’s Play a Game!' : 'What do you want to learn?';
      if (p) p.textContent = normalized === 'games'
        ? 'Pilih permainan logika dan puzzle untuk mengasah kemampuanmu.'
        : 'Pilih modul, selesaikan aktivitas, dan kumpulkan bintang.';
    }
    if (normalized === 'games') {
      const cards = worlds ? Array.from(worlds.querySelectorAll('.world-card')) : [];
      cards.forEach(card => {
        const moduleName = (card.dataset.module || '').toLowerCase();
        card.classList.toggle('view-hidden', !['logika','berhitung'].includes(moduleName));
      });
    } else if (worlds) {
      worlds.querySelectorAll('.world-card').forEach(card => card.classList.remove('view-hidden'));
    }

    tabs.forEach(button => {
      const active = button.dataset.tab === normalized;
      button.classList.toggle('is-active', active);
      if (active) button.setAttribute('aria-current','page');
      else button.removeAttribute('aria-current');
    });

    if (normalized === 'rewards') {
      const trophy = $('btnTrophy');
      if (trophy) trophy.click();
      // Keep the child on the home screen after opening the existing trophy dialog.
      if (hero) hero.classList.remove('view-hidden');
      if (overview) overview.classList.remove('view-hidden');
      if (worlds) worlds.classList.add('view-hidden');
    } else if (normalized === 'profile') {
      // Open the actual student profile page; do not launch the nickname dialog.
      if (profilePage) profilePage.classList.remove('view-hidden');
      if (hero) hero.classList.add('view-hidden');
      if (overview) overview.classList.add('view-hidden');
      if (learnHeading) learnHeading.classList.add('view-hidden');
      if (worlds) worlds.classList.add('view-hidden');
      if (typeof window.NUSA_RENDER_STUDENT_PROFILE === 'function') {
        window.NUSA_RENDER_STUDENT_PROFILE();
      }
    }
    if (!opts.noScroll) window.scrollTo({top:0,behavior:'smooth'});
  }

  tabs.forEach(button => button.addEventListener('click', () => setTab(button.dataset.tab)));
  document.querySelectorAll('[data-open-tab]').forEach(button => {
    button.addEventListener('click', () => setTab(button.dataset.openTab));
  });

  // If the existing application switches into teacher dashboard, hide child navigation.
  if (dashboard && nav) {
    const observer = new MutationObserver(() => {
      const teacherVisible = !dashboard.classList.contains('hidden');
      nav.classList.toggle('view-hidden', teacherVisible);
    });
    observer.observe(dashboard, {attributes:true,attributeFilter:['class']});
  }
  setTab('home',{noScroll:true});
})();
