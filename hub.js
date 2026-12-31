(() => {
  const SESSION_KEY = "nusa_session_v1";
  const LOCAL_DB_KEY = "nusa_local_db_v1";
  const API_URL = ((window.NUSA_CONFIG && window.NUSA_CONFIG.API_URL) || "").trim();
  const IS_ONLINE = /^https?:\/\//i.test(API_URL);

  const ALL_MODULES = [
    { id: "membaca", label: "Membaca", icon: "📖" },
    { id: "menulis", label: "Menulis", icon: "✏️" },
    { id: "berhitung", label: "Berhitung", icon: "🔢" },
    { id: "menggambar", label: "Menggambar", icon: "🎨" },
    { id: "mewarnai", label: "Mewarnai", icon: "🖌️" },
    { id: "mengaji", label: "Mengaji", icon: "🕌" },
    { id: "bahasa", label: "4 Bahasa", icon: "🌍" },
    { id: "logika", label: "Logika", icon: "🧩" }
  ];
  const MODULE_IDS = ALL_MODULES.map((m) => m.id);

  // Escape all untrusted text before inserting it into HTML templates.
  function escapeHTML(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  const TROPHIES = [
    { id: "t1", icon: "🌱", name: "Pemula Hebat", need: 1 },
    { id: "t2", icon: "⭐", name: "Bintang Ceria", need: 5 },
    { id: "t3", icon: "🏅", name: "Rajin Belajar", need: 10 },
    { id: "t4", icon: "👑", name: "Juara PAUD", need: 15 },
    { id: "t5", icon: "🚀", name: "Master NUSA", need: 20 }
  ];

  function emptyStars() {
    const obj = {};
    MODULE_IDS.forEach((m) => { obj[m] = 0; });
    return obj;
  }

  const DEFAULT_LOCAL_DB = {
    sfx: true,
    admins: [
      { id: "admin_1", nama: "Administrator", username: "admin", password: "admin123", email: "admin@tkceria.biz.id", avatar: "🛡️", role: "admin", aksesModul: ["ALL"] }
    ],
    teachers: [
      { id: "guru_1", nama: "Guru Kelas A", username: "guru1", password: "guru123", kelas: "Kelas A", avatar: "👩‍🏫", role: "guru", aksesModul: ["ALL"] }
    ],
    students: [
      { id: "siswa_elena", nama: "Elena", username: "elena", password: "1111", kelas: "Kelas A", guruId: "guru_1", avatar: "👧", aksesModul: ["ALL"], stars: emptyStars() },
      { id: "siswa_syihab", nama: "Syihab", username: "syihab", password: "2222", kelas: "Kelas A", guruId: "guru_1", avatar: "👦", aksesModul: ["ALL"], stars: emptyStars() }
    ]
  };

  let teacherPreviewMode = false;
  let cachedTeachers = [];
  let cachedAdmins = [];
  let cachedRekap = [];
  let headerPhotoForStudentId = "";
  let headerPhotoRequestId = "";
  let headerPhotoDataUrl = "";
  let headerPhotoRequestSeq = 0;

  async function updateStudentHeaderProfile(sess) {
    const button = document.getElementById("studentHeaderProfile");
    const photoEl = document.getElementById("studentHeaderPhoto");
    const fallbackEl = document.getElementById("studentHeaderAvatarFallback");
    const nameEl = document.getElementById("studentHeaderName");
    const isStudent = !!(sess && ["siswa", "student", "anak"].includes(String(sess.role || "").toLowerCase()));
    button?.classList.toggle("hidden", !isStudent);
    if (!isStudent) {
      if (photoEl) { photoEl.removeAttribute("src"); photoEl.classList.add("hidden"); }
      if (fallbackEl) fallbackEl.classList.remove("hidden");
      return;
    }
    if (nameEl) nameEl.textContent = String(sess.nama || "Profil").trim().split(/\s+/)[0].slice(0, 16) || "Profil";
    if (fallbackEl) { fallbackEl.textContent = String(sess.avatar || "🧒"); fallbackEl.classList.remove("hidden"); }
    if (photoEl) { photoEl.onerror = () => { photoEl.removeAttribute("src"); photoEl.classList.add("hidden"); fallbackEl?.classList.remove("hidden"); }; }
    if (headerPhotoForStudentId === String(sess.id || "") && headerPhotoDataUrl) {
      if (photoEl) { photoEl.src = headerPhotoDataUrl; photoEl.classList.remove("hidden"); }
      if (fallbackEl) fallbackEl.classList.add("hidden");
      return;
    }
    if (!IS_ONLINE || !sess.id || !sess.sessionToken || headerPhotoRequestId === String(sess.id)) return;
    const requestId = String(sess.id);
    headerPhotoRequestId = requestId;
    const seq = ++headerPhotoRequestSeq;
    try {
      const res = await apiCall({ action: "get_student_photo", actorId: sess.id, userId: sess.id });
      if (seq !== headerPhotoRequestSeq || String(loadSession()?.id || "") !== requestId) return;
      if (res && res.ok && res.photoDataUrl) {
        headerPhotoForStudentId = requestId;
        headerPhotoDataUrl = res.photoDataUrl;
        if (photoEl) { photoEl.src = headerPhotoDataUrl; photoEl.classList.remove("hidden"); }
        if (fallbackEl) fallbackEl.classList.add("hidden");
      }
    } catch (err) {
      console.warn("Foto header siswa tidak dapat dimuat:", err);
    } finally {
      if (headerPhotoRequestId === requestId) headerPhotoRequestId = "";
    }
  }

  function normUsername(val) {
    return String(val || "").trim().toLowerCase().replace(/\s+/g, "");
  }

  function normalizeDateStr(val) {
    const s = String(val || "").trim().slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : "";
  }

  function todayDateStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function isExpiredDate(dateStr) {
    const exp = normalizeDateStr(dateStr);
    if (!exp) return false;
    return todayDateStr() > exp;
  }

  function formatTanggalIndo(dateStr) {
    const exp = normalizeDateStr(dateStr);
    if (!exp) return "";
    const parts = exp.split("-").map(Number);
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    return dt.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
  }

  function formatAktifBadge(dateStr) {
    const exp = normalizeDateStr(dateStr);
    if (!exp) {
      return `<span style="display:inline-block;padding:2px 8px;border-radius:999px;background:#ecfdf5;color:#047857;font-size:0.72rem;font-weight:800;">♾️ Aktif Selamanya</span>`;
    }
    const today = todayDateStr();
    const tglLabel = formatTanggalIndo(exp);
    if (today > exp) {
      return `<span style="display:inline-block;padding:2px 8px;border-radius:999px;background:#fee2e2;color:#b91c1c;font-size:0.72rem;font-weight:800;">⛔ Kedaluwarsa (${tglLabel})</span>`;
    }
    const p1 = today.split("-").map(Number);
    const p2 = exp.split("-").map(Number);
    const diffDays = Math.round((new Date(p2[0], p2[1] - 1, p2[2]) - new Date(p1[0], p1[1] - 1, p1[2])) / 86400000);
    if (diffDays <= 7) {
      const sisa = diffDays === 0 ? "hari ini" : `sisa ${diffDays} hr`;
      return `<span style="display:inline-block;padding:2px 8px;border-radius:999px;background:#fef3c7;color:#b45309;font-size:0.72rem;font-weight:800;">⏳ s.d. ${tglLabel} (${sisa})</span>`;
    }
    return `<span style="display:inline-block;padding:2px 8px;border-radius:999px;background:#dcfce7;color:#15803d;font-size:0.72rem;font-weight:800;">✅ Aktif s.d. ${tglLabel}</span>`;
  }


  function getPass(obj) {
    return String((obj && (obj.password || obj.pin)) || "");
  }

  function normalizeAkses(raw, role) {
    if (role === "admin" || role === "guru") return ["ALL"];
    if (Array.isArray(raw)) {
      const clean = raw.map((x) => String(x || "").trim().toLowerCase()).filter((x) => x === "all" || MODULE_IDS.includes(x));
      return clean.includes("all") ? ["ALL"] : Array.from(new Set(clean));
    }
    const text = String(raw || "").trim();
    if (!text) return [];
    if (text.toUpperCase() === "ALL") return ["ALL"];
    const clean = text.split(",").map((x) => x.trim().toLowerCase()).filter((x) => x === "all" || MODULE_IDS.includes(x));
    return clean.includes("all") ? ["ALL"] : Array.from(new Set(clean));
  }

  function punyaAksesModul(sess, modulId) {
    if (!sess) return false;
    if (sess.role === "admin" || sess.role === "guru") return true;
    const list = normalizeAkses(sess.aksesModul, sess.role);
    return list.includes("ALL") || list.includes(String(modulId || "").toLowerCase());
  }

  function formatAksesRingkas(aksesArr) {
    const arr = normalizeAkses(aksesArr, "siswa");
    if (arr.includes("ALL")) return "Semua (8 modul)";
    if (!arr.length) return "Belum ada izin";
    return arr.map((id) => ALL_MODULES.find((m) => m.id === id)?.label || id).join(", ");
  }

  function readCheckedModules(containerId) {
    const box = document.getElementById(containerId);
    if (!box) return [];
    return Array.from(box.querySelectorAll('input[type="checkbox"]:checked')).map((el) => el.value);
  }

  function setCheckedModules(containerId, aksesArr) {
    const box = document.getElementById(containerId);
    if (!box) return;
    const arr = normalizeAkses(aksesArr, "siswa");
    const allowAll = arr.includes("ALL");
    box.querySelectorAll('input[type="checkbox"]').forEach((el) => {
      el.checked = allowAll || arr.includes(el.value);
    });
  }

  function loadLocalDB() {
    try {
      const parsed = JSON.parse(localStorage.getItem(LOCAL_DB_KEY) || "null");
      if (!parsed || !Array.isArray(parsed.students)) return structuredClone(DEFAULT_LOCAL_DB);
      const admins = (Array.isArray(parsed.admins) && parsed.admins.length ? parsed.admins : structuredClone(DEFAULT_LOCAL_DB.admins))
        .map((a) => ({ ...a, password: getPass(a) || "admin123", email: a.email || "", aksesModul: ["ALL"] }));
      const teachers = (Array.isArray(parsed.teachers) && parsed.teachers.length ? parsed.teachers : structuredClone(DEFAULT_LOCAL_DB.teachers))
        .map((t) => ({ ...t, password: getPass(t) || "guru123", kelas: t.kelas || "", aksesModul: ["ALL"] }));
      const firstGuruId = teachers[0]?.id || "guru_1";
      const students = parsed.students.map((s) => ({
        ...s,
        username: s.username || normUsername(s.nama),
        password: getPass(s),
        guruId: s.guruId || firstGuruId,
        aksesModul: s.aksesModul !== undefined ? normalizeAkses(s.aksesModul, "siswa") : [],
        aktifSampai: normalizeDateStr(s.aktifSampai),
        stars: { ...emptyStars(), ...(s.stars || {}) }
      }));
      return { ...DEFAULT_LOCAL_DB, ...parsed, admins, teachers, students };
    } catch {
      return structuredClone(DEFAULT_LOCAL_DB);
    }
  }

  function saveLocalDB(db) {
    localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(db));
  }

  function loadSession() {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    } catch {
      return null;
    }
  }

  function saveSession(sess) {
    if (!sess) localStorage.removeItem(SESSION_KEY);
    else localStorage.setItem(SESSION_KEY, JSON.stringify(sess));
  }

  
async function fileToDataUrl(file) {
  if (!file) return "";
  if (!/^image\/(jpeg|png|webp)$/.test(file.type || "")) throw new Error("Gunakan foto JPG, PNG, atau WebP.");
  if (file.size > 12 * 1024 * 1024) throw new Error("Ukuran foto asli maksimal 12 MB sebelum dikompres.");

  // Kompres foto di perangkat: sisi terpanjang maks. 800 px, target file di bawah 450 KB.
  const sourceUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Foto gagal dibaca."));
    reader.readAsDataURL(file);
  });
  const image = await new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Format foto tidak dapat dibuka."));
    img.src = sourceUrl;
  });
  const maxSide = 800;
  const scale = Math.min(1, maxSide / Math.max(image.naturalWidth || image.width, image.naturalHeight || image.height));
  let width = Math.max(1, Math.round((image.naturalWidth || image.width) * scale));
  let height = Math.max(1, Math.round((image.naturalHeight || image.height) * scale));
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Perangkat tidak mendukung kompresi foto.");
  let blob = null;
  for (let pass = 0; pass < 5; pass++) {
    canvas.width = width;
    canvas.height = height;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(image, 0, 0, width, height);
    const quality = [0.82, 0.72, 0.62, 0.52, 0.42][pass];
    blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", quality));
    if (blob && blob.size <= 450 * 1024) break;
    width = Math.max(1, Math.round(width * 0.85));
    height = Math.max(1, Math.round(height * 0.85));
  }
  if (!blob) throw new Error("Foto gagal dikompres.");
  if (blob.size > 500 * 1024) throw new Error("Foto masih terlalu besar setelah dikompres. Coba pilih foto lain.");
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Hasil kompresi foto gagal dibaca."));
    reader.readAsDataURL(blob);
  });
}

async function saveStudentPhotoForStaff(actorId, userId, file) {
  if (!file) return { ok: true };
  const photoDataUrl = await fileToDataUrl(file);
  return await apiCall({ action: "save_student_photo", actorId, userId, photoDataUrl });
}

