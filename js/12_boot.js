/* ============================ 14. BOOT ============================
   chess.js is embedded above. The session is restored through `Backend`, but start-up can NEVER hang:
   every awaited step is time-bounded (CFG.BOOT_STEP_MS); on timeout/error we start as guest on memory-only
   storage; an in-app watchdog forces that start after CFG.BOOT_WATCHDOG_MS, and the <head> safety net shows a
   visible error panel if even that fails (e.g. this script never ran). Nothing is hashed during boot. */
(function boot() {
  const msg = document.getElementById('boot-msg');
  let started = false, booted = false;
  const withTimeout = (work, ms, label) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(label + ' timed out after ' + ms + ' ms')), ms);
    Promise.resolve().then(work).then(v => { clearTimeout(timer); resolve(v); }, e => { clearTimeout(timer); reject(e); });
  });
  /** Synchronous final step; runs at most once. `fallback` = start as guest on memory storage. */
  function finish(user, data, fallback, why) {
    if (booted) return; booted = true;
    try {
      if (fallback) { try { useMemoryBackend(); } catch (_) { } user = null; data = null; console.info('[boot] starting as guest with memory-only storage (' + why + ')'); }
      Store.load(data, user && user.id);
      LANG = Store.data.settings.lang === 'en' ? 'en' : 'fa';
      App.init();
      const b = document.getElementById('boot'); if (b) b.remove();
      window.ChessMasterReady = true; try { window.dispatchEvent(new Event('chessmaster:ready')); } catch (_) { }
    } catch (e) {
      console.error('[boot] init failed', e);
      if (typeof window.__cmShowBootError === 'function') window.__cmShowBootError('App.init: ' + (e && e.message)); else if (msg) msg.textContent = 'Startup error: ' + (e && e.message);
    }
  }
  window.__cmForceBoot = why => finish(null, null, true, why || 'forced');
  async function start() {
    if (started) return; started = true;
    if (typeof window.Chess !== 'function') { const sp = document.querySelector('#boot .spinner'); if (sp) sp.remove(); if (msg) msg.textContent = t('boot_fail'); booted = true; return; }
    setTimeout(() => { if (!booted) finish(null, null, true, 'watchdog ' + CFG.BOOT_WATCHDOG_MS + ' ms'); }, CFG.BOOT_WATCHDOG_MS);
    let user = null, data = null;
    try {
      user = await withTimeout(() => Backend.init(), CFG.BOOT_STEP_MS, 'Backend.init');
    } catch (e) { finish(null, null, true, e && e.message); return; }
    try {
      data = await withTimeout(() => Backend.getUserData(user && user.id), CFG.BOOT_DATA_MS, 'Backend.getUserData');
    } catch (e) { console.info('[boot] user data not ready (' + (e && e.message) + '); continuing'); data = null; }
    if (!data && user) {
      data = Store.defaults();
      data.name = user.displayName || user.username || '';
      data.avatar = user.avatar || 0;
    }
    finish(user, data, false);
  }
  // This script is the last element of <body>, so the DOM above is already parsed: start now, with
  // DOMContentLoaded as a backup in case a host delays script execution.
  try { start(); } catch (e) { console.error('[boot] start failed', e); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { start(); });
})();
