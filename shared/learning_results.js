/* NUSA Belajar PAUD — DEV learning-result synchronization.
 * Uses the authenticated student session and the DEV API configured in config.js.
 * Score semantics: quizzes send correct answers / questions; creative/practice tasks send 1/1 only when completed.
 */
(function () {
  'use strict';

  var QUEUE_KEY = 'nusa_learning_results_pending_v1';
  var MAX_QUEUE = 1000;
  var activeFlush = null;

  function readSession() {
    try { return JSON.parse(localStorage.getItem('nusa_session_v1') || 'null'); }
    catch (_) { return null; }
  }

  function apiUrl() {
    var cfg = window.NUSA_CONFIG || {};
    var url = cfg.API_URL || cfg.apiUrl || '';
    return typeof url === 'string' ? url.trim() : '';
  }

  function readQueue() {
    try {
      var rows = JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
      return Array.isArray(rows) ? rows.filter(function (r) { return r && r.resultId && r.userId; }) : [];
    } catch (_) { return []; }
  }

  function writeQueue(rows) {
    try { localStorage.setItem(QUEUE_KEY, JSON.stringify(rows.slice(-MAX_QUEUE))); }
    catch (_) {}
  }

  function makeId(modul) {
    return String(modul || 'modul') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 11);
  }

  async function flushQueue() {
    if (activeFlush) return activeFlush;
    var session = readSession();
    var url = apiUrl();
    if (!session || !session.id || !session.sessionToken || session.role !== 'siswa' || !/^https?:\/\//i.test(url)) {
      return { ok: false, queued: true, reason: 'SESSION_OR_API_UNAVAILABLE' };
    }

    activeFlush = (async function () {
      var snapshot = readQueue();
      var mine = snapshot.filter(function (r) { return String(r.userId) === String(session.id); });
      var notMine = snapshot.filter(function (r) { return String(r.userId) !== String(session.id); });
      var failed = [];
      var saved = 0;
      for (var i = 0; i < mine.length; i++) {
        var row = mine[i];
        try {
          var payload = {
            action: 'save_learning_result',
            userId: String(session.id),
            sessionToken: String(session.sessionToken),
            resultId: String(row.resultId),
            modul: String(row.modul),
            modulId: String(row.modulId),
            judulModul: String(row.judulModul),
            skorBenar: Number(row.skorBenar),
            totalSoal: Number(row.totalSoal)
          };
          var response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(payload)
          });
          var json = await response.json();
          if (typeof window.nusaCheckApiResponse === 'function' && !window.nusaCheckApiResponse(json)) {
            failed.push(row);
            for (var rest = i + 1; rest < mine.length; rest++) failed.push(mine[rest]);
            break;
          }
          if (json && json.ok === true) saved++;
          else failed.push(row);
        } catch (_) {
          failed.push(row);
          for (var rest2 = i + 1; rest2 < mine.length; rest2++) failed.push(mine[rest2]);
          break;
        }
      }
      // Preserve new items added while the network requests were in flight.
      var latest = readQueue();
      var processed = {};
      mine.forEach(function (r) { processed[String(r.resultId)] = true; });
      var concurrent = latest.filter(function (r) { return !processed[String(r.resultId)]; });
      var finalRows = notMine.concat(failed, concurrent);
      writeQueue(finalRows);
      return { ok: failed.length === 0, saved: saved, queued: finalRows.length };
    })().finally(function () { activeFlush = null; });

    return activeFlush;
  }

  window.nusaSaveLearningResult = function (input) {
    var session = readSession();
    if (!session || !session.id || !session.sessionToken || session.role !== 'siswa') {
      return Promise.resolve({ ok: false, queued: false, error: 'Sesi siswa tidak tersedia.' });
    }
    input = input || {};
    var modul = String(input.modul || '').trim().toLowerCase();
    var modulId = String(input.modulId || '').trim().replace(/[\u0000-\u001F\u007F]/g, ' ').slice(0, 120);
    var judulModul = String(input.judulModul || '').trim().replace(/[\u0000-\u001F\u007F]/g, ' ').slice(0, 250);
    var skorBenar = Number(input.skorBenar);
    var totalSoal = Number(input.totalSoal);
    if (!['membaca','menulis','berhitung','menggambar','mewarnai','mengaji','bahasa','logika'].includes(modul) ||
        !modulId || !judulModul || !Number.isInteger(skorBenar) || !Number.isInteger(totalSoal) ||
        skorBenar < 0 || totalSoal < 1 || skorBenar > totalSoal || totalSoal > 10000) {
      return Promise.resolve({ ok: false, queued: false, error: 'Data nilai tidak valid.' });
    }
    var row = {
      resultId: String(input.resultId || makeId(modul)).slice(0, 180),
      userId: String(session.id),
      modul: modul,
      modulId: modulId,
      judulModul: judulModul,
      skorBenar: skorBenar,
      totalSoal: totalSoal
    };
    var queue = readQueue();
    if (!queue.some(function (r) { return String(r.resultId) === row.resultId; })) {
      queue.push(row);
      writeQueue(queue);
    }
    return flushQueue().then(function (status) {
      var stillQueued = readQueue().some(function (r) { return String(r.resultId) === row.resultId; });
      return { ok: !stillQueued, queued: stillQueued, resultId: row.resultId, saved: !stillQueued, transport: status };
    });
  };

  window.nusaFlushLearningResults = flushQueue;
  window.addEventListener('online', function () { flushQueue(); });
  // Retry queued results when the user revisits a module with a valid session.
  setTimeout(function () { flushQueue(); }, 1200);
})();