async function apiCall(payload) {
  const request = { ...(payload || {}) };
  const activeSession = loadSession();
  const ownerId = String(request.actorId || request.userId || "").trim();

  if (
    activeSession?.sessionToken &&
    ownerId &&
    String(activeSession.id || "") === ownerId
  ) {
    request.sessionToken = activeSession.sessionToken;
  }

  const res = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(request)
  });

  let data;
  try {
    data = await res.json();
  } catch (parseError) {
    throw new Error("Server mengirim respons yang tidak valid. Periksa koneksi dan konfigurasi API DEV.");
  }
  if (!res.ok) {
    throw new Error("Permintaan ke server gagal (HTTP " + res.status + ").");
  }

  const message = String(data?.error || data?.message || "").toLowerCase();
  const invalidSession =
    data?.code === "SESSION_INVALID" ||
    data?.code === "SESSION_REPLACED" ||
    message.includes("sedang digunakan di perangkat lain") ||
    message.includes("session_replaced") ||
    message.includes("session_invalid");

  if (activeSession && invalidSession) {
    const current = loadSession();

    // Jangan menghapus sesi baru jika pengguna sudah login kembali.
    if (
      current &&
      String(current.id) === String(activeSession.id) &&
      current.sessionToken === activeSession.sessionToken
    ) {
      saveSession(null);
      syncUI();
      openModal("loginOverlay");
      showToast("Sesi berakhir. Silakan masuk kembali.");
    }
  }

  return data;
}


/* NUSA DEV PATCH: otomatis mendeteksi sesi yang digantikan */

let nusaSessionCheckBusy = false;
let nusaSessionCheckTimerStarted = false;

async function checkActiveSessionAutomatically() {
  if (!IS_ONLINE || nusaSessionCheckBusy) return;

  const session = loadSession();

  if (
    !session ||
    !session.id ||
    !["guru", "admin", "siswa"].includes(session.role)
  ) {
    return;
  }

  nusaSessionCheckBusy = true;

  try {
    const result = await apiCall({
      action: "check_session",
      userId: session.id,
      sessionToken: session.sessionToken || ""
    });

    // apiCall mungkin sudah menghapus sesi yang tidak valid.
    const current = loadSession();

    if (
      !current ||
      String(current.id) !== String(session.id) ||
      current.sessionToken !== session.sessionToken
    ) {
      return;
    }

    const invalidCodes = [
      "SESSION_INVALID",
      "SESSION_REPLACED",
      "SESSION_MISSING",
      "ACCOUNT_INACTIVE",
      "ACCOUNT_EXPIRED",
      "USER_NOT_FOUND"
    ];

    if (
      result &&
      (result.valid === false ||
       invalidCodes.includes(result.code))
    ) {
      saveSession(null);
      syncUI();
      openModal("loginOverlay");
      showToast(
        result.error ||
        "Sesi berakhir. Silakan masuk kembali."
      );
    }
  } catch (error) {
    // Jangan keluarkan pengguna hanya karena jaringan terganggu.
    console.warn(
      "Pemeriksaan sesi NUSA gagal:",
      error
    );
  } finally {
    nusaSessionCheckBusy = false;
  }
}

function startAutomaticSessionCheck() {
  if (nusaSessionCheckTimerStarted) return;

  nusaSessionCheckTimerStarted = true;

  // Periksa sesi setiap 10 detik.
  window.setInterval(
    checkActiveSessionAutomatically,
    10000
  );

  // Periksa lagi ketika pengguna kembali ke tab aplikasi.
  document.addEventListener(
    "visibilitychange",
    () => {
      if (!document.hidden) {
        checkActiveSessionAutomatically();
      }
    }
  );
}

