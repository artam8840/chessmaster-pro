/* Public client configuration. The anon key is meant to be public; never put the
   service_role key here. Leave the URL blank to use on-device accounts only. */
(function () {
  var preset = window.CHESSMASTER_CONFIG || {};
  var file = {
    SUPABASE_URL: '',
    SUPABASE_ANON_KEY: '',
    EMAIL_DOMAIN: 'users.chessmaster.invalid'
  };
  window.CHESSMASTER_CONFIG = {
    SUPABASE_URL: preset.SUPABASE_URL || file.SUPABASE_URL,
    SUPABASE_ANON_KEY: preset.SUPABASE_ANON_KEY || file.SUPABASE_ANON_KEY,
    EMAIL_DOMAIN: preset.EMAIL_DOMAIN || file.EMAIL_DOMAIN,
    REALTIME: preset.REALTIME !== false
  };
})();
