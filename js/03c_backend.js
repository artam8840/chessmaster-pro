/* ============================ 3c. STORAGE + AUTH ADAPTER ============================
   Every account / profile / settings / game read or write in the UI goes through `Backend`.
   The interface is async so a cloud backend (e.g. Supabase auth + Postgres) can replace the local one
   without touching UI code. Contract (all methods return Promises unless marked sync):
     kind (sync string), capabilities (sync {cloud, multiDevice, realtime, exportImport, deviceAccountList})
     init()                         → current user | null   (restore session / "remember me")
     currentUser()          [sync]  → { id, username, displayName, avatar, created } | null (cached session)
     listAccounts()                 → users that can be offered in the account switcher
     signUp({username, displayName, password, confirm, avatar, remember, adoptGuest, lang}) → { ok, user | error, field }
     logIn(username, password, remember) → { ok, user | error, wait }
     logOut()                       → { ok }
     getUserData(userId|null)       → normalized per-user data (null = guest)
     saveUserData(userId|null, data)→ { ok }
     listGames(userId|null, {limit}) → game records, newest first
     saveGame(userId|null, record)  → { ok, id }   (idempotent on record.id)
     updateProfile(userId, {displayName, avatar}) → user
     changePassword(userId, current, next, confirm) → { ok | error, field }
     deleteAccount(userId, password) → { ok | error }
     exportAccount(userId|null, data) → JSON-serialisable object
     parseExport(text) [sync] / importAccount(file, password, {replace, remember}) / importGuest(file)
     guestHasProgress() → boolean
     validateUsername(u) [sync], validatePassword(p, confirm) [sync] → error code | null
     onSessionLost(cb) [optional] → called when the session ends elsewhere (other tab / server)
*/
const BACKEND_METHODS = ['init', 'currentUser', 'listAccounts', 'signUp', 'logIn', 'logOut', 'getUserData', 'saveUserData', 'listGames', 'saveGame', 'updateProfile', 'changePassword', 'deleteAccount', 'exportAccount', 'parseExport', 'importAccount', 'importGuest', 'guestHasProgress', 'validateUsername', 'validatePassword'];
function assertBackend(b) { const missing = BACKEND_METHODS.filter(m => typeof b[m] !== 'function'); if (missing.length) throw new Error('Backend is missing: ' + missing.join(', ')); return b; }
const publicUser = u => (u ? { id: u.id, username: u.username, displayName: u.displayName, avatar: u.avatar, created: u.created } : null);

/** Device-local backend: accounts + data in localStorage (memory fallback), passwords as salted PBKDF2 hashes. */
function makeLocalBackend(accounts, storage = SafeStorage) {
  return assertBackend({
    kind: 'local',
    capabilities: { cloud: false, multiDevice: false, realtime: false, exportImport: true, deviceAccountList: true, get persistent() { return !!storage.persistent; } },
    async init() { accounts.boot(); return publicUser(accounts.current); },
    currentUser() { return publicUser(accounts.current); },
    async listAccounts() { accounts.loadMeta(); return accounts.list().map(publicUser); },
    async signUp(args) { const r = await accounts.signup(args); return r.ok ? { ok: true, user: publicUser(r.user) } : r; },
    async logIn(username, password, remember = true) { const r = await accounts.login(username, password, remember); return r.ok ? { ok: true, user: publicUser(r.user) } : r; },
    async logOut() { accounts.logout(); return { ok: true }; },
    async getUserData(userId) { return accounts.loadData(userId || null); },
    async saveUserData(userId, data) { accounts.saveData(userId || null, data); return { ok: true }; },
    async listGames(userId, { limit = 30 } = {}) { return accounts.loadData(userId || null).recent.slice(0, limit); },
    async saveGame(userId, record) {
      const d = accounts.loadData(userId || null); const rec = Object.assign({}, record); if (!rec.id) rec.id = 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      if (!d.recent.some(g => g.id === rec.id)) { d.recent.unshift(rec); if (d.recent.length > 30) d.recent.length = 30; accounts.saveData(userId || null, d); }
      return { ok: true, id: rec.id };
    },
    async updateProfile(userId, patch) { return publicUser(accounts.updateProfile(userId, patch)); },
    async changePassword(userId, current, next, confirm) { return accounts.changePassword(userId, current, next, confirm); },
    async deleteAccount(userId, password) { return accounts.deleteAccount(userId, password); },
    async exportAccount(userId, data) { return accounts.exportAccount(userId || null, data); },
    parseExport(text) { return accounts.parseExport(text); },
    async importAccount(file, password, opts) { const r = await accounts.importAccount(file, password, opts); return r.ok ? { ok: true, user: publicUser(r.user) } : r; },
    async importGuest(file) { return accounts.importGuest(file); },
    async guestHasProgress() { return accounts.guestHasProgress(); },
    validateUsername(u) { accounts.loadMeta(); return accounts.validateUsername(u); },
    validatePassword(p, c) { return accounts.validatePassword(p, c); },
    /** Optional hook: another tab deleted the signed-in account → drop the session and notify the UI. */
    onSessionLost(cb) {
      window.addEventListener('storage', e => {
        if (e.key !== CFG.ACCOUNTS_KEY) return;
        const cur = accounts.current; accounts.loadMeta();
        if (cur && !accounts.byId(cur.id)) { accounts.current = null; cb(); }
      });
    }
  });
}
let Backend = makeLocalBackend(Accounts, SafeStorage);
/** Boot fallback: guest session on memory-only storage (used if the real backend hangs or throws during start-up). */
function useMemoryBackend() {
  // A cloud session already adopted must survive a late boot fallback. Replacing Backend here
  // is what made a slow probe look like "storage blocked" and "no server".
  if (typeof Backend !== 'undefined' && Backend.kind === 'supabase' && Backend.capabilities && Backend.capabilities.cloud) return Backend;
  const st = makeMemoryStorage(); Backend = makeLocalBackend(makeAccounts(st), st); return Backend;
}
