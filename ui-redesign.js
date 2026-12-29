/* NUSA Module UI System v35 — responsive visual layer.
   Loaded AFTER each module's own stylesheet. No behavior or backend logic. */
:root {
  --nusa-ui-bg: #efecff;
  --nusa-ui-panel: #fbfaff;
  --nusa-ui-ink: #302a48;
  --nusa-ui-muted: #77728d;
  --nusa-ui-purple: #8766ed;
  --nusa-ui-purple-dark: #7050d5;
  --nusa-ui-border: rgba(255,255,255,.94);
  --nusa-ui-shadow: 0 8px 24px rgba(105,91,157,.10), 0 2px 7px rgba(105,91,157,.06);
}
html, body { min-height:100%; max-width:100%; overflow-x:clip; }
body {
  color:var(--nusa-ui-ink);
  background:
    radial-gradient(ellipse at 12% 0%, rgba(255,255,255,.82), transparent 34rem),
    linear-gradient(145deg,#f1eeff 0%,#ebe8fb 55%,#f5f2ff 100%);
}
button, a, input, select, textarea { -webkit-tap-highlight-color:transparent; }
button:focus-visible, a:focus-visible, input:focus-visible, select:focus-visible {
  outline:3px solid rgba(135,102,237,.45); outline-offset:3px;
}
.app-shell {
  width:min(100% - 28px, 1180px);
  max-width:1180px;
  margin-inline:auto;
  min-width:0;
}
.topbar, .nusa-topbar {
  position:sticky; top:0; z-index:80;
  border:1px solid rgba(255,255,255,.88);
  border-top:0;
  border-radius:0 0 20px 20px;
  background:rgba(249,247,255,.91);
  box-shadow:0 5px 20px rgba(105,91,157,.08);
  backdrop-filter:blur(16px); -webkit-backdrop-filter:blur(16px);
}
.topbar { padding:10px 14px; }
.topbar-left, .topbar-right, .topbar-actions { min-width:0; gap:8px; }
.brand h1, .brand-title { color:#302a48; font-weight:850; letter-spacing:-.025em; }
.brand-logo-img, .nusa-logo-wrap img { object-fit:contain; }
.icon-btn, .tb-pill, .star-pill, .tb-star {
  border-radius:14px;
  transition:transform .16s ease, box-shadow .16s ease;
}
.icon-btn:active, .tb-pill:active, .star-pill:active { transform:scale(.96); }
.hero-card, .profile-panel, .feature-card, .stat-card, .stage-card,
.nusa-mod-card, .nusa-level-card, .nusa-trophy-strip, .menu-card {
  border:1px solid var(--nusa-ui-border);
  box-shadow:var(--nusa-ui-shadow);
}
.hero-card {
  border-radius:25px;
  background:linear-gradient(145deg,rgba(255,255,255,.94),rgba(248,246,255,.96));
}
.hero-text h2, .section-head h3 { color:var(--nusa-ui-ink); letter-spacing:-.025em; }
.hero-text p, .section-head p, .stat-label, .feature-card p { color:var(--nusa-ui-muted); }
.stat-card, .feature-card, .step-item, .stage-card, .profile-panel {
  border-radius:19px;
}
.feature-card, .stat-card, .step-item {
  background:linear-gradient(145deg,#fff,#f8f6ff);
}
.btn, .btn-primary, .btn-cta, .nusa-cta, .mod-cta-btn {
  border-radius:13px;
  font-weight:800;
  transition:transform .16s ease, box-shadow .16s ease;
}
.btn:active, .btn-primary:active, .btn-cta:active, .mod-cta-btn:active { transform:scale(.98); }
.btn-primary, .btn-cta {
  box-shadow:0 6px 15px rgba(126,94,229,.20);
}
.menu-grid, .feature-grid, .steps-grid, .stats-grid, .nusa-modules-grid, .nusa-level-grid {
  min-width:0;
}
.feature-card, .menu-card, .nusa-mod-card, .nusa-level-card {
  min-width:0;
  overflow-wrap:anywhere;
}
.view, main, section, .kid-world, .kid-scroll-area, .main-scroll {
  min-width:0;
}
img, svg, video, canvas { max-width:100%; }
.app-footer, .nusa-footer-note { color:var(--nusa-ui-muted); }

/* Four common module dashboards: flexible card grids */
@media (min-width: 681px) {
  .feature-grid, .menu-grid { grid-template-columns:repeat(4,minmax(0,1fr)); }
  .stats-grid { grid-template-columns:repeat(4,minmax(0,1fr)); }
  .steps-grid { grid-template-columns:repeat(4,minmax(0,1fr)); }
  .hero-landing { display:grid; grid-template-columns:minmax(0,1.35fr) minmax(220px,.65fr); align-items:center; gap:24px; }
  .hero-logo-wrap { max-width:100%; }
  .nusa-modules-grid, .nusa-level-grid { grid-template-columns:repeat(3,minmax(0,1fr)); }
}
@media (min-width: 1050px) {
  .app-shell { width:min(100% - 48px,1180px); }
  .feature-grid, .menu-grid { gap:18px; }
  .hero-card { padding:clamp(22px,2.6vw,34px); }
}
@media (min-width: 681px) and (max-width: 900px) {
  .feature-grid, .menu-grid, .nusa-modules-grid, .nusa-level-grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
  .stats-grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
  .steps-grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
}
/* 4 Bahasa module uses its own tablet shell and level cards */
.tablet-shell { width:min(100% - 28px,1240px); max-width:1240px; margin-inline:auto; }
.tablet-screen { width:100%; min-width:0; border-radius:28px; overflow:hidden; }
.kid-scroll-area { max-width:100%; }
.nusa-mod-card, .nusa-level-card { border-radius:20px; }
.view-nav-bar { max-width:100%; }

/* Coloring module: keep drawing surface and tools usable without forcing desktop widths */
.nusa-topbar { padding-inline:clamp(10px,2vw,24px); }
.main-scroll { width:min(100%,1180px); margin-inline:auto; }
.sub-banner { border-radius:20px; }
.studio-workspace-bottom { min-width:0; }
.studio-workspace-bottom .canvas-col, .canvas-card { min-width:0; max-width:100%; }
.paint-canvas { max-width:100%; touch-action:pan-y; }
.tool-rail-bottom { max-width:100%; }

/* Mobile first: one-column lesson flows, full-width controls */
@media (max-width: 680px) {
  .app-shell { width:calc(100% - 20px); }
  .topbar, .nusa-topbar { border-radius:0 0 16px 16px; padding:8px 9px; }
  .brand h1 { font-size:clamp(.78rem,3.2vw,.96rem); }
  .topbar-right, .topbar-actions { gap:5px; }
  .icon-btn, .tb-pill, .star-pill { min-height:38px; }
  .hero-card { border-radius:20px; padding:16px; }
  .hero-landing { grid-template-columns:minmax(0,1fr); gap:14px; }
  .hero-logo-wrap { max-width:150px; margin-inline:auto; }
  .hero-text h2 { font-size:clamp(1.25rem,5.4vw,1.8rem); line-height:1.18; }
  .hero-text p { font-size:.88rem; line-height:1.55; }
  .stats-grid { grid-template-columns:repeat(2,minmax(0,1fr)); gap:9px; }
  .feature-grid, .menu-grid, .steps-grid, .nusa-modules-grid, .nusa-level-grid {
    grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px;
  }
  .feature-card, .menu-card, .nusa-mod-card, .nusa-level-card { border-radius:16px; padding:12px; }
  .feature-card h4 { font-size:.92rem; }
  .feature-card p { font-size:.78rem; line-height:1.4; }
  .step-item { padding:11px; }
  .btn, .btn-primary, .btn-secondary, .btn-cta, .btn-ghost, .mod-cta-btn {
    min-height:42px; max-width:100%; white-space:normal;
  }
  .tablet-shell { width:calc(100% - 12px); }
  .tablet-screen { border-radius:19px; }
  .kid-scroll-area { padding-inline:10px; }
  .nusa-topbar { gap:6px; }
  .topbar-actions { flex-wrap:wrap; justify-content:flex-end; }
  .main-scroll { padding-inline:8px; }
  .studio-workspace-bottom { display:flex; flex-direction:column; }
  .studio-workspace-bottom .canvas-col { width:100%; }
  .paint-canvas { width:100%; height:auto; aspect-ratio:1/1; }
}
@media (max-width: 390px) {
  .app-shell { width:calc(100% - 14px); }
  .topbar { padding:7px 6px; }
  .topbar-right { gap:4px; }
  .icon-btn { min-width:34px; padding:6px; }
  .feature-grid, .menu-grid, .steps-grid, .nusa-modules-grid, .nusa-level-grid { gap:8px; }
  .stats-grid { gap:7px; }
  .hero-card { padding:13px; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { scroll-behavior:auto !important; animation-duration:.01ms !important; animation-iteration-count:1 !important; transition-duration:.01ms !important; }
}


/* NUSA Module Header Compact v53 — keep logo and controls on one compact row on phones */
.topbar, .nusa-topbar {
  box-sizing: border-box;
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-height: 0;
  padding: 7px 9px;
  margin-bottom: 10px;
}
.topbar-left { flex: 1 1 auto; min-width: 0; overflow: hidden; }
.topbar-right, .topbar-actions {
  flex: 0 0 auto;
  display: flex;
  flex-wrap: nowrap !important;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  min-width: 0;
}
.brand { min-width: 0; gap: 6px; }
.brand h1, .brand-title {
  min-width: 0;
  max-width: clamp(74px, 26vw, 180px);
  font-size: clamp(.76rem, 3vw, .98rem) !important;
  line-height: 1.12;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.brand-logo-img, .nusa-logo-wrap img { width: 32px; height: 32px; flex: 0 0 32px; }
.topbar .icon-btn, .topbar .tb-pill, .topbar .star-pill, .topbar .tb-star,
.nusa-topbar .icon-btn, .nusa-topbar .tb-pill, .nusa-topbar .star-pill, .nusa-topbar .tb-star {
  box-sizing: border-box;
  min-width: 32px;
  width: auto;
  min-height: 34px;
  height: 36px;
  padding: 4px 7px;
  border-radius: 12px;
  font-size: .95rem;
  flex: 0 0 auto;
}
.topbar .star-pill, .topbar .tb-star, .nusa-topbar .star-pill, .nusa-topbar .tb-star { padding-inline: 8px; gap: 3px; }
@media (max-width: 390px) {
  .topbar, .nusa-topbar { gap: 4px; padding: 6px 6px; border-radius: 0 0 12px 12px; }
  .topbar-left, .topbar-right, .topbar-actions { gap: 3px; }
  .brand h1, .brand-title { max-width: clamp(64px, 22vw, 100px); font-size: .75rem !important; }
  .brand-logo-img, .nusa-logo-wrap img { width: 29px; height: 29px; flex-basis: 29px; }
  .topbar .icon-btn, .topbar .tb-pill, .topbar .star-pill, .topbar .tb-star,
  .nusa-topbar .icon-btn, .nusa-topbar .tb-pill, .nusa-topbar .star-pill, .nusa-topbar .tb-star { min-width: 29px; height: 32px; min-height: 32px; padding: 3px 5px; font-size: .86rem; }
}


/* Restored shared module navigation v54 (from approved nav patch) */
.nusa-bottom-nav {
  position: fixed;
  z-index: 9999;
  left: 50%;
  bottom: max(10px, env(safe-area-inset-bottom));
  transform: translateX(-50%);
  width: min(540px, calc(100vw - 24px));
  box-sizing: border-box;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 3px;
  padding: 7px 8px;
  border: 1px solid rgba(255,255,255,.98);
  border-radius: 23px;
  background: rgba(250,249,255,.95);
  box-shadow: 0 9px 30px rgba(105,91,157,.20), inset 0 1px 0 #fff;
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  font-family: inherit;
}
.nusa-bottom-nav-item {
  min-width: 0;
  min-height: 48px;
  padding: 4px 2px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  border: 0;
  border-radius: 15px;
  background: transparent;
  color: #9894aa;
  text-decoration: none !important;
  font-size: .63rem;
  line-height: 1.15;
  font-weight: 800;
  white-space: nowrap;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.nusa-bottom-nav-item:hover,
.nusa-bottom-nav-item:focus-visible { color: #7555dc; text-decoration: none !important; }
.nusa-bottom-nav-item.is-active {
  color: #7555dc;
  background: #eee9ff;
}
.nusa-bottom-nav-icon { font-size: 1.35rem; line-height: 1.1; }
body { padding-bottom: max(100px, calc(94px + env(safe-area-inset-bottom))) !important; }
@media (min-width: 900px) {
  .nusa-bottom-nav { width: min(540px, calc(100vw - 32px)); }
  .nusa-bottom-nav-item { min-height: 50px; font-size: .68rem; }
}
@media (max-width: 380px) {
  .nusa-bottom-nav { width: calc(100vw - 16px); padding: 6px 5px; gap: 2px; }
  .nusa-bottom-nav-item { font-size: .58rem; border-radius: 12px; }
  .nusa-bottom-nav-icon { font-size: 1.22rem; }
}

