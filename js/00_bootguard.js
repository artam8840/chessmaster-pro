/* Boot safety net. It is the first script in the file, so it works even if a later script fails to parse or
   run (for example when a viewer cuts the file short, or a host blocks an API). It records errors, and if the app
   is not ready within 3 s (or an error happens before it is ready) it replaces the spinner with a visible,
   bilingual error panel. It never touches storage or the network. */
(function () {
  var errs = [], shown = false;
  window.__cmBootErrors = errs;
  function add(m) { if (errs.length < 8) errs.push(String(m).slice(0, 300)); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function show(reason) {
    if (reason) add(reason);
    if (window.ChessMasterReady) return;
    var host = document.getElementById('boot') || document.body; if (!host) { setTimeout(function () { show(); }, 200); return; }
    var sp = host.querySelector && host.querySelector('.spinner'); if (sp) sp.style.display = 'none';
    var m = document.getElementById('boot-msg'); if (m) m.style.display = 'none';
    var p = document.getElementById('boot-error');
    if (!p) { p = document.createElement('div'); p.id = 'boot-error'; p.setAttribute('role', 'alert'); p.style.cssText = 'max-width:440px;margin:0 16px;padding:18px 20px;border-radius:12px;background:#262421;color:#eee;font:14px/1.6 system-ui,-apple-system,Segoe UI,Tahoma,sans-serif;text-align:start;box-shadow:0 8px 30px rgba(0,0,0,.4)'; host.appendChild(p); }
    var mainLoaded = typeof window.App === 'object' && !!window.App;
    p.innerHTML = '<div dir="ltr" style="font-weight:800;font-size:16px;margin-bottom:6px">ChessMaster Pro could not start</div>' +
      '<div dir="rtl" style="font-weight:700;margin-bottom:10px">برنامه نتوانست اجرا شود</div>' +
      '<div dir="ltr" style="color:#bbb;margin-bottom:8px">' + (mainLoaded ? 'The app loaded but failed while starting.' : 'The main script did not run. If you opened this file in an app\u2019s preview, the preview may have cut the file short or blocked scripts. Open it in Safari or Chrome, or use the hosted site.') + '</div>' +
      '<div dir="rtl" style="color:#bbb;margin-bottom:10px">' + (mainLoaded ? 'برنامه بارگذاری شد ولی هنگام شروع خطا داد.' : 'اسکریپت اصلی اجرا نشد. اگر فایل را در پیش\u200cنمایش یک اپ باز کرده\u200cاید، ممکن است پیش\u200cنمایش فایل را ناقص باز کرده یا اسکریپت\u200cها را مسدود کرده باشد. آن را در Safari یا Chrome یا نسخه آنلاین باز کنید.') + '</div>' +
      (errs.length ? '<pre style="white-space:pre-wrap;direction:ltr;text-align:left;font:12px/1.4 ui-monospace,Menlo,monospace;background:#1b1a18;padding:8px;border-radius:8px;max-height:140px;overflow:auto;margin:0 0 10px">' + esc(errs.join('\n')) + '</pre>' : '') +
      '<button type="button" id="boot-retry" style="background:#81b64c;color:#fff;border:0;border-radius:8px;padding:9px 16px;font-weight:800;font-size:14px;cursor:pointer">Reload · بارگذاری دوباره</button>';
    var b = document.getElementById('boot-retry'); if (b) b.onclick = function () { try { location.reload(); } catch (_) { } };
    if (!shown) { shown = true; try { console.warn('[boot] start-up problem: ' + errs.join(' | ')); } catch (_) { } }
  }
  window.__cmShowBootError = show;
  window.addEventListener('error', function (e) { add((e && e.message) || 'Script error'); if (!window.ChessMasterReady && !window.__cmForceBoot) show(); });
  window.addEventListener('unhandledrejection', function (e) { var r = e && e.reason; add('Unhandled promise rejection: ' + ((r && r.message) || r)); });
  setTimeout(function () {
    if (window.ChessMasterReady) return;
    // The bundle's own watchdog (BOOT_WATCHDOG_MS) covers a slow health probe.
    // Forcing a memory-only guest here used to fire at 3s, before the 6s probe
    // finished, which dropped the cloud backend and looked like blocked storage.
    if (typeof window.__cmForceBoot === 'function') return;
    show('Not ready after 3 s');
  }, 3000);
})();
