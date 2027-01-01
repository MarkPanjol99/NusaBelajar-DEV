(function (global) {
  'use strict';

  const CERT_DEFAULTS = {
    schoolName: 'TK Ceria • NUSA Belajar',
    city: 'Kota Pasuruan',
    modules: {
      indo:       { title: 'Bahasa Indonesia', badge: '🇮🇩' },
      inggris:    { title: 'Bahasa Inggris',   badge: '🇬🇧' },
      jawa:       { title: 'Bahasa Jawa',      badge: '🏛️' },
      arab:       { title: 'Bahasa Arab',      badge: '🌙' },
      membaca:    { title: 'Ayo Membaca',      badge: '📖' },
      menulis:    { title: 'Ayo Menulis',      badge: '✏️' },
      berhitung:  { title: 'Ayo Berhitung',    badge: '🔢' },
      menggambar: { title: 'Ayo Menggambar',   badge: '🎨' },
      mewarnai:   { title: 'Ayo Mewarnai',     badge: '🖍️' },
      mengaji:    { title: 'Ayo Mengaji',      badge: '🕌' }
    }
  };

  function getStudentMeta() {
    try {
      const s = JSON.parse(sessionStorage.getItem('sesi_3bahasa_v3') || 'null')
        || JSON.parse(localStorage.getItem('nusa_session_v1') || 'null');
      if (s) {
        return {
          name: String(s.nama || s.username || 'Ananda Hebat').trim(),
          id: String(s.id || '001').replace(/[^a-zA-Z0-9]/g, '').slice(-6).toUpperCase() || '001'
        };
      }
    } catch (e) {}
    return { name: 'Ananda Hebat', id: '001' };
  }

  function evaluateModule(moduleKey, levelList, getStarsFn) {
    const items = Array.isArray(levelList) ? levelList : [];
    const totalLevels = items.length;
    if (!totalLevels) {
      return { unlocked: false, doneLevels: 0, totalLevels: 0, stars: 0, maxStars: 0 };
    }
    let doneLevels = 0;
    let stars = 0;
    items.forEach((item, idx) => {
      const key = typeof item === 'string' ? item : (item && (item.id || item.key || idx));
      const b = Math.max(0, Number(getStarsFn(key, idx) || 0));
      if (b > 0) doneLevels += 1;
      stars += Math.min(3, b);
    });
    return {
      unlocked: doneLevels === totalLevels,
      doneLevels,
      totalLevels,
      stars,
      maxStars: totalLevels * 3
    };
  }

  function ensureModal() {
    if (document.getElementById('nusaCertModal')) return;

    const style = document.createElement('style');
    style.id = 'nusaCertSharedStyle';
    style.textContent = `
      #nusaCertModal { position:fixed; inset:0; z-index:9999; display:none; align-items:center; justify-content:center; padding:16px; background:rgba(15,23,42,.58); backdrop-filter:blur(6px); }
      #nusaCertModal.is-open { display:flex; }
      .nusa-cert-sheet { width:min(820px,100%); background:#fffdf7; border:8px solid #f59e0b; outline:3px solid #fde68a; border-radius:24px; padding:30px 34px; box-shadow:0 24px 60px rgba(15,23,42,.28); text-align:center; font-family:'Nunito',sans-serif; color:#1e293b; box-sizing:border-box; }
      .nusa-cert-kicker { font-size:.78rem; font-weight:900; letter-spacing:.14em; text-transform:uppercase; color:#b45309; }
      .nusa-cert-heading { margin:6px 0 4px; font-family:'Fredoka','Nunito',sans-serif; font-size:1.95rem; color:#0f172a; }
      .nusa-cert-sub { margin:0; color:#64748b; font-weight:700; }
      .nusa-cert-name { margin:16px auto 8px; padding:6px 24px; display:inline-block; border-bottom:3px dashed #f59e0b; font-family:'Fredoka','Nunito',sans-serif; font-size:2rem; color:#4f46e5; }
      .nusa-cert-mod { font-size:1.25rem; font-weight:900; color:#0f172a; margin:8px 0; }
      .nusa-cert-tier { display:inline-block; padding:5px 14px; border-radius:999px; font-weight:900; font-size:.85rem; background:#fef3c7; color:#92400e; margin-bottom:12px; }
      .nusa-cert-meta { display:flex; flex-wrap:wrap; justify-content:center; gap:12px; margin:12px 0 16px; font-size:.9rem; font-weight:800; color:#334155; }
      .nusa-cert-no { font-size:.76rem; font-weight:800; color:#64748b; margin-bottom:18px; }
      .nusa-cert-actions { display:flex; flex-wrap:wrap; justify-content:center; gap:10px; }
      .nusa-cert-btn { border:0; border-radius:14px; padding:11px 18px; font-weight:900; cursor:pointer; font-family:inherit; font-size:.9rem; }
      .nusa-cert-btn.print { background:#4f46e5; color:#fff; }
      .nusa-cert-btn.close { background:#e2e8f0; color:#0f172a; }
      .nusa-cert-btn-inline { margin-top:8px; border:0; border-radius:999px; padding:6px 12px; background:linear-gradient(135deg,#f59e0b,#d97706); color:#fff; font-family:inherit; font-size:.76rem; font-weight:900; cursor:pointer; }
      @media print {
        body * { visibility:hidden !important; }
        #nusaCertModal, #nusaCertModal * { visibility:visible !important; }
        #nusaCertModal { position:fixed; inset:0; background:#fff; padding:0; display:flex !important; align-items:center; justify-content:center; }
        .nusa-cert-actions { display:none !important; }
        .nusa-cert-sheet { box-shadow:none; width:100%; max-width:none; }
        @page { size:landscape; margin:12mm; }
      }
    `;
    document.head.appendChild(style);

    const wrap = document.createElement('div');
    wrap.id = 'nusaCertModal';
    wrap.innerHTML = `
      <div class="nusa-cert-sheet" role="dialog" aria-modal="true" aria-label="Piagam Modul">
        <div class="nusa-cert-kicker">${CERT_DEFAULTS.schoolName}</div>
        <h2 class="nusa-cert-heading">Piagam Penghargaan</h2>
        <p class="nusa-cert-sub">Diberikan dengan bangga kepada</p>
        <div class="nusa-cert-name" id="certStudent">Ananda Hebat</div>
        <div class="nusa-cert-mod" id="certModule">Modul Belajar</div>
        <div class="nusa-cert-tier">🎖️ Telah Menuntaskan Modul</div>
        <div class="nusa-cert-meta">
          <span id="certLevels">Level: 0/0</span>
          <span id="certStars">Bintang: 0/0</span>
          <span id="certDate">Tanggal: -</span>
        </div>
        <div class="nusa-cert-no" id="certNo">No: -</div>
        <div class="nusa-cert-actions">
          <button type="button" class="nusa-cert-btn print" onclick="window.print()">🖨️ Cetak / Simpan PDF</button>
          <button type="button" class="nusa-cert-btn close" id="btnCloseCert">Tutup</button>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);
    wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
    wrap.querySelector('#btnCloseCert').addEventListener('click', close);
  }

  function open(moduleKey, status, customMeta) {
    ensureModal();
    const meta = Object.assign({ title: moduleKey, badge: '🏅' }, CERT_DEFAULTS.modules[moduleKey] || {}, customMeta || {});
    const student = getStudentMeta();
    const now = new Date();
    const today = now.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

    document.getElementById('certStudent').textContent = student.name;
    document.getElementById('certModule').textContent = `${meta.badge} ${meta.title}`;
    document.getElementById('certLevels').textContent = `Tuntas: ${status.doneLevels}/${status.totalLevels} Level`;
    document.getElementById('certStars').textContent = `Bintang: ${status.stars}/${status.maxStars}`;
    document.getElementById('certDate').textContent = `${CERT_DEFAULTS.city}, ${today}`;
    document.getElementById('certNo').textContent = `No. Piagam: NUSA-${String(moduleKey).toUpperCase()}-${now.getFullYear()}-${student.id}`;
    document.getElementById('nusaCertModal').classList.add('is-open');
  }

  function close() {
    const el = document.getElementById('nusaCertModal');
    if (el) el.classList.remove('is-open');
  }

  global.NusaCertificates = { evaluate: evaluateModule, open, close };
})(window);