startAutomaticSessionCheck();
  
  function isStaff(sess) {
    return !!(sess && (sess.role === "guru" || sess.role === "admin"));
  }

  function getTotalStars(stars) {
    if (!stars) return 0;
    return MODULE_IDS.reduce((a, k) => a + (Number(stars[k]) || 0), 0);
  }

  // Halaman profil baca-saja untuk akun siswa; data dibatasi pada sesi siswa aktif.
  let studentProfileRenderSeq = 0;
  window.NUSA_RENDER_STUDENT_PROFILE = async function renderStudentProfile() {
    const host = document.getElementById("studentProfileContent");
    if (!host) return;
    const seq = ++studentProfileRenderSeq;
    const sess = loadSession();
    if (!sess || !["siswa", "student", "anak"].includes(String(sess.role || "").toLowerCase())) {
      host.innerHTML = '<div class="student-profile-empty"><span>🔐</span><strong>Profil siswa tersedia setelah masuk sebagai siswa.</strong><p>Silakan masuk dengan akun siswa untuk melihat profil pribadi.</p></div>';
      return;
    }

    const safe = (value) => escapeHTML(String(value == null ? "" : value).trim());
    const dateLabel = (value) => {
      const date = normalizeDateStr(value);
      if (!date) return "Belum diisi";
      const parts = date.split("-").map(Number);
      return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
    };
    let photo = "";
    if (IS_ONLINE && sess.id && sess.sessionToken) {
      try {
        const res = await apiCall({ action: "get_student_photo", actorId: sess.id, userId: sess.id });
        if (seq !== studentProfileRenderSeq) return;
        if (res && res.ok && res.photoDataUrl) photo = res.photoDataUrl;
      } catch (err) {
        console.warn("Foto profil siswa tidak dapat dimuat:", err);
      }
    }
    if (seq !== studentProfileRenderSeq) return;

    const stars = { ...emptyStars(), ...(sess.stars || {}) };
    const total = getTotalStars(stars);
    const unlocked = TROPHIES.filter(t => total >= t.need).length;
    const avatar = safe(sess.avatar || "🧒");
    const image = photo
      ? `<img class="student-profile-photo" src="${photo}" alt="Foto profil ${safe(sess.nama)}" />`
      : `<div class="student-profile-avatar" aria-label="Avatar siswa">${avatar}</div>`;
    const moduleLabels = {
      membaca: ["📖", "Membaca"], menulis: ["✏️", "Menulis"], berhitung: ["🔢", "Berhitung"],
      menggambar: ["🎨", "Menggambar"], mewarnai: ["🖌️", "Mewarnai"], mengaji: ["🕌", "Mengaji"],
      bahasa: ["🌍", "4 Bahasa"], logika: ["🧩", "Logika"]
    };
    const moduleRows = MODULE_IDS.map(id => `<div class="student-profile-module"><span class="student-profile-module-icon">${moduleLabels[id][0]}</span><span class="student-profile-module-name">${moduleLabels[id][1]}</span><strong>${Number(stars[id]) || 0} ⭐</strong></div>`).join("");
    const birth = normalizeDateStr(sess.tanggalLahir);
    let age = "Belum diisi";
    if (birth) {
      const parts = birth.split("-").map(Number);
      const now = new Date();
      let years = now.getFullYear() - parts[0];
      if (now.getMonth() + 1 < parts[1] || (now.getMonth() + 1 === parts[1] && now.getDate() < parts[2])) years--;
      age = years >= 0 && years < 120 ? `${years} tahun` : "Belum diisi";
    }
    host.innerHTML = `
      <article class="student-profile-identity">
        <div class="student-profile-avatar-wrap">${image}<span class="student-profile-online-dot" aria-hidden="true"></span></div>
        <div class="student-profile-identity-copy"><span class="student-profile-welcome">Halo, teman hebat! 👋</span><h3>${safe(sess.nama || "Siswa NUSA")}</h3><p>${safe(sess.kelas || "Kelas belum diisi")}</p><span class="student-profile-badge">🌈 Sahabat NUSA</span></div>
      </article>
      <div class="student-profile-stat-grid">
        <div class="student-profile-stat"><span>⭐</span><strong>${total}</strong><small>Total bintang</small></div>
        <div class="student-profile-stat"><span>🏆</span><strong>${unlocked}/${TROPHIES.length}</strong><small>Piala terbuka</small></div>
        <div class="student-profile-stat"><span>📚</span><strong>${MODULE_IDS.filter(id => (Number(stars[id]) || 0) > 0).length}/8</strong><small>Modul dicoba</small></div>
      </div>
      <article class="student-profile-card"><h3>🧒 Tentang Saya</h3><div class="student-profile-details">
        <div><span>Nama lengkap</span><strong>${safe(sess.nama || "Belum diisi")}</strong></div>
        <div><span>Username</span><strong>${safe(sess.username || "Belum diisi")}</strong></div>
        <div><span>Tanggal lahir</span><strong>${dateLabel(birth)}</strong></div>
        <div><span>Usia</span><strong>${age}</strong></div>
        <div><span>Jenis kelamin</span><strong>${safe(sess.jenisKelamin || "Belum diisi")}</strong></div>
        <div><span>Kelas</span><strong>${safe(sess.kelas || "Belum diisi")}</strong></div>
        <div><span>Guru pendamping</span><strong>${safe(sess.guruNama || "Belum ditetapkan")}</strong></div>
        <div><span>Masa aktif akun</span><strong>${sess.aktifSampai ? dateLabel(sess.aktifSampai) : "Aktif selamanya"}</strong></div>
      </div><p class="student-profile-note">Untuk memperbarui data diri atau foto, minta bantuan guru atau admin.</p></article>
      <article class="student-profile-card"><div class="student-profile-card-heading"><h3>🌟 Bintang Belajarku</h3><span>Terus semangat!</span></div><div class="student-profile-module-list">${moduleRows}</div></article>
      <button type="button" class="student-profile-home-button" id="studentProfileHomeButton">⌂ Kembali ke Beranda</button>`;
    const homeButton = document.getElementById("studentProfileHomeButton");
    homeButton?.addEventListener("click", () => {
      const homeTab = document.querySelector('.bottom-nav-item[data-tab="home"]');
      homeTab?.click();
    });
  };

  function speak(text) {
    const db = loadLocalDB();
    if (!db.sfx || !("speechSynthesis" in window) || !text) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "id-ID";
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
  }

  function showToast(msg) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.remove("hidden");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toast.classList.add("hidden"), 2600);
  }

  function openModal(id) {
    document.getElementById(id)?.classList.remove("hidden");
  }

  function closeModal(id) {
    document.getElementById(id)?.classList.add("hidden");
  }

  function updateBackendBadge() {
    const status = document.getElementById("loginBackendStatus");
    if (status) {
      status.textContent = IS_ONLINE ? "Online" : "Offline";
      status.classList.toggle("online", IS_ONLINE);
    }
  }

  function syncUI() {
    updateBackendBadge();
    const sess = loadSession();
    const db = loadLocalDB();
    updateStudentHeaderProfile(sess);
    const staff = isStaff(sess);
    const isAdmin = !!(sess && sess.role === "admin");
    const showDash = staff && !teacherPreviewMode;

    const studentHub = document.getElementById("studentHub");
    const teacherDash = document.getElementById("teacherDashboard");
    const loginOverlay = document.getElementById("loginOverlay");

    if (sess) loginOverlay?.classList.add("hidden");
    teacherDash?.classList.toggle("hidden", !showDash);
    studentHub?.classList.toggle("hidden", showDash);

    document.getElementById("btnOpenLogin")?.classList.toggle("hidden", !!sess);
    document.getElementById("guestActions")?.classList.toggle("hidden", !!sess);
    document.getElementById("btnLogout")?.classList.toggle("hidden", !sess);
    document.getElementById("btnTeacherPanel")?.classList.toggle("hidden", !(staff && teacherPreviewMode));
    document.getElementById("btnTrophy")?.classList.toggle("hidden", !sess || showDash);
    document.getElementById("heroTitleGuest")?.classList.toggle("hidden", !!sess);
    document.getElementById("heroTitleUser")?.classList.toggle("hidden", !sess);
    document.getElementById("guestHighlights")?.classList.toggle("hidden", !!sess);
    document.getElementById("heroStats")?.classList.toggle("hidden", !sess);
    document.getElementById("parentsInfoSection")?.classList.toggle("hidden", !!sess);

    if (showDash) {
      const tdBadge = document.getElementById("tdBadge");
      const tdTitle = document.getElementById("tdTitle");
      const tdSubtitle = document.getElementById("tdSubtitle");
      const tdTotalStudentsLabel = document.getElementById("tdTotalStudentsLabel");
      const addStudentHint = document.getElementById("addStudentHint");
      const addStudentForm = document.getElementById("addStudentForm");

      if (tdBadge) tdBadge.textContent = isAdmin ? "🛡️ Panel Administrator" : `👩‍🏫 Panel Guru · ${sess.kelas || sess.nama}`;
      if (tdTitle) tdTitle.textContent = isAdmin ? "Dashboard Admin NUSA" : `Dashboard ${sess.nama}`;
      if (tdSubtitle) tdSubtitle.textContent = isAdmin
        ? "Kelola akun Admin, Guru, Siswa, dan atur izin akses modul untuk setiap siswa."
        : "Kelola siswa bimbingan Anda, atur izin akses modul, dan pantau perolehan bintang.";
      if (tdTotalStudentsLabel) tdTotalStudentsLabel.textContent = isAdmin ? "Total Siswa Aktif" : "Siswa Bimbingan";
      if (addStudentHint) addStudentHint.textContent = isAdmin
        ? "Centang modul yang boleh diakses siswa. Jika tidak dicentang, modul akan terkunci."
        : "Siswa otomatis terhubung ke akun Anda. Centang modul yang boleh diakses.";

      document.getElementById("tdStatGuruCard")?.classList.toggle("hidden", !isAdmin);
      document.getElementById("adminAccountPanel")?.classList.toggle("hidden", !isAdmin);
      document.getElementById("adminTeacherPanel")?.classList.toggle("hidden", !isAdmin);
      document.getElementById("newStudentGuru")?.classList.toggle("hidden", !isAdmin);
      addStudentForm?.classList.toggle("is-admin", isAdmin);
    }

    const stars = { ...emptyStars(), ...(sess && sess.stars ? sess.stars : {}) };
    const total = getTotalStars(stars);
    const unlocked = TROPHIES.filter((t) => total >= t.need).length;
    const pct = Math.min(100, Math.round((total / 20) * 100));

    const nameEl = document.getElementById("childNameDisplay");
    if (nameEl) nameEl.textContent = sess ? sess.nama : "Teman Kecil";
    if (typeof fitStudentName === "function") requestAnimationFrame(fitStudentName);

    const setTxt = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val);
    };

    setTxt("starCount", total);
    setTxt("heroStars", total);
    setTxt("heroTrophies", `${unlocked} / ${TROPHIES.length}`);
    setTxt("nextGoalLabel", `${total} / 20`);

    const activeCard = document.getElementById("heroActiveCard");
    if (activeCard) {
      const showAktif = !!(sess && sess.role === "siswa");
      activeCard.classList.toggle("hidden", !showAktif);
      if (showAktif) {
        const exp = normalizeDateStr(sess.aktifSampai);
        const icoEl = document.getElementById("heroActiveIcon");
        const valEl = document.getElementById("heroActiveVal");
        const lblEl = document.getElementById("heroActiveLabel");
        if (!exp) {
          if (icoEl) icoEl.textContent = "♾️";
          if (valEl) { valEl.textContent = "Selamanya"; valEl.style.color = "#047857"; }
          if (lblEl) lblEl.textContent = "Masa Aktif Akun";
        } else {
          const today = todayDateStr();
          const p1 = today.split("-").map(Number);
          const p2 = exp.split("-").map(Number);
          const diffDays = Math.round((new Date(p2[0], p2[1] - 1, p2[2]) - new Date(p1[0], p1[1] - 1, p1[2])) / 86400000);
          if (valEl) valEl.textContent = formatTanggalIndo(exp);
          if (diffDays <= 7) {
            if (icoEl) icoEl.textContent = "⏳";
            if (valEl) valEl.style.color = "#b45309";
            if (lblEl) lblEl.textContent = diffDays <= 0 ? "Berakhir Hari Ini" : `Sisa ${diffDays} Hari Lagi`;
          } else {
            if (icoEl) icoEl.textContent = "✅";
            if (valEl) valEl.style.color = "#15803d";
            if (lblEl) lblEl.textContent = "Aktif Sampai";
          }
        }
      }
    }

    const fill = document.getElementById("heroProgressFill");
    if (fill) fill.style.width = `${pct}%`;

    MODULE_IDS.forEach((m) => {
      const val = Number(stars[m]) || 0;
      setTxt(`stars-${m}`, val);
      const bar = document.getElementById(`bar-${m}`);
      if (bar) bar.style.width = `${Math.min(100, Math.round((val / 10) * 100))}%`;
    });

    document.querySelectorAll(".world-card").forEach((card) => {
      const modId = card.dataset.module;
      const isGuest = !sess;
      const allowed = !!sess && punyaAksesModul(sess, modId);
      const noAccess = !!sess && !allowed;

      card.classList.toggle("is-locked", isGuest);
      card.classList.toggle("is-no-access", noAccess);

      const cta = card.querySelector(".wc-cta");
      if (cta) {
        if (isGuest) cta.textContent = "🔒 Masuk dulu";
        else if (noAccess) cta.textContent = "🔒 Belum Diizinkan";
        else cta.textContent = "Mulai Main ➜";
      }
    });

    const btnSfx = document.getElementById("btnSfx");
    const sfxIcon = document.getElementById("sfxIcon");
    if (btnSfx && sfxIcon) {
      btnSfx.classList.toggle("is-on", !!db.sfx);
      sfxIcon.textContent = db.sfx ? "🔊" : "🔇";
    }
  }

  function renderTrophies() {
    const grid = document.getElementById("trophyGrid");
    if (!grid) return;
    const sess = loadSession();
    const total = getTotalStars(sess && sess.stars);
    grid.innerHTML = TROPHIES.map((t) => {
      const open = total >= t.need;
      return `
        <div class="trophy-item ${open ? "unlocked" : ""}">
          <div class="trophy-icon">${open ? t.icon : "🔒"}</div>
          <div class="trophy-name">${t.name}</div>
          <div class="trophy-req">${t.need} ⭐</div>
        </div>
      `;
    }).join("");
  }

  function openEditUserModal(role, record) {
    if (!record) return;
    document.getElementById("editUserId").value = record.id;
    document.getElementById("editUserRole").value = role;
    document.getElementById("editUserName").value = record.nama || "";
    document.getElementById("editUserUsername").value = record.username || "";
    document.getElementById("editUserPassword").value = "";

    const titleEl = document.getElementById("editUserModalTitle");
    const avatarGroup = document.getElementById("editAvatarGroup");
    const avatarSel = document.getElementById("editUserAvatar");
    const emailGroup = document.getElementById("editEmailGroup");
    const kelasGroup = document.getElementById("editKelasGroup");
    const guruGroup = document.getElementById("editGuruGroup");
    const aksesGroup = document.getElementById("editAksesGroup");
    const aktifGroup = document.getElementById("editAktifSampaiGroup");

    emailGroup.classList.toggle("hidden", role !== "admin");
    kelasGroup.classList.toggle("hidden", role !== "guru");
    guruGroup.classList.toggle("hidden", role !== "siswa" || loadSession()?.role !== "admin");
    aksesGroup?.classList.toggle("hidden", role !== "siswa");
    aktifGroup?.classList.toggle("hidden", role !== "siswa");
    document.getElementById("editStudentProfileFields")?.classList.toggle("hidden", role !== "siswa");
    avatarGroup.classList.toggle("hidden", role === "admin");

    if (role === "admin") {
      if (titleEl) titleEl.textContent = "🛡️ Edit Akun Admin";
      document.getElementById("editUserEmail").value = record.email || "";
      document.getElementById("editUserEmail").required = true;
    } else {
      document.getElementById("editUserEmail").required = false;
    }

    if (role === "guru") {
      if (titleEl) titleEl.textContent = "👩‍🏫 Edit Akun Guru";
      avatarSel.innerHTML = ["👩‍🏫", "👨‍🏫", "🧑‍🏫"].map((av) => `<option value="${av}">${av}</option>`).join("");
      avatarSel.value = record.avatar || "👩‍🏫";
      document.getElementById("editUserKelas").value = record.kelas || "";
    }

    if (role === "siswa") {
      if (titleEl) titleEl.textContent = "🧒 Edit Akun Siswa";
      avatarSel.innerHTML = ["👧", "👦", "🧒", "🦊", "🐼", "🌟"].map((av) => `<option value="${av}">${av}</option>`).join("");
      avatarSel.value = record.avatar || "🧒";
      const guruSel = document.getElementById("editUserGuru");
      guruSel.innerHTML = cachedTeachers.map((t) => `<option value="${escapeHTML(t.id)}">${escapeHTML(t.nama)}${t.kelas ? ` (${escapeHTML(t.kelas)})` : ""}</option>`).join("");
      guruSel.value = record.guruId || "";
      const aktifInput = document.getElementById("editUserAktifSampai");
      if (aktifInput) aktifInput.value = normalizeDateStr(record.aktifSampai);
      setCheckedModules("editAksesCheckboxes", record.aksesModul);
      const setValue = (id, value) => { const el = document.getElementById(id); if (el) el.value = value || ""; };
      setValue("editStudentTanggalLahir", record.tanggalLahir);
      setValue("editStudentJenisKelamin", record.jenisKelamin);
      setValue("editStudentNamaWali", record.namaWali);
      setValue("editStudentKontakWali", record.kontakWali);
      setValue("editStudentCatatanGuru", record.catatanGuru);
      const photoInput = document.getElementById("editStudentPhoto");
      const photoPreview = document.getElementById("editStudentPhotoPreview");
      if (photoInput) photoInput.value = "";
      if (photoPreview) {
        photoPreview.src = "";
        photoPreview.classList.add("hidden");
        if (record.photoDataUrl) {
          photoPreview.src = record.photoDataUrl;
          photoPreview.classList.remove("hidden");
        } else if (IS_ONLINE && record.fotoDriveId) {
          const activeStaff = loadSession();
          apiCall({ action: "get_student_photo", actorId: activeStaff?.id, userId: record.id })
            .then((photoRes) => {
              if (photoRes?.ok && photoRes.photoDataUrl) {
                photoPreview.src = photoRes.photoDataUrl;
                photoPreview.classList.remove("hidden");
              }
            }).catch(() => {});
        }
      }
    }

    openModal("editUserModal");
  }

  function populateGuruSelects(teachers) {
    const addSel = document.getElementById("newStudentGuru");
    if (!addSel) return;
    const prev = addSel.value;
    addSel.innerHTML = `<option value="">Pilih Nama Guru...</option>` + teachers.map(
      (t) => `<option value="${escapeHTML(t.id)}">${escapeHTML(t.nama)}${t.kelas ? ` (${escapeHTML(t.kelas)})` : ""}</option>`
    ).join("");
    if (prev && teachers.some((t) => t.id === prev)) addSel.value = prev;
    else if (teachers.length === 1) addSel.value = teachers[0].id;
  }

  let cachedLearningResults = [];

  function ensureLearningResultsPanel() {
    // Cari lokasi dashboard dengan beberapa fallback. Jangan menggantungkan
    // panel nilai hanya pada activityLogList karena elemen log bisa tidak ada
    // pada layout/role tertentu.
    const logList = document.getElementById("activityLogList");
    const logPanel = logList?.closest(".td-panel") || null;
    const rekapList = document.getElementById("studentRekapList");
    const rekapPanel = rekapList?.closest(".td-panel") || null;
    const anchor = logPanel || rekapPanel || rekapList?.parentElement || null;
    if (!anchor || !anchor.parentNode) return null;

    let panel = document.getElementById("learningResultsPanel");
    if (panel) return panel;

    panel = document.createElement("section");
    panel.id = "learningResultsPanel";
    panel.className = "td-panel";
    panel.innerHTML = `
      <div class="td-panel-head" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">
        <div>
          <h2>📚 Rekap Nilai Belajar Terpadu</h2>
          <p>Rekap per level dari sheet NilaiBelajar DEV. Tugas dalam level diringkas menjadi satu baris; tidak dijumlahkan ulang ke rekap bintang.</p>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          <select id="filterLearningSiswa" class="form-input" style="width:auto;max-width:220px;padding:7px 12px;font-size:0.84rem;" aria-label="Filter siswa nilai belajar">
            <option value="">Semua Siswa</option>
          </select>
          <select id="filterLearningModul" class="form-input" style="width:auto;max-width:220px;padding:7px 12px;font-size:0.84rem;" aria-label="Filter modul nilai belajar">
            <option value="">Semua Modul</option>
            <option value="membaca">Membaca</option>
            <option value="menulis">Menulis</option>
            <option value="berhitung">Berhitung</option>
            <option value="menggambar">Menggambar</option>
            <option value="mewarnai">Mewarnai</option>
            <option value="mengaji">Mengaji</option>
            <option value="bahasa">Bahasa</option>
            <option value="logika">Logika</option>
          </select>
          <button id="btnResetLearningResults" type="button" style="display:none;border:0;border-radius:10px;padding:8px 12px;background:#b91c1c;color:#fff;font-weight:800;cursor:pointer;">🗑️ Reset Riwayat Nilai</button>
        </div>
      </div>
      <div id="learningResultsStatus" class="rekap-empty">Menyiapkan rekap nilai terpadu...</div>
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;min-width:760px;font-size:0.9rem;">
          <thead>
            <tr>
              <th style="text-align:left;padding:10px;border-bottom:1px solid #e5e7eb;">Waktu</th>
              <th style="text-align:left;padding:10px;border-bottom:1px solid #e5e7eb;">Siswa</th>
              <th style="text-align:left;padding:10px;border-bottom:1px solid #e5e7eb;">Modul</th>
              <th style="text-align:left;padding:10px;border-bottom:1px solid #e5e7eb;">Level</th>
              <th style="text-align:center;padding:10px;border-bottom:1px solid #e5e7eb;">Skor</th>
              <th style="text-align:center;padding:10px;border-bottom:1px solid #e5e7eb;">Persentase</th>
            </tr>
          </thead>
          <tbody id="learningResultsBody">
            <tr><td colspan="6" style="padding:14px;text-align:center;">Memuat nilai...</td></tr>
          </tbody>
        </table>
      </div>
    `;
    if (logPanel) {
      // Jika panel aktivitas tersedia, tampilkan panel nilai tepat sebelumnya.
      logPanel.parentNode.insertBefore(panel, logPanel);
    } else {
      // Fallback: letakkan setelah panel rekap siswa atau wadah rekapnya.
      anchor.insertAdjacentElement("afterend", panel);
    }

    panel.querySelector("#filterLearningSiswa")?.addEventListener("change", drawLearningResults);
    panel.querySelector("#filterLearningModul")?.addEventListener("change", drawLearningResults);
    panel.querySelector("#btnResetLearningResults")?.addEventListener("click", () => resetServerHistory("learning"));
    return panel;
  }

  // Ringkasan satu baris per siswa + modul + level. Sheet tetap menyimpan
  // event mentah agar riwayat tugas tidak hilang; dashboard merangkum per level.
  const LEARNING_LEVEL_META = {
    membaca: {
      az: { title: "Papan Huruf A–Z", total: 26 },
      level1: { title: "Level 1: Huruf Vokal", total: 5 },
      level2: { title: "Level 2: Suku Kata (KV)", total: 16 },
      level3: { title: "Level 3: 2 Suku Kata Mudah", total: 8 },
      level4: { title: "Level 4: 2 Suku Kata Variasi", total: 9 },
      level5: { title: "Level 5: 3 Suku Kata", total: 8 },
      level6: { title: "Level 6: Huruf Mati (KVK)", total: 8 },
      level7: { title: "Level 7: Gabungan NG/NY/SY/KH", total: 8 },
      level8: { title: "Level 8: Diftong AI/AU/OI", total: 8 },
      level9: { title: "Level 9: Kalimat Pendek", total: 5 },
      level10: { title: "Level 10: Cerita Mini", total: 4 }
    },
    menulis: {
      pra: { title: "Pra-Menulis", total: 10 },
      huruf_besar: { title: "Huruf Besar", total: 26 },
      huruf_kecil: { title: "Huruf Kecil", total: 26 },
      angka: { title: "Angka 0–9", total: 10 },
      angka_10_20: { title: "Angka 10–20", total: 11 },
      sukukata: { title: "Suku Kata", total: 70 },
      kata: { title: "Kata Pendek", total: 30 },
      kalimat: { title: "Kalimat Pendek", total: 25 },
      ng_ny_mati: { title: "NG/NY & Huruf Mati", total: 20 },
      tanda_baca: { title: "Tanda Baca & Kapital", total: 15 },
      dikte: { title: "Mode Dikte Bebas", total: 15 }
    },
    berhitung: {
      angka: { title: "Papan Angka 0–20", total: 21 },
      level1: { title: "Level 1: Hitung Benda 1–10", total: 15 },
      level2: { title: "Level 2: Hitung Benda 11–20", total: 15 },
      level3: { title: "Level 3: Urutan & Angka Hilang", total: 15 },
      level4: { title: "Level 4: Bandingkan Jumlah", total: 15 },
      level5: { title: "Level 5: Penjumlahan ≤ 10", total: 20 },
      level6: { title: "Level 6: Pengurangan ≤ 10", total: 20 },
      level7: { title: "Level 7: Penjumlahan 11–20", total: 20 },
      level8: { title: "Level 8: Pengurangan 11–20", total: 20 },
      level9: { title: "Level 9: Pola & Nilai Tempat", total: 15 },
      level10: { title: "Level 10: Campuran & Soal Cerita", total: 20 }
    },
    menggambar: {
      dasar: { title: "Garis & Bentuk Dasar", total: 7 },
      level1: { title: "Level 1 · Alam & Langit", total: 4 },
      level2: { title: "Level 2 · Buah & Camilan", total: 3 },
      level3: { title: "Level 3 · Tumbuhan", total: 3 },
      level4: { title: "Level 4 · Benda Rumah", total: 3 },
      level5: { title: "Level 5 · Kendaraan", total: 3 },
      level6: { title: "Level 6 · Hewan Air", total: 2 },
      level7: { title: "Level 7 · Hewan Darat", total: 2 },
      level8: { title: "Level 8 · Hewan Udara", total: 2 },
      level9: { title: "Level 9 · Karakter", total: 2 },
      level10: { title: "Level 10 · Kreasi Bebas", total: 3 }
    },
    mewarnai: {
      level1: { title: "Level 1: Mudah Banget", total: 12 },
      level2: { title: "Level 2: Hewan & Alam Ceria", total: 12 },
      level3: { title: "Level 3: Kendaraan Seru", total: 12 },
      level4: { title: "Level 4: Kreasi Lengkap", total: 12 },
      level5: { title: "Level 5: Profesi & Karakter", total: 4 },
      level6: { title: "Level 6: Dinosaurus & Fantasi", total: 4 },
      level7: { title: "Level 7: Makanan & Jajanan", total: 4 },
      level8: { title: "Level 8: Islami & Hari Besar", total: 4 }
    },
    mengaji: {
      hijaiyah: { title: "Papan Hijaiyah", total: 29 },
      level1: { title: "Level 1: Harakat Fathah", total: 10 },
      level2: { title: "Level 2: Kasrah & Dhammah", total: 10 },
      level3: { title: "Level 3: Harakat Tanwin", total: 8 },
      level4: { title: "Level 4: Huruf Sambung", total: 6 },
      level5: { title: "Level 5: Tanda Sukun", total: 6 },
      level6: { title: "Level 6: Tanda Tasydid", total: 5 },
      level7: { title: "Level 7: Mad Thabi'i", total: 5 },
      level8: { title: "Level 8: Frasa Pendek", total: 6 },
      level9: { title: "Level 9: Doa Harian", total: 23 },
      level10: { title: "Level 10: Surat Pendek", total: 38 }
    },
    logika: {
      dasar: { title: "Dasar: Pasangan Mini", total: 3 },
      level1: { title: "Level 1: Cari yang Berbeda", total: 10 },
      level2: { title: "Level 2: Cocokkan Bayangan", total: 10 },
      level3: { title: "Level 3: Lanjutkan Pola", total: 10 },
      level4: { title: "Level 4: Ukuran & Berat", total: 10 },
      level5: { title: "Level 5: Kelompok Benda", total: 10 },
      level6: { title: "Level 6: Pasangan Benda", total: 10 },
      level7: { title: "Level 7: Posisi & Arah", total: 10 },
      level8: { title: "Level 8: Ingat Gambar (4x2)", total: 4 },
      level9: { title: "Level 9: Sebab & Akibat", total: 10 },
      level10: { title: "Level 10: Tantangan Akhir", total: 10 }
    }
  };

  function learningLevelInfo(row) {
    const modul = String(row.modul || "").toLowerCase();
    const modulId = String(row.modulId || "").trim().toLowerCase();
    const title = String(row.judulModul || "").trim();
    if (modul === "bahasa") {
      // Hasil 4 Bahasa sudah berupa nilai materi/level tersendiri.
      return { standalone: true, key: String(row.resultId || modulId || title), levelId: modulId, title: title || modulId, meta: null, assessment: true, batch: false };
    }

    const moduleMeta = LEARNING_LEVEL_META[modul] || {};
    let levelId = "";
    if (modul === "mewarnai") {
      const match = modulId.match(/^l(\d+)_/i);
      if (match) levelId = "level" + match[1];
    }
    if (!levelId) {
      const keys = Object.keys(moduleMeta).sort((a, b) => b.length - a.length);
      levelId = keys.find((key) => modulId === key || modulId.startsWith(key + "-")) || "";
    }

    // Fallback parsing for historical rows whose modulId does not contain a level prefix.
    if (!levelId && modul === "menulis") {
      const match = title.match(/^Tugas menulis selesai:\s*(.*?)\s+[—–-]\s+.+$/i);
      if (match) {
        const clean = match[1].trim().toLowerCase();
        levelId = Object.keys(moduleMeta).find((key) => moduleMeta[key].title.toLowerCase() === clean) || "";
      }
    }
    if (!levelId) {
      return { standalone: true, key: String(row.resultId || modulId || title), levelId: modulId, title: title || modulId || "Level tidak diketahui", meta: null, assessment: true, batch: false };
    }

    const meta = moduleMeta[levelId] || null;
    const isQuizBatch = /-kuis-\d+$/i.test(modulId) || /[—–-]\s*Kuis\s+\d+\s*\(/i.test(title);
    const isLevelAssessment = !isQuizBatch && modulId === levelId && /level selesai/i.test(title);
    let displayTitle = meta ? meta.title : title;
    if (!meta && modul === "menggambar") {
      const m = title.match(/—\s*([^—]+)$/);
      if (m) displayTitle = m[1].trim();
    }
    return {
      standalone: false,
      key: modul + "|" + String(row.userId || "") + "|" + levelId,
      levelId: levelId,
      title: displayTitle || title || levelId,
      meta: meta,
      assessment: isQuizBatch || isLevelAssessment,
      batch: isQuizBatch,
      levelAssessment: isLevelAssessment,
      row: row
    };
  }

  function aggregateLearningResultsByLevel(rows) {
    const groups = new Map();
    const standalone = [];
    (Array.isArray(rows) ? rows : []).forEach((row) => {
      const info = learningLevelInfo(row);
      const modul = String(row.modul || "").toLowerCase();
      const ts = Number(row.ts) || 0;
      if (info.standalone) {
        standalone.push(Object.assign({}, row, { _tsSort: ts }));
        return;
      }
      let group = groups.get(info.key);
      if (!group) {
        group = {
          key: info.key,
          modul: modul,
          userId: String(row.userId || ""),
          nama: String(row.nama || "Siswa"),
          guruId: String(row.guruId || ""),
          levelId: info.levelId,
          judulModul: info.title,
          meta: info.meta,
          ts: ts,
          waktu: String(row.waktu || ""),
          taskRows: new Map(),
          quizRows: new Map(),
          levelAssessment: null
        };
        groups.set(info.key, group);
      }
      if (ts >= group.ts) {
        group.ts = ts;
        group.waktu = String(row.waktu || "");
        group.nama = String(row.nama || group.nama);
      }
      if (info.levelAssessment) {
        if (!group.levelAssessment || ts >= (Number(group.levelAssessment.ts) || 0)) group.levelAssessment = row;
      } else if (info.batch) {
        const batchKey = String(row.modulId || row.resultId || ts);
        const current = group.quizRows.get(batchKey);
        if (!current || ts >= (Number(current.ts) || 0)) group.quizRows.set(batchKey, row);
      } else {
        // Same activity can be submitted more than once; count it only once per level.
        const taskKey = String(row.modulId || row.resultId || ts);
        const current = group.taskRows.get(taskKey);
        if (!current || ts >= (Number(current.ts) || 0)) group.taskRows.set(taskKey, row);
      }
    });

    const result = standalone.slice();
    groups.forEach((group) => {
      let skor = 0;
      let total = 0;
      let kind = "aktivitas";
      if (group.levelAssessment) {
        skor = Number(group.levelAssessment.skorBenar) || 0;
        total = Number(group.levelAssessment.totalSoal) || 0;
        group.ts = Number(group.levelAssessment.ts) || group.ts;
        group.waktu = String(group.levelAssessment.waktu || group.waktu);
        kind = "penilaian-level";
      } else if (group.quizRows.size) {
        group.quizRows.forEach((r) => {
          skor += Number(r.skorBenar) || 0;
          total += Number(r.totalSoal) || 0;
        });
        kind = "kuis-level";
      } else {
        skor = group.taskRows.size;
        total = Number(group.meta && group.meta.total) || group.taskRows.size;
        if (total > 0) skor = Math.min(skor, total);
        kind = "progres-level";
      }
      const pct = total > 0 ? Math.round((skor / total) * 10000) / 100 : 0;
      result.push({
        resultId: "level_" + group.key,
        ts: group.ts,
        waktu: group.waktu,
        userId: group.userId,
        nama: group.nama,
        guruId: group.guruId,
        modul: group.modul,
        modulId: group.levelId,
        judulModul: group.judulModul,
        skorBenar: skor,
        totalSoal: total,
        persentase: pct,
        _tsSort: group.ts,
        _summaryKind: kind
      });
    });
    result.sort((a, b) => (Number(b._tsSort || b.ts) || 0) - (Number(a._tsSort || a.ts) || 0));
    return result;
  }

  function drawLearningResults() {
    const body = document.getElementById("learningResultsBody");
    const status = document.getElementById("learningResultsStatus");
    const filterSiswa = document.getElementById("filterLearningSiswa")?.value || "";
    const filterModul = document.getElementById("filterLearningModul")?.value || "";
    if (!body || !status) return;

    const filtered = cachedLearningResults.filter((r) => {
      if (filterSiswa && String(r.userId || "") !== filterSiswa) return false;
      if (filterModul && String(r.modul || "").toLowerCase() !== filterModul) return false;
      return true;
    });
    const summarized = aggregateLearningResultsByLevel(filtered);

    status.textContent = `Total ${summarized.length} rekap level`;
    if (!summarized.length) {
      body.innerHTML = `<tr><td colspan="6" style="padding:14px;text-align:center;color:#64748b;">Belum ada nilai untuk filter ini.</td></tr>`;
      return;
    }

    const moduleLabels = {
      membaca: "Membaca",
      menulis: "Menulis",
      berhitung: "Berhitung",
      menggambar: "Menggambar",
      mewarnai: "Mewarnai",
      mengaji: "Mengaji",
      bahasa: "Bahasa",
      logika: "Logika"
    };

    body.innerHTML = summarized.slice(0, 1000).map((r) => {
      const ts = Number(r.ts) || 0;
      const waktu = ts ? formatLogTime(ts) : String(r.waktu || "—");
      const benar = Number(r.skorBenar) || 0;
      const total = Number(r.totalSoal) || 0;
      const pctRaw = Number(r.persentase);
      const pct = Number.isFinite(pctRaw) ? pctRaw : (total > 0 ? (benar / total) * 100 : 0);
      return `
        <tr>
          <td style="padding:10px;border-bottom:1px solid #e5e7eb;white-space:nowrap;">${escapeHTML(waktu)}</td>
          <td style="padding:10px;border-bottom:1px solid #e5e7eb;">${escapeHTML(r.nama || "Siswa")}</td>
          <td style="padding:10px;border-bottom:1px solid #e5e7eb;">${escapeHTML(moduleLabels[String(r.modul || "").toLowerCase()] || r.modul || "—")}</td>
          <td style="padding:10px;border-bottom:1px solid #e5e7eb;">${escapeHTML(r.judulModul || r.modulId || "—")}</td>
          <td style="padding:10px;border-bottom:1px solid #e5e7eb;text-align:center;font-weight:700;">${benar} / ${total}</td>
          <td style="padding:10px;border-bottom:1px solid #e5e7eb;text-align:center;font-weight:700;">${pct.toLocaleString("id-ID", { maximumFractionDigits: 2 })}%</td>
        </tr>
      `;
    }).join("");
  }

  async function renderLearningResults() {
    const panel = ensureLearningResultsPanel();
    if (!panel) return;

    const status = document.getElementById("learningResultsStatus");
    const body = document.getElementById("learningResultsBody");
    const studentSelect = document.getElementById("filterLearningSiswa");
    const sess = loadSession();
    const resetButton = document.getElementById("btnResetLearningResults");
    if (resetButton) resetButton.style.display = sess?.role === "admin" ? "inline-flex" : "none";
    if (!status || !body || !isStaff(sess)) return;

    if (studentSelect) {
      const previous = studentSelect.value;
      studentSelect.innerHTML = `<option value="">Semua Siswa</option>` + cachedRekap.map(
        (s) => `<option value="${escapeHTML(s.id)}">${escapeHTML(s.nama || s.id)}</option>`
      ).join("");
      if (previous && cachedRekap.some((s) => String(s.id) === previous)) studentSelect.value = previous;
    }

    if (!IS_ONLINE) {
      cachedLearningResults = [];
      status.textContent = "Rekap nilai terpadu memerlukan koneksi ke server DEV.";
      body.innerHTML = "";
      return;
    }

    status.textContent = "Memuat nilai dari server DEV...";
    body.innerHTML = `<tr><td colspan="6" style="padding:14px;text-align:center;">Memuat nilai...</td></tr>`;

    try {
      const res = await apiCall({ action: "list_learning_results", actorId: sess.id });
      if (!res || !res.ok || !Array.isArray(res.results)) {
        cachedLearningResults = [];
        status.textContent = String(res?.error || "Server tidak mengembalikan data nilai terpadu yang valid.");
        body.innerHTML = "";
        return;
      }
      cachedLearningResults = res.results;
      drawLearningResults();
    } catch (err) {
      cachedLearningResults = [];
      status.textContent = "Gagal memuat nilai terpadu dari server DEV: " + String(err?.message || err);
      body.innerHTML = "";
    }
  }

  async function renderTeacherRekap() {
    const listEl = document.getElementById("studentRekapList");
    const tListEl = document.getElementById("teacherList");
    const aListEl = document.getElementById("adminList");
    const sess = loadSession();
    if (!listEl || !isStaff(sess)) return;

    const isAdmin = sess.role === "admin";
    listEl.innerHTML = `<p class="rekap-empty">Memuat data siswa...</p>`;
    if (isAdmin && tListEl) tListEl.innerHTML = `<p class="rekap-empty">Memuat data guru...</p>`;
    if (isAdmin && aListEl) aListEl.innerHTML = `<p class="rekap-empty">Memuat data admin...</p>`;

    let rekap = [];
    let teachers = [];
    let admins = [];

    if (IS_ONLINE) {
      try {
        const res = await apiCall({
          action: "list_rekap",
          actorId: sess.id,
        });
        if (res && res.ok) {
          rekap = res.rekap || [];
          teachers = res.teachers || [];
          admins = res.admins || [];
        } else {
          listEl.innerHTML = `<p class="rekap-empty">${escapeHTML(res.error || "Gagal memuat data.")}</p>`;
          return;
        }
      } catch {
        listEl.innerHTML = `<p class="rekap-empty">Gagal terhubung ke server.</p>`;
        return;
      }
    } else {
      const db = loadLocalDB();
      admins = db.admins;
      teachers = db.teachers.map((t) => ({
        ...t,
        jumlahSiswa: db.students.filter((s) => s.guruId === t.id).length
      }));
      const guruMap = Object.fromEntries(teachers.map((t) => [t.id, t]));
      let students = db.students;
      if (!isAdmin) students = students.filter((s) => s.guruId === sess.id);
      rekap = students.map((s) => ({
        id: s.id,
        username: s.username || normUsername(s.nama),
        nama: s.nama,
        avatar: s.avatar || "🧒",
        password: getPass(s),
        guruId: s.guruId,
        guruNama: guruMap[s.guruId]?.nama || "Belum ditentukan",
        aksesModul: normalizeAkses(s.aksesModul, "siswa"),
        aktifSampai: normalizeDateStr(s.aktifSampai),
        tanggalLahir: s.tanggalLahir || "", jenisKelamin: s.jenisKelamin || "",
        namaWali: s.namaWali || "", kontakWali: s.kontakWali || "", catatanGuru: s.catatanGuru || "",
        fotoDriveId: s.fotoDriveId || "", photoDataUrl: s.photoDataUrl || "",
        stars: { ...emptyStars(), ...(s.stars || {}) },
        total: getTotalStars(s.stars)
      }));
    }

    cachedTeachers = teachers;
    cachedAdmins = admins;
    cachedRekap = rekap;
    populateGuruSelects(teachers);
    renderLearningResults();

    const totalStudents = rekap.length;
    const totalStarsAll = rekap.reduce((a, r) => a + (Number(r.total) || 0), 0);
    const avgStars = totalStudents ? (totalStarsAll / totalStudents).toFixed(1) : "0";

    const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = String(val); };
    setTxt("tdTotalTeachers", teachers.length);
    setTxt("tdTotalStudents", totalStudents);
    setTxt("tdTotalStars", totalStarsAll);
    setTxt("tdAvgStars", avgStars);

    if (isAdmin && aListEl) {
      if (!admins.length) {
        aListEl.innerHTML = `<p class="rekap-empty">Belum ada akun admin.</p>`;
      } else {
        aListEl.innerHTML = admins.map((a) => `
          <div class="rekap-row">
            <div class="rekap-user">
              <span class="rekap-avatar">${escapeHTML(a.avatar || "🛡️")}</span>
              <div>
                <div class="rekap-name">${escapeHTML(a.nama)} <span style="font-size:0.78rem;color:#6d28d9;font-weight:700;">(@${escapeHTML(a.username)})</span></div>
                <div class="rekap-meta">Email: <b>${escapeHTML(a.email || "—")}</b></div>
              </div>
            </div>
            <div class="rekap-actions">
              <button class="btn-mini-edit" type="button" data-edit-admin="${escapeHTML(a.id)}">Edit</button>
              ${a.id !== sess.id ? `<button class="btn-mini-del" type="button" data-del-admin="${escapeHTML(a.id)}">Hapus</button>` : `<span class="guru-badge">Akun Aktif</span>`}
            </div>
          </div>
        `).join("");

        aListEl.querySelectorAll("[data-edit-admin]").forEach((btn) => {
          btn.addEventListener("click", () => openEditUserModal("admin", cachedAdmins.find((a) => a.id === btn.dataset.editAdmin)));
        });

        aListEl.querySelectorAll("[data-del-admin]").forEach((btn) => {
          btn.addEventListener("click", async () => {
            const id = btn.dataset.delAdmin;
            if (!confirm("Hapus akun admin ini?")) return;
            if (IS_ONLINE) {
              const res = await apiCall({ action: "delete_admin", actorId: sess.id, adminId: id });
              if (!res.ok) return showToast(res.error || "Gagal menghapus admin");
            } else {
              const db = loadLocalDB();
              db.admins = db.admins.filter((a) => a.id !== id);
              saveLocalDB(db);
            }
            showToast("Akun admin dihapus");
            renderTeacherRekap();
          });
        });
      }
    }

    if (isAdmin && tListEl) {
      if (!teachers.length) {
        tListEl.innerHTML = `<p class="rekap-empty">Belum ada akun guru. Tambahkan guru baru di atas.</p>`;
      } else {
        tListEl.innerHTML = teachers.map((t) => `
          <div class="rekap-row">
            <div class="rekap-user">
              <span class="rekap-avatar">${escapeHTML(t.avatar || "👩‍🏫")}</span>
              <div>
                <div class="rekap-name">${escapeHTML(t.nama)} <span style="font-size:0.78rem;color:#6d28d9;font-weight:700;">(@${escapeHTML(t.username)})</span></div>
                <div class="rekap-meta">Kelas: <b>${escapeHTML(t.kelas || "—")}</b> · 👥 <b>${t.jumlahSiswa}</b> siswa</div>
              </div>
            </div>
            <div class="rekap-actions">
              <button class="btn-mini-edit" type="button" data-edit-teacher="${escapeHTML(t.id)}">Edit</button>
              <button class="btn-mini-del" type="button" data-del-teacher="${escapeHTML(t.id)}">Hapus</button>
            </div>
          </div>
        `).join("");

        tListEl.querySelectorAll("[data-edit-teacher]").forEach((btn) => {
          btn.addEventListener("click", () => openEditUserModal("guru", cachedTeachers.find((t) => t.id === btn.dataset.editTeacher)));
        });

        tListEl.querySelectorAll("[data-del-teacher]").forEach((btn) => {
          btn.addEventListener("click", async () => {
            const id = btn.dataset.delTeacher;
            if (!confirm("Hapus akun guru ini?")) return;
            if (IS_ONLINE) {
              const res = await apiCall({ action: "delete_teacher", actorId: sess.id, teacherId: id });
              if (!res.ok) return showToast(res.error || "Gagal menghapus guru");
            } else {
              const db = loadLocalDB();
              db.teachers = db.teachers.filter((t) => t.id !== id);
              saveLocalDB(db);
            }
            showToast("Akun guru dihapus");
            renderTeacherRekap();
          });
        });
      }
    }

    if (!rekap.length) {
      listEl.innerHTML = `<p class="rekap-empty">${isAdmin ? "Belum ada data siswa." : "Belum ada siswa bimbingan Anda. Tambahkan siswa baru di formulir di atas."}</p>`;
      return;
    }

    listEl.innerHTML = rekap.map((r) => {
      const st = { ...emptyStars(), ...(r.stars || {}) };
      const starSummary = ALL_MODULES.map((m) => `${m.icon}${st[m.id]}`).join(" ");
      return `
      <div class="rekap-row">
        <div class="rekap-user">
          <span class="rekap-avatar" data-photo-student="${escapeHTML(r.id)}">${escapeHTML(r.avatar)}</span>
          <div>
            <div class="rekap-name">
              ${escapeHTML(r.nama)}
              <span style="font-size:0.78rem;color:#6d28d9;font-weight:700;">(@${escapeHTML(r.username || normUsername(r.nama))})</span>
              ${isAdmin ? `<span class="guru-badge">Guru: ${escapeHTML(r.guruNama)}</span>` : ""}
            </div>
            <div class="rekap-meta">${starSummary}</div>
            <div class="rekap-meta">🎂 ${escapeHTML(r.tanggalLahir || "Tanggal lahir belum diisi")} · 👨‍👩‍👧 ${escapeHTML(r.namaWali || "Wali belum diisi")}</div>
            <div class="rekap-meta">🔓 Izin Modul: <b>${escapeHTML(formatAksesRingkas(r.aksesModul))}</b></div>
            <div class="rekap-meta" style="margin-top:3px;">${formatAktifBadge(r.aktifSampai)}</div>
          </div>
        </div>
        <div class="rekap-actions">
          ${isAdmin && teachers.length ? `
            <select class="inline-guru-select" data-assign-student="${escapeHTML(r.id)}" aria-label="Pindah Guru">
              ${teachers.map((t) => `<option value="${escapeHTML(t.id)}" ${t.id === r.guruId ? "selected" : ""}>${escapeHTML(t.nama)}</option>`).join("")}
            </select>
          ` : ""}
          <span class="rekap-total">⭐ ${r.total}</span>
          <button class="btn-mini-edit" type="button" data-edit-student="${escapeHTML(r.id)}">Edit</button>
          <button class="btn-mini-del" type="button" data-del-student="${escapeHTML(r.id)}">Hapus</button>
        </div>
      </div>`;
    }).join("");

    // Foto dimuat hanya melalui API yang memeriksa sesi dan hak akses staff.
    listEl.querySelectorAll("[data-photo-student]").forEach(async (avatarEl) => {
      const rec = cachedRekap.find((item) => String(item.id) === String(avatarEl.dataset.photoStudent));
      if (!rec) return;
      if (rec.photoDataUrl) {
        avatarEl.innerHTML = `<img src="${rec.photoDataUrl}" alt="Foto ${escapeHTML(rec.nama)}" class="rekap-student-photo">`;
      } else if (IS_ONLINE && rec.fotoDriveId) {
        try {
          const photoRes = await apiCall({ action: "get_student_photo", actorId: sess.id, userId: rec.id });
          if (photoRes?.ok && photoRes.photoDataUrl) {
            avatarEl.innerHTML = `<img src="${photoRes.photoDataUrl}" alt="Foto ${escapeHTML(rec.nama)}" class="rekap-student-photo">`;
          }
        } catch (ignored) {}
      }
    });

    listEl.querySelectorAll("[data-assign-student]").forEach((sel) => {
      sel.addEventListener("change", async () => {
        const userId = sel.dataset.assignStudent;
        const guruId = sel.value;
        if (IS_ONLINE) {
          const res = await apiCall({ action: "assign_student_guru", actorId: sess.id, userId, guruId });
          if (!res.ok) return showToast(res.error || "Gagal memindahkan guru");
        } else {
          const db = loadLocalDB();
          const st = db.students.find((s) => s.id === userId);
          if (st) st.guruId = guruId;
          saveLocalDB(db);
        }
        showToast("Guru penanggung jawab diperbarui");
        renderTeacherRekap();
      });
    });

    listEl.querySelectorAll("[data-edit-student]").forEach((btn) => {
      btn.addEventListener("click", () => openEditUserModal("siswa", cachedRekap.find((r) => r.id === btn.dataset.editStudent)));
    });

    listEl.querySelectorAll("[data-del-student]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.delStudent;
        if (!confirm("Hapus profil siswa ini?")) return;
        if (IS_ONLINE) {
          const res = await apiCall({ action: "delete_student", actorId: sess.id, userId: id });
          if (!res.ok) return showToast(res.error || "Gagal menghapus siswa");
        } else {
          const db = loadLocalDB();
          db.students = db.students.filter((s) => s.id !== id);
          saveLocalDB(db);
        }
        showToast("Siswa dihapus");
        renderTeacherRekap();
      });
    });
    renderActivityLogs();
  }

  document.addEventListener("DOMContentLoaded", () => {
    const bindPhotoPreview = (inputId, previewId) => {
      const input = document.getElementById(inputId);
      const preview = document.getElementById(previewId);
      if (!input || !preview) return;
      input.addEventListener("change", async () => {
        const file = input.files?.[0];
        if (!file) { preview.removeAttribute("src"); preview.classList.add("hidden"); return; }
        try {
          const dataUrl = await fileToDataUrl(file);
          preview.src = dataUrl;
          preview.classList.remove("hidden");
        } catch (err) {
          input.value = "";
          preview.removeAttribute("src");
          preview.classList.add("hidden");
          showToast(err.message || "Foto tidak valid");
        }
      });
    };
    bindPhotoPreview("newStudentPhoto", "newStudentPhotoPreview");
    bindPhotoPreview("editStudentPhoto", "editStudentPhotoPreview");

    const bgmHome = document.getElementById("bgmHome");
    const btnMusic = document.getElementById("btnMusic");
    const musicIcon = document.getElementById("musicIcon");
    const btnSfx = document.getElementById("btnSfx");
    const btnTrophy = document.getElementById("btnTrophy");
    const btnEditName = document.getElementById("btnEditName");
    const btnParentGuide = document.getElementById("btnParentGuide");
    const btnReset = document.getElementById("btnReset");
    const btnLogout = document.getElementById("btnLogout");
    const btnTeacherPanel = document.getElementById("btnTeacherPanel");
    const btnPreviewStudent = document.getElementById("btnPreviewStudent");
    const btnRefreshRekap = document.getElementById("btnRefreshRekap");
    const nameForm = document.getElementById("nameForm");
    const nameInput = document.getElementById("nameInput");

    const tabStudent = document.getElementById("tabStudent");
    const tabTeacher = document.getElementById("tabTeacher");
    const studentLoginForm = document.getElementById("studentLoginForm");
    const teacherLoginForm = document.getElementById("teacherLoginForm");
    const studentErr = document.getElementById("studentLoginError");
    const teacherErr = document.getElementById("teacherLoginError");
    const addAdminForm = document.getElementById("addAdminForm");
    const addTeacherForm = document.getElementById("addTeacherForm");
    const addStudentForm = document.getElementById("addStudentForm");

    document.querySelectorAll("[data-close]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.dataset.close));
    });
    document.querySelectorAll(".modal-backdrop, .login-overlay").forEach((bd) => {
      bd.addEventListener("click", (e) => {
        if (e.target === bd) bd.classList.add("hidden");
      });
    });

    const openLogin = () => openModal("loginOverlay");
    document.getElementById("btnOpenLogin")?.addEventListener("click", openLogin);
    document.getElementById("btnHeroLogin")?.addEventListener("click", openLogin);

    tabStudent?.addEventListener("click", () => {
      tabStudent.classList.add("active");
      tabTeacher.classList.remove("active");
      studentLoginForm?.classList.remove("hidden");
      teacherLoginForm?.classList.add("hidden");
    });
    tabTeacher?.addEventListener("click", () => {
      tabTeacher.classList.add("active");
      tabStudent.classList.remove("active");
      teacherLoginForm?.classList.remove("hidden");
      studentLoginForm?.classList.add("hidden");
    });

    studentLoginForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      studentErr?.classList.add("hidden");
      const username = normUsername(document.getElementById("studentUsername")?.value);
      const password = (document.getElementById("studentPassword")?.value || "").trim();

      if (!username || !password) {
        studentErr.textContent = "Masukkan username dan password.";
        studentErr.classList.remove("hidden");
        return;
      }

      if (IS_ONLINE) {
        try {
          const res = await apiCall({ action: "login", role: "siswa", username, password });
          if (!res.ok) {
            studentErr.textContent = res.error || "Username atau password salah.";
            studentErr.classList.remove("hidden");
            return;
          }
          saveSession({
            ...res.user,
            aktifSampai: normalizeDateStr(res.user.aktifSampai),
            aksesModul: normalizeAkses(res.user.aksesModul, "siswa"),
            stars: { ...emptyStars(), ...(res.stars || {}) }
          });
        } catch {
          studentErr.textContent = "Gagal terhubung ke server.";
          studentErr.classList.remove("hidden");
          return;
        }
      } else {
        const db = loadLocalDB();
        const found = db.students.find((s) => normUsername(s.username || s.nama) === username || normUsername(s.nama) === username);
        if (!found) {
          studentErr.textContent = "Username tidak ditemukan.";
          studentErr.classList.remove("hidden");
          return;
        }
        if (getPass(found) !== password) {
          studentErr.textContent = "Password salah. Coba lagi ya!";
          studentErr.classList.remove("hidden");
          return;
        }
        if (isExpiredDate(found.aktifSampai)) {
          studentErr.textContent = `Masa aktif akun sudah berakhir (${formatTanggalIndo(found.aktifSampai)}). Hubungi guru/admin.`;
          studentErr.classList.remove("hidden");
          return;
        }
        const guru = db.teachers.find((t) => t.id === found.guruId);
        saveSession({
          id: found.id,
          username: found.username,
          nama: found.nama,
          role: "siswa",
          avatar: found.avatar,
          guruId: found.guruId,
          guruNama: guru ? guru.nama : "",
          aktifSampai: normalizeDateStr(found.aktifSampai),
          aksesModul: normalizeAkses(found.aksesModul, "siswa"),
          stars: { ...emptyStars(), ...(found.stars || {}) }
        });
      }

      teacherPreviewMode = false;
      document.getElementById("studentPassword").value = "";
      syncUI();
      const s = loadSession();
      showToast(`Halo, ${s.nama}! 👋`);
      speak(`Halo ${s.nama}! Mau belajar apa hari ini?`);
    });

    teacherLoginForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      teacherErr?.classList.add("hidden");
      const username = normUsername(document.getElementById("teacherUsername")?.value);
      const password = (document.getElementById("teacherPassword")?.value || "").trim();

      if (IS_ONLINE) {
        try {
          const res = await apiCall({ action: "login", role: "guru", username, password });
          if (!res.ok) {
            teacherErr.textContent = res.error || "Username atau password salah.";
            teacherErr.classList.remove("hidden");
            return;
          }
          saveSession({
            ...res.user,
            aksesModul: ["ALL"],
            stars: { ...emptyStars(), ...(res.stars || {}) }
          });
        } catch {
          teacherErr.textContent = "Gagal terhubung ke server.";
          teacherErr.classList.remove("hidden");
          return;
        }
      } else {
        const db = loadLocalDB();
        const staff = [...db.admins, ...db.teachers];
        const found = staff.find((u) => normUsername(u.username) === username || (u.email && u.email.toLowerCase() === username));
        if (!found) {
          teacherErr.textContent = "Username/Email Guru atau Admin tidak ditemukan.";
          teacherErr.classList.remove("hidden");
          return;
        }
        if (getPass(found) !== password) {
          teacherErr.textContent = "Password salah. Coba lagi ya!";
          teacherErr.classList.remove("hidden");
          return;
        }
        saveSession({
          id: found.id,
          username: found.username,
          nama: found.nama,
          role: found.role,
          avatar: found.avatar,
          kelas: found.kelas || "",
          email: found.email || "",
          aksesModul: ["ALL"],
          stars: emptyStars()
        });
      }

      teacherPreviewMode = false;
      document.getElementById("teacherPassword").value = "";
      syncUI();
      const s = loadSession();
      showToast(s.role === "admin" ? "Selamat datang di Dashboard Admin 🛡️" : "Selamat datang di Dashboard Guru 👩‍🏫");
      renderTeacherRekap();
    });

    btnLogout?.addEventListener("click", async () => {
      if (!confirm("Keluar dari akun ini?")) return;
      const sess = loadSession();
      let serverLogoutOk = true;
      if (IS_ONLINE && sess && sess.id && sess.sessionToken) {
        try {
          const res = await apiCall({ action: "logout", userId: sess.id });
          serverLogoutOk = !!(res && res.ok);
        } catch (_) {
          serverLogoutOk = false;
        }
      }
      saveSession(null);
      teacherPreviewMode = false;
      syncUI();
      showToast(serverLogoutOk ? "Berhasil keluar" : "Keluar dari perangkat ini. Sesi server perlu diperiksa jika login berikutnya tertolak.");
    });

    btnPreviewStudent?.addEventListener("click", () => {
      teacherPreviewMode = true;
      syncUI();
      showToast("Mode pratinjau anak aktif");
    });

    btnTeacherPanel?.addEventListener("click", () => {
      teacherPreviewMode = false;
      syncUI();
      renderTeacherRekap();
    });

    btnRefreshRekap?.addEventListener("click", () => {
      renderTeacherRekap();
      showToast("Data diperbarui");
    });
    document.getElementById("filterLogSiswa")?.addEventListener("change", drawActivityLogs);
    document.getElementById("filterLogModul")?.addEventListener("change", drawActivityLogs);
    document.getElementById("btnResetActivityLogs")?.addEventListener("click", () => resetServerHistory("logs"));
    document.getElementById("btnResetModuleStudentLogs")?.addEventListener("click", () => resetStudentModuleLogs());

    addAdminForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const sess = loadSession();
      if (!sess || sess.role !== "admin") return;

      const nama = (document.getElementById("newAdminName")?.value || "").trim();
      const username = normUsername(document.getElementById("newAdminUsername")?.value);
      const password = (document.getElementById("newAdminPassword")?.value || "").trim();
      const email = (document.getElementById("newAdminEmail")?.value || "").trim();

      if (!nama || !username || password.length < 4 || !email) {
        return showToast("Lengkapi nama, username, password (min 4 karakter), dan email");
      }

      if (IS_ONLINE) {
        const res = await apiCall({ action: "add_admin", actorId: sess.id, nama, username, password, email });
        if (!res.ok) return showToast(res.error || "Gagal menambah admin");
      } else {
        const db = loadLocalDB();
        if ([...db.admins, ...db.teachers, ...db.students].some((u) => normUsername(u.username) === username)) {
          return showToast("Username sudah digunakan!");
        }
        db.admins.push({ id: "admin_" + username.replace(/[^a-z0-9_-]/g, ""), nama, username, password, email, avatar: "🛡️", role: "admin", aksesModul: ["ALL"] });
        saveLocalDB(db);
      }

      addAdminForm.reset();
      showToast(`Admin ${nama} ditambahkan!`);
      renderTeacherRekap();
    });

    addTeacherForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const sess = loadSession();
      if (!sess || sess.role !== "admin") return;

      const nama = (document.getElementById("newTeacherName")?.value || "").trim();
      const username = normUsername(document.getElementById("newTeacherUsername")?.value);
      const password = (document.getElementById("newTeacherPassword")?.value || "").trim();
      const kelas = (document.getElementById("newTeacherKelas")?.value || "").trim();
      const avatar = document.getElementById("newTeacherAvatar")?.value || "👩‍🏫";

      if (!nama || !username || password.length < 4 || !kelas) {
        return showToast("Lengkapi nama lengkap, username, password (min 4 karakter), dan kelas");
      }

      if (IS_ONLINE) {
        const res = await apiCall({ action: "add_teacher", actorId: sess.id, nama, username, password, kelas, avatar });
        if (!res.ok) return showToast(res.error || "Gagal menambah guru");
      } else {
        const db = loadLocalDB();
        if ([...db.admins, ...db.teachers, ...db.students].some((u) => normUsername(u.username) === username)) {
          return showToast("Username sudah digunakan!");
        }
        db.teachers.push({ id: "guru_" + username.replace(/[^a-z0-9_-]/g, ""), nama, username, password, kelas, avatar, role: "guru", aksesModul: ["ALL"] });
        saveLocalDB(db);
      }

      addTeacherForm.reset();
      showToast(`Guru ${nama} ditambahkan!`);
      renderTeacherRekap();
    });

    addStudentForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const sess = loadSession();
      if (!isStaff(sess)) return;

      const nama = (document.getElementById("newStudentName")?.value || "").trim();
      const username = normUsername(document.getElementById("newStudentUsername")?.value);
      const password = (document.getElementById("newStudentPassword")?.value || "").trim();
      const avatar = document.getElementById("newStudentAvatar")?.value || "🧒";
      const guruId = sess.role === "guru"
        ? sess.id
        : (document.getElementById("newStudentGuru")?.value || cachedTeachers[0]?.id || "");
      const aksesModul = readCheckedModules("newAksesCheckboxes");
      const aktifSampai = normalizeDateStr(document.getElementById("newStudentAktifSampai")?.value);
      const tanggalLahir = normalizeDateStr(document.getElementById("newStudentTanggalLahir")?.value);
      const jenisKelamin = document.getElementById("newStudentJenisKelamin")?.value || "";
      const namaWali = (document.getElementById("newStudentNamaWali")?.value || "").trim();
      const kontakWali = (document.getElementById("newStudentKontakWali")?.value || "").trim();
      const catatanGuru = (document.getElementById("newStudentCatatanGuru")?.value || "").trim();
      const photoFile = document.getElementById("newStudentPhoto")?.files?.[0] || null;
      if (photoFile && (!/^image\/(jpeg|png|webp)$/.test(photoFile.type || "") || photoFile.size > 12 * 1024 * 1024)) {
        return showToast("Pilih foto JPG/PNG/WebP dengan ukuran asli maksimal 12 MB");
      }

      if (!nama || !username || password.length < 4) {
        return showToast("Lengkapi nama lengkap, username, dan password (min 4 karakter)");
      }
      if (sess.role === "admin" && !guruId) {
        return showToast("Tambahkan & pilih Nama Guru terlebih dahulu");
      }

      if (IS_ONLINE) {
        const res = await apiCall({
          action: "add_student",
          actorId: sess.id,
          nama,
          username,
          password,
          avatar,
          guruId,
          aksesModul,
          aktifSampai,
          tanggalLahir,
          jenisKelamin,
          namaWali,
          kontakWali,
          catatanGuru
        });
        if (!res.ok) return showToast(res.error || "Gagal menambah siswa");
        if (photoFile && res.id) {
          try {
            const photoRes = await saveStudentPhotoForStaff(sess.id, res.id, photoFile);
            if (!photoRes.ok) showToast(photoRes.error || "Siswa dibuat, tetapi foto belum tersimpan");
          } catch (photoError) {
            showToast("Siswa dibuat, tetapi foto gagal disimpan: " + (photoError.message || "periksa foto"));
          }
        }
      } else {
        const db = loadLocalDB();
        if ([...db.admins, ...db.teachers, ...db.students].some((u) => normUsername(u.username || u.nama) === username)) {
          return showToast("Username sudah digunakan!");
        }
        db.students.push({
          id: "siswa_" + username.replace(/[^a-z0-9_-]/g, ""),
          nama,
          username,
          password,
          avatar,
          guruId,
          aksesModul,
          aktifSampai,
          tanggalLahir, jenisKelamin, namaWali, kontakWali, catatanGuru,
          photoDataUrl: photoFile ? await fileToDataUrl(photoFile).catch(() => "") : "",
          stars: emptyStars()
        });
        saveLocalDB(db);
      }

      addStudentForm.reset();
      const addPhotoPreview = document.getElementById("newStudentPhotoPreview");
      if (addPhotoPreview) { addPhotoPreview.removeAttribute("src"); addPhotoPreview.classList.add("hidden"); }
      showToast(`Siswa ${nama} (@${username}) ditambahkan!`);
      renderTeacherRekap();
    });

    document.getElementById("editUserForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const sess = loadSession();
      if (!isStaff(sess)) return;

      const id = document.getElementById("editUserId").value;
      const role = document.getElementById("editUserRole").value;
      const nama = (document.getElementById("editUserName").value || "").trim();
      const username = normUsername(document.getElementById("editUserUsername").value);
      const password = (document.getElementById("editUserPassword").value || "").trim();
      const avatar = document.getElementById("editUserAvatar").value;
      const email = (document.getElementById("editUserEmail").value || "").trim();
      const kelas = (document.getElementById("editUserKelas").value || "").trim();
      const guruId = document.getElementById("editUserGuru").value;
      const aksesModul = role === "siswa" ? readCheckedModules("editAksesCheckboxes") : ["ALL"];
      const aktifSampai = role === "siswa" ? normalizeDateStr(document.getElementById("editUserAktifSampai")?.value) : "";
      const tanggalLahir = role === "siswa" ? normalizeDateStr(document.getElementById("editStudentTanggalLahir")?.value) : "";
      const jenisKelamin = role === "siswa" ? (document.getElementById("editStudentJenisKelamin")?.value || "") : "";
      const namaWali = role === "siswa" ? (document.getElementById("editStudentNamaWali")?.value || "").trim() : "";
      const kontakWali = role === "siswa" ? (document.getElementById("editStudentKontakWali")?.value || "").trim() : "";
      const catatanGuru = role === "siswa" ? (document.getElementById("editStudentCatatanGuru")?.value || "").trim() : "";
      const photoFile = role === "siswa" ? (document.getElementById("editStudentPhoto")?.files?.[0] || null) : null;
      if (photoFile && (!/^image\/(jpeg|png|webp)$/.test(photoFile.type || "") || photoFile.size > 12 * 1024 * 1024)) {
        return showToast("Pilih foto JPG/PNG/WebP dengan ukuran asli maksimal 12 MB");
      }

      if (!nama || !username || !/^[a-z0-9._-]{3,24}$/.test(username)) {
        return showToast("Nama wajib diisi & username 3–24 karakter tanpa spasi");
      }
      if (password && password.length < 4) {
        return showToast("Password baru minimal 4 karakter");
      }
      if (role === "admin" && !email) {
        return showToast("Email admin wajib diisi");
      }

      if (IS_ONLINE) {
        let payload = { actorId: sess.id, nama, username };
        if (password) payload.password = password;
        if (role === "admin") {
          payload = { ...payload, action: "update_admin", adminId: id, email };
        } else if (role === "guru") {
          payload = { ...payload, action: "update_teacher", teacherId: id, kelas, avatar };
        } else {
          payload = { ...payload, action: "update_student", userId: id, avatar, guruId, aksesModul, aktifSampai, tanggalLahir, jenisKelamin, namaWali, kontakWali, catatanGuru };
        }
        try {
          const res = await apiCall(payload);
          if (!res.ok) return showToast(res.error || "Gagal menyimpan perubahan");
          if (photoFile && role === "siswa") {
            const photoRes = await saveStudentPhotoForStaff(sess.id, id, photoFile);
            if (!photoRes.ok) return showToast(photoRes.error || "Profil tersimpan, tetapi foto gagal disimpan");
          }
        } catch (saveError) {
          return showToast(saveError?.message || "Gagal terhubung ke server");
        }
      } else {
        const db = loadLocalDB();
        const allOthers = [...db.admins, ...db.teachers, ...db.students].filter((u) => u.id !== id);
        if (allOthers.some((u) => normUsername(u.username || u.nama) === username)) {
          return showToast("Username sudah digunakan akun lain!");
        }
        if (role === "admin") {
          const rec = db.admins.find((a) => a.id === id);
          if (rec) { rec.nama = nama; rec.username = username; rec.email = email; if (password) rec.password = password; }
        } else if (role === "guru") {
          const rec = db.teachers.find((t) => t.id === id);
          if (rec) { rec.nama = nama; rec.username = username; rec.kelas = kelas; rec.avatar = avatar; if (password) rec.password = password; }
        } else {
          const rec = db.students.find((s) => s.id === id);
          if (rec) {
            rec.nama = nama; rec.username = username; rec.avatar = avatar;
            rec.aksesModul = aksesModul;
            rec.aktifSampai = aktifSampai;
            rec.tanggalLahir = tanggalLahir; rec.jenisKelamin = jenisKelamin;
            rec.namaWali = namaWali; rec.kontakWali = kontakWali; rec.catatanGuru = catatanGuru;
            if (photoFile) rec.photoDataUrl = await fileToDataUrl(photoFile).catch(() => rec.photoDataUrl || "");
            if (password) rec.password = password;
            if (sess.role === "admin" && guruId) rec.guruId = guruId;
          }
        }
        saveLocalDB(db);
      }

      if (id === sess.id) {
        sess.nama = nama;
        sess.username = username;
        if (role === "admin") sess.email = email;
        saveSession(sess);
        syncUI();
      }

      closeModal("editUserModal");
      showToast("Perubahan akun disimpan ✅");
      renderTeacherRekap();
    });

    btnEditName?.addEventListener("click", () => {
      const sess = loadSession();
      if (nameInput) nameInput.value = sess ? sess.nama : "";
      openModal("nameModal");
      setTimeout(() => nameInput?.focus(), 80);
    });

    nameForm?.addEventListener("submit", (e) => {
      e.preventDefault();
      const sess = loadSession();
      if (!sess) return;
      sess.nama = (nameInput?.value || "").trim() || sess.nama;
      saveSession(sess);
      syncUI();
      closeModal("nameModal");
      showToast(`Halo, ${sess.nama}! 👋`);
    });

    btnTrophy?.addEventListener("click", () => {
      renderTrophies();
      openModal("trophyModal");
    });

    btnParentGuide?.addEventListener("click", () => openModal("guideModal"));

    btnSfx?.addEventListener("click", () => {
      const db = loadLocalDB();
      db.sfx = !db.sfx;
      saveLocalDB(db);
      syncUI();
      showToast(db.sfx ? "Suara pemandu aktif 🔊" : "Suara pemandu dimatikan");
      if (db.sfx) speak("Suara pemandu aktif!");
    });

    if (btnMusic && bgmHome) {
      btnMusic.addEventListener("click", async () => {
        try {
          if (bgmHome.paused) {
            await bgmHome.play();
            btnMusic.classList.add("is-on");
            if (musicIcon) musicIcon.textContent = "🎶";
            showToast("Musik latar diputar 🎵");
          } else {
            bgmHome.pause();
            btnMusic.classList.remove("is-on");
            if (musicIcon) musicIcon.textContent = "🎵";
            showToast("Musik dijeda");
          }
        } catch {
          showToast("Ketuk layar sekali lagi untuk memutar musik");
        }
      });
    }

    btnReset?.addEventListener("click", async () => {
      const sess = loadSession();

      if (!sess) {
        showToast("Belum ada akun yang masuk");
        return;
      }

      if (sess.role !== "siswa") {
        showToast("Reset progres hanya tersedia untuk akun siswa.");
        return;
      }

      if (!confirm("Reset semua progres bintang akun ini menjadi 0?")) return;

      btnReset.disabled = true;

      try {
        // Server menjadi sumber utama saat aplikasi online.
        if (IS_ONLINE) {
          const res = await apiCall({
            action: "reset_progress",
            userId: sess.id
          });

          if (!res || res.ok !== true) {
            throw new Error(res?.error || "Reset gagal disimpan ke database.");
          }
        }

        // Perbarui cache lokal hanya setelah reset server berhasil.
        sess.stars = emptyStars();
        saveSession(sess);

        [
          "paud_baca_stars",
          "nusa_ayo_menulis_v7",
          "nusa_ayo_berhitung_v3",
          "nusa_draw_stars",
          "nusa_draw_done",
          "nusa_warna_v4_stars",
          "nusa_warna_v4_done",
          "nusa_ayo_mengaji_stars",
          "nusa_ayo_logika_v1",
          "cache_3bahasa_server"
        ].forEach((key) => localStorage.removeItem(key));

        const db = loadLocalDB();
        const student = db.students.find((s) => s.id === sess.id);
        if (student) {
          student.stars = emptyStars();
          saveLocalDB(db);
        }

        syncUI();
        showToast(
          IS_ONLINE
            ? "Progres berhasil direset dan disimpan ke server."
            : "Progres lokal berhasil direset ke 0."
        );
      } catch (err) {
        console.error("Reset progres gagal:", err);
        showToast(err.message || "Reset gagal. Silakan coba lagi.");
      } finally {
        btnReset.disabled = false;
      }
    });

    document.querySelectorAll(".world-card").forEach((card) => {
      card.addEventListener("click", (e) => {
        const sess = loadSession();
        if (!sess) {
          e.preventDefault();
          showToast("Silakan login dulu untuk membuka modul 🔒");
          openModal("loginOverlay");
          return;
        }
        const modId = card.dataset.module;
        if (!punyaAksesModul(sess, modId)) {
          e.preventDefault();
          showToast("Akun belum memiliki izin akses ke modul ini. Hubungi guru/admin 🔒");
          speak("Akun belum punya izin akses ke modul ini.");
          return;
        }
        if (card.dataset.speak) speak(card.dataset.speak);
      });
    });

    const bootSess = loadSession();
    if (bootSess && bootSess.role === "siswa" && isExpiredDate(bootSess.aktifSampai)) {
      saveSession(null);
      showToast("Masa aktif akun sudah berakhir. Hubungi guru/admin 🔒");
      openModal("loginOverlay");
    }

    syncUI();
    const qs = new URLSearchParams(window.location.search);
    if (qs.get("expired") === "1") {
      showToast("Masa aktif akun sudah berakhir. Hubungi guru/admin 🔒");
      openModal("loginOverlay");
    } else if (!loadSession() && qs.get("needLogin") === "1") {
      showToast("Silakan login dulu untuk membuka modul 🔒");
      openModal("loginOverlay");
    } else if (qs.get("noAccess")) {
      showToast(`Belum ada izin akses untuk modul ${qs.get("noAccess")} 🔒`);
    }

    const active = loadSession();
    if (isStaff(active) && !teacherPreviewMode) {
      renderTeacherRekap();
    } else if (active && active.role === "siswa" && IS_ONLINE) {
      apiCall({ action: "get_progress", userId: active.id })
        .then((res) => {
          if (res && res.ok) {
            const latest = loadSession();
            if (latest && latest.id === active.id) {
              const expServer = normalizeDateStr(res.aktifSampai);
              if (isExpiredDate(expServer)) {
                saveSession(null);
                syncUI();
                showToast("Masa aktif akun sudah berakhir. Hubungi guru/admin 🔒");
                openModal("loginOverlay");
                return;
              }
              const cur = latest.stars || {};
              const nextStars = {};
              MODULE_IDS.forEach((m) => {
                nextStars[m] = Math.max(Number(cur[m]) || 0, Number((res.stars || {})[m]) || 0);
              });
              latest.stars = nextStars;
              latest.aktifSampai = expServer;
              if (Array.isArray(res.aksesModul)) {
                latest.aksesModul = normalizeAkses(res.aksesModul, "siswa");
              }
              saveSession(latest);
              syncUI();
            }
          }
        })
        .catch(() => {});
    }
  });


  // Reset terpisah per siswa/modul. Backend wajib memvalidasi role, penugasan, dan DEV.
  async function resetStudentModuleLogs() {
    const sess = loadSession();
    if (!sess || !["admin", "guru"].includes(String(sess.role || ""))) {
      showToast("Reset hanya tersedia untuk Admin dan Guru."); return;
    }
    if (!IS_ONLINE) { showToast("Reset membutuhkan koneksi ke backend DEV."); return; }
    const studentSelect = document.getElementById("resetModuleStudent");
    const moduleSelect = document.getElementById("resetActivityModule");
    const actionSelect = document.getElementById("resetDataAction");
    const studentId = String(studentSelect?.value || "").trim();
    const moduleId = String(moduleSelect?.value || "").trim().toLowerCase();
    const operation = String(actionSelect?.value || "activity").trim().toLowerCase();
    const moduleInfo = ALL_MODULES.find((m) => m.id === moduleId);
    const operations = {
      activity: { label: "Reset Aktivitas", phrase: "RESET AKTIVITAS", description: "Hanya riwayat aktivitas/log." },
      progress: { label: "Reset Progres", phrase: "RESET PROGRES", description: "Hanya catatan progres pengerjaan; nilai dan bintang tetap." },
      stars: { label: "Reset Bintang", phrase: "RESET BINTANG", description: "Hanya bintang modul; progres dan nilai tetap." },
      scores: { label: "Reset Nilai", phrase: "RESET NILAI", description: "Hanya hasil/nilai modul; progres dan bintang tetap." },
      total: { label: "Reset Total Modul", phrase: "RESET TOTAL MODUL", description: "Aktivitas, progres, bintang, dan nilai untuk modul ini akan direset." }
    };
    const op = operations[operation];
    if (!studentId) { showToast("Pilih siswa terlebih dahulu."); studentSelect?.focus(); return; }
    if (!moduleInfo) { showToast("Pilih salah satu dari 8 modul."); moduleSelect?.focus(); return; }
    if (!op) { showToast("Jenis reset tidak valid."); return; }
    const student = cachedRekap.find((r) => String(r.id) === studentId);
    if (!student) { showToast("Siswa tidak ditemukan. Muat ulang data."); return; }
    const accepted = window.confirm(
      op.label + "\n\nSiswa: " + String(student.nama || "Siswa") + "\nModul: " + moduleInfo.label +
      "\n\n" + op.description + "\n\nTindakan ini tidak dapat dibatalkan dari dashboard. Lanjutkan?"
    );
    if (!accepted) return;
    const typed = window.prompt("Ketik tepat: " + op.phrase + "\nUntuk siswa " + String(student.nama || "siswa") + " — modul " + moduleInfo.label + ".");
    if (typed !== op.phrase) { showToast("Reset dibatalkan. Teks konfirmasi tidak cocok."); return; }
    const button = document.getElementById("btnResetModuleStudentLogs");
    const oldLabel = button ? button.textContent : "";
    if (button) { button.disabled = true; button.textContent = "Memproses..."; }
    try {
      const result = await apiCall({
        action: "reset_student_module_data", actorId: sess.id, sessionToken: sess.sessionToken || sess.session_token || "", studentId, module: moduleId,
        operation, confirmation: "RESET_MODULE_DATA"
      });
      if (!result || result.ok !== true) throw new Error(String(result?.error || "Server tidak mengonfirmasi reset."));
      if (["activity", "total"].includes(operation)) {
        cachedActivityLogs = cachedActivityLogs.filter((l) => !(String(l.userId) === studentId && String(l.modul || "").trim().toLowerCase() === moduleId));
        drawActivityLogs(); await renderActivityLogs();
      }
      if (["stars", "total"].includes(operation)) {
        const rec = cachedRekap.find((r) => String(r.id) === studentId);
        if (rec?.stars) rec.stars[moduleId] = 0;
        if (rec) rec.total = getTotalStars(rec.stars || {});
        renderTeacherRekap();
      }
      const localSyncNote = ["progress", "stars", "total"].includes(operation)
        ? " Progres lokal akan disegarkan saat siswa membuka modul berikutnya."
        : "";
      showToast(op.label + " selesai untuk " + String(student.nama || "siswa") + " — " + moduleInfo.label + ". Data/marker terpengaruh: " + (Number(result.affectedRows) || 0) + "." + localSyncNote);
    } catch (err) {
      showToast(String(err?.message || "Reset gagal atau belum dapat diverifikasi."));
    } finally {
      if (button) { button.disabled = false; button.textContent = oldLabel || "Jalankan Reset"; }
    }
  }

  // Reset riwayat permanen pada sheet DEV; hanya admin dan wajib konfirmasi dua tahap.
  async function resetServerHistory(kind) {
    const sess = loadSession();
    if (!sess || sess.role !== "admin") {
      showToast("Reset riwayat hanya tersedia untuk Admin.");
      return;
    }
    if (!IS_ONLINE) {
      showToast("Reset membutuhkan koneksi ke backend DEV.");
      return;
    }

    const isLogs = kind === "logs";
    const item = isLogs
      ? { action: "reset_logs", phrase: "RESET_LOGS", label: "Log Aktivitas Siswa", buttonId: "btnResetActivityLogs" }
      : { action: "reset_learning_results", phrase: "RESET_NILAI_BELAJAR", label: "Rekap Nilai Belajar Terpadu", buttonId: "btnResetLearningResults" };

    const accepted = window.confirm(
      "PERINGATAN: riwayat " + item.label + " akan dihapus dari spreadsheet DEV.\n\n" +
      "Header sheet, akun, progres, dan bintang tidak ikut dihapus. Tindakan ini tidak dapat dibatalkan dari dashboard.\n\nLanjutkan?"
    );
    if (!accepted) return;

    const typed = window.prompt("Untuk mengonfirmasi, ketik tepat: " + item.phrase);
    if (typed !== item.phrase) {
      showToast("Reset dibatalkan. Teks konfirmasi tidak cocok.");
      return;
    }

    const button = document.getElementById(item.buttonId);
    const oldLabel = button ? button.textContent : "";
    if (button) { button.disabled = true; button.textContent = "Menghapus..."; }
    try {
      const result = await apiCall({ action: item.action, actorId: sess.id, confirmation: item.phrase });
      if (!result || result.ok !== true) {
        throw new Error(String(result?.error || "Server tidak mengonfirmasi reset."));
      }

      if (isLogs) {
        cachedActivityLogs = [];
        try { localStorage.removeItem(LOGS_KEY); } catch (_) {}
        drawActivityLogs();
        await renderActivityLogs();
      } else {
        cachedLearningResults = [];
        drawLearningResults();
        await renderLearningResults();
      }
      const deleted = Number(result.deletedRows) || 0;
      showToast("Reset berhasil: " + item.label + ". " + deleted + " baris riwayat dihapus dari sheet DEV.");
    } catch (err) {
      showToast("Reset gagal: " + String(err?.message || err));
    } finally {
      if (button) { button.disabled = false; button.textContent = oldLabel; }
    }
  }

  const LOGS_KEY = "nusa_activity_logs_v1";
  const LOG_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
  let cachedActivityLogs = [];

  function loadAndPruneLocalLogs() {
    try {
      const cutoff = Date.now() - LOG_RETENTION_MS;
      let logs = JSON.parse(localStorage.getItem(LOGS_KEY) || "[]");
      if (!Array.isArray(logs)) logs = [];
      const cleaned = logs.filter((l) => l && Number(l.ts) >= cutoff);
      if (cleaned.length !== logs.length) {
        localStorage.setItem(LOGS_KEY, JSON.stringify(cleaned));
      }
      return cleaned;
    } catch {
      return [];
    }
  }

  function formatLogTime(ts) {
    try {
      return new Date(Number(ts)).toLocaleString("id-ID", {
        day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit"
      });
    } catch {
      return "";
    }
  }

  function drawActivityLogs() {
    const listEl = document.getElementById("activityLogList");
    if (!listEl) return;
    const fSiswa = document.getElementById("filterLogSiswa")?.value || "";
    const fModul = document.getElementById("filterLogModul")?.value || "";

    const filtered = cachedActivityLogs.filter((l) => {
      if (fSiswa && l.userId !== fSiswa) return false;
      if (fModul && String(l.modul || "").toLowerCase() !== fModul) return false;
      return true;
    });

    if (!filtered.length) {
      listEl.innerHTML = `<p class="rekap-empty">Belum ada aktivitas belajar dalam 7 hari terakhir.</p>`;
      return;
    }

    listEl.innerHTML = filtered.slice(0, 100).map((l) => {
      const modInfo = ALL_MODULES.find((m) => m.id === String(l.modul || "").toLowerCase());
      const modLabel = modInfo ? `${modInfo.icon} ${modInfo.label}` : (l.modul || "Modul");
      return `
        <div class="rekap-row">
          <div class="rekap-user">
            <span class="rekap-avatar">${escapeHTML(l.avatar || "🧒")}</span>
            <div>
              <div class="rekap-name">${escapeHTML(l.nama || "Siswa")} <span class="guru-badge">${escapeHTML(modLabel)}</span></div>
              <div class="rekap-meta">${escapeHTML(l.detail || "Belajar")} · 🕒 ${formatLogTime(l.ts)}</div>
            </div>
          </div>
          <div class="rekap-actions">
            <span class="rekap-total">⭐ ${Number(l.stars) || 0}</span>
          </div>
        </div>
      `;
    }).join("");
  }

  async function renderActivityLogs() {
    const listEl = document.getElementById("activityLogList");
    const selSiswa = document.getElementById("filterLogSiswa");
    const sess = loadSession();
    const resetButton = document.getElementById("btnResetActivityLogs");
    if (resetButton) resetButton.style.display = sess?.role === "admin" ? "inline-flex" : "none";
    const perStudentReset = document.getElementById("resetModuleControls");
    if (perStudentReset) perStudentReset.style.display = isStaff(sess) ? "flex" : "none";
    if (!listEl || !isStaff(sess)) return;

    if (selSiswa) {
      const prev = selSiswa.value;
      selSiswa.innerHTML = `<option value="">Semua Siswa</option>` + cachedRekap.map(
        (r) => `<option value="${escapeHTML(r.id)}">${escapeHTML(r.nama)}</option>`
      ).join("");
      if (prev && cachedRekap.some((r) => r.id === prev)) selSiswa.value = prev;
    }
    const resetStudentSelect = document.getElementById("resetModuleStudent");
    if (resetStudentSelect) {
      const previousStudent = resetStudentSelect.value;
      resetStudentSelect.innerHTML = `<option value="">Pilih siswa...</option>` + cachedRekap.map(
        (r) => `<option value="${escapeHTML(r.id)}">${escapeHTML(r.nama)}${r.kelas ? " · " + escapeHTML(r.kelas) : ""}</option>`
      ).join("");
      if (previousStudent && cachedRekap.some((r) => r.id === previousStudent)) resetStudentSelect.value = previousStudent;
    }

    const cutoff = Date.now() - LOG_RETENTION_MS;
    let logs = [];

    if (IS_ONLINE) {
      try {
        const res = await apiCall({
          action: "list_logs",
          actorId: sess.id,
        });
        if (res && res.ok && Array.isArray(res.logs)) {
          logs = res.logs.filter((l) => l && Number(l.ts) >= cutoff);
        } else {
          logs = loadAndPruneLocalLogs();
        }
      } catch {
        logs = loadAndPruneLocalLogs();
      }
    } else {
      logs = loadAndPruneLocalLogs();
    }

    if (sess.role !== "admin") {
      const allowedIds = new Set(cachedRekap.map((r) => r.id));
      logs = logs.filter((l) => allowedIds.has(l.userId) || l.guruId === sess.id);
    }

    cachedActivityLogs = logs.sort((a, b) => (Number(b.ts) || 0) - (Number(a.ts) || 0));
    drawActivityLogs();
  }

  function fitStudentName() {
    const titleEl = document.getElementById("heroTitleUser");
    const chipEl = document.getElementById("btnEditName");
    const nameEl = document.getElementById("childNameDisplay");
    if (!titleEl || !chipEl || !nameEl || titleEl.classList.contains("hidden")) return;

    const wrapEl = chipEl.closest(".hero-nowrap");
    chipEl.style.fontSize = "";
    chipEl.classList.remove("is-wrapped");
    if (wrapEl) wrapEl.classList.remove("is-wrapped");

    const len = (nameEl.textContent || "").trim().length;
    let scale = 1;
    if (len > 22) scale = 0.72;
    else if (len > 16) scale = 0.80;
    else if (len > 11) scale = 0.88;

    chipEl.style.fontSize = scale.toFixed(2) + "em";

    const maxW = titleEl.clientWidth;
    if (maxW > 0) {
      const targetMax = Math.max(140, maxW - 24);
      while (chipEl.scrollWidth > targetMax && scale > 0.48) {
        scale = Math.max(0.48, scale - 0.04);
        chipEl.style.fontSize = scale.toFixed(2) + "em";
      }
      if (chipEl.scrollWidth > targetMax) {
        chipEl.classList.add("is-wrapped");
        if (wrapEl) wrapEl.classList.add("is-wrapped");
      }
    }
  }
  window.addEventListener("resize", () => requestAnimationFrame(fitStudentName));

})();
