/* Public client configuration. SUPABASE_ANON_KEY is the browser publishable key
   (sb_publishable_...), not a secret and not a user JWT. It is sent only as the
   apikey header. Never put the service role or sb_secret_ key here.
   Leave the URL blank to use on-device accounts only. A repository secret of the
   same name, if set, is written over these values at Pages deploy time. */
(function () {
  var preset = window.CHESSMASTER_CONFIG || {};
  var file = {
    SUPABASE_URL: 'https://gjmbgnhtbccvkxdtkvmj.supabase.co',
    SUPABASE_ANON_KEY: 'sb_publishable_LwH2_7i99YH0aEUHbqr3ZQ_4hJwPahx',
    EMAIL_DOMAIN: 'users.chessmaster.invalid'
  };
  var has = function (k) { return Object.prototype.hasOwnProperty.call(preset, k); };
  window.CHESSMASTER_CONFIG = {
    SUPABASE_URL: has('SUPABASE_URL') ? preset.SUPABASE_URL : file.SUPABASE_URL,
    SUPABASE_ANON_KEY: has('SUPABASE_ANON_KEY') ? preset.SUPABASE_ANON_KEY : file.SUPABASE_ANON_KEY,
    EMAIL_DOMAIN: has('EMAIL_DOMAIN') ? preset.EMAIL_DOMAIN : file.EMAIL_DOMAIN,
    REALTIME: has('REALTIME') ? preset.REALTIME !== false : true
  };
})();
