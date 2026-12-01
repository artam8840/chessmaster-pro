/* ---- 01_config.js ---- */
/* =========================================================================
   ChessMaster Pro — single-file chess platform (Stage 1 + 2 + 3 + QA build)
   Piece artwork: "Modern" = Chessnut by Alexis Luengas (Apache-2.0);
                  "Classic" = cburnett by Colin M.L. Burnett (GPLv2+), via lichess.org.
   Opening names: lichess-org/chess-openings (CC0). Puzzles: lichess.org puzzle DB (CC0).
   Rules: chess.js 0.10.3 (BSD-2). Engine: stockfish.js 10.0.2 (GPLv3), loaded at runtime.
   ========================================================================= */
'use strict';

/* ============================ 1. CONFIG ============================ */
const CFG = {
  VERSION: '4.1.0',
  STORE_KEY: 'chessmaster_pro_v3',
  LEGACY_KEY: 'chessmaster_pro_v2',
  ACCOUNTS_KEY: 'chessmaster_pro_accounts_v1',
  PBKDF2_ITER: 120000, PBKDF2_ITER_JS: 60000,
  BOOT_STEP_MS: 8000,   // covers one 6s cloud health probe; a failure does not block the retry
  BOOT_DATA_MS: 15000,  // profile fetch after the probe; a slow link must not look like "no cloud"
  BOOT_WATCHDOG_MS: 28000,
  START_FEN: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  /* Self-hosted single-threaded Stockfish 18 NNUE lite (no COOP/COEP). CDN builds are a fallback. */
  STOCKFISH_WORKER: 'vendor/stockfish/stockfish-18-lite-single.js',
  CDN: {
    stockfish: [
      'https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.js',
      'https://cdn.jsdelivr.net/npm/stockfish.js@10.0.2/stockfish.js',
      'https://unpkg.com/stockfish.js@10.0.2/stockfish.js'
    ]
  },
  ENGINE_LOAD_TIMEOUT: 20000,   // per Stockfish CDN (keeps loading in the background)
  ENGINE_FALLBACK_MS: 3000,     // if Stockfish is not ready by then, the built-in engine takes over until it is
  ANALYSIS_DEPTH: 16,
  ANALYSIS_MOVETIME: 2500,
  REVIEW_DEPTH: 12,
  REVIEW_MOVETIME: 450,
  ANIM_MS: 170
};

/* Bot personas (original names/avatars). Strength = Stockfish Skill Level + depth/time caps + random-move rate. */
const BOTS = [
  { id: 'pouya',   name: 'Pouya',   elo: 400,  skill: 0,  depth: 1,  movetime: 60,   rnd: 0.50, col: '#5d9be0', glyph: '♙' },
  { id: 'mina',    name: 'Mina',    elo: 800,  skill: 0,  depth: 2,  movetime: 100,  rnd: 0.24, col: '#34c3a0', glyph: '♘' },
  { id: 'kian',    name: 'Kian',    elo: 1200, skill: 2,  depth: 4,  movetime: 200,  rnd: 0.09, col: '#e86fb0', glyph: '♗' },
  { id: 'darya',   name: 'Darya',   elo: 1500, skill: 5,  depth: 6,  movetime: 300,  rnd: 0.035, col: '#f0b429', glyph: '♖' },
  { id: 'arman',   name: 'Arman',   elo: 1900, skill: 10, depth: 9,  movetime: 500,  rnd: 0.0, col: '#a68cf2', glyph: '♕' },
  { id: 'sara',    name: 'Sara',    elo: 2200, skill: 14, depth: 12, movetime: 800,  rnd: 0.0, col: '#ef7d52', glyph: '♔' },
  { id: 'rostam',  name: 'Rostam',  elo: 2600, skill: 18, depth: 16, movetime: 1200, rnd: 0.0, col: '#e2463a', glyph: '♚' },
  { id: 'simorgh', name: 'Simorgh', elo: 3000, skill: 20, depth: 0,  movetime: 2000, rnd: 0.0, col: '#81b64c', glyph: '♛', plus: true }
];

const THEMES = [
  { id: 'green',  en: 'Classic Green',   fa: 'سبز کلاسیک', l: '#ebecd0', d: '#739552' },
  { id: 'wood',   en: 'Wood',            fa: 'چوبی',       l: '#e9c99b', d: '#a6743f' },
  { id: 'blue',   en: 'Tournament Blue', fa: 'آبی تورنمنت', l: '#eae9d2', d: '#4b7399' },
  { id: 'icy',    en: 'Icy Sea',         fa: 'دریای یخی',  l: '#dee3e6', d: '#8ca2ad' },
  { id: 'slate',  en: 'Dark Slate',      fa: 'خاکستری',    l: '#a5a5a5', d: '#585858' },
  { id: 'purple', en: 'Purple',          fa: 'بنفش',       l: '#f0f1f0', d: '#8476ba' }
];
const PIECE_SETS = [ { id: 'modern', en: 'Modern', fa: 'مدرن' }, { id: 'classic', en: 'Classic', fa: 'کلاسیک' } ];

const TIME_CATS = base => base === 0 ? 'unlimited' : base < 180 ? 'bullet' : base < 600 ? 'blitz' : 'rapid';
const PIECE_VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const FILES = 'abcdefgh';

/* ---- 02_i18n.js ---- */
/* ============================ 2. I18N (fa RTL / en LTR) ============================ */
const I18N = {
  en: {
    accounts: 'Accounts',
    profile: 'Profile',
    logIn: 'Log in',
    signUp: 'Sign up',
    logOut: 'Log out',
    createAccount: 'Create account',
    logInTitle: 'Log in to your account',
    signUpTitle: 'Create a local account',
    importTitle: 'Import account data',
    username: 'Username',
    password: 'Password',
    confirmPassword: 'Confirm password',
    currentPassword: 'Current password',
    newPassword: 'New password',
    displayName: 'Display name',
    displayNameOpt: 'Display name (optional)',
    avatar: 'Avatar',
    rememberMe: 'Keep me signed in on this device',
    userRules: '3–20 characters: letters a–z, numbers, _ . - (not case-sensitive)',
    pwRules: 'At least 6 characters',
    adoptGuest: 'Move the progress already saved on this device (guest) into this account',
    noAccount: 'No account? Sign up',
    haveAccount: 'Already have an account? Log in',
    continueGuest: 'Continue as guest',
    deviceOnly: 'Accounts are stored only in this browser on this device — there is no server. Use Export to move an account to another device.',
    storageWarn: 'This browser refused site storage ({name}). An account kept only in this tab is lost when the page closes.',
    storageQuota: 'This browser refused to store more data ({name}). An account kept only in this tab can be lost when the page closes.',
    storageError: 'Site storage failed ({name}). An account kept only in this tab can be lost when the page closes.',
    guestName: 'Guest',
    guestBadge: 'Guest · not signed in',
    guestRowSub: 'Play without an account',
    currentAcct: 'Current',
    switchTo: 'Switch',
    useGuest: 'Use',
    guestCtaTitle: 'Playing as a guest',
    guestCtaText: 'Create an account to keep your own ratings, games, puzzles and settings separate from everyone else on this device.',
    statsTitle: 'Statistics',
    rating: 'Rating',
    memberSince: 'Member since {d}',
    changePassword: 'Change password',
    dataTitle: 'Your data',
    dataHelp: 'Export everything (ratings, games, puzzles, settings) to a JSON file and import it on another device. Your password still protects an exported account.',
    exportData: 'Export',
    importData: 'Import',
    copyExport: 'Copy export as text',
    importHelpAcct: "Choose an exported .json file (or paste its contents) and enter that account's password.",
    importPaste: '…or paste the exported JSON here',
    passwordOfFile: 'Password of the exported account',
    deleteAccount: 'Delete account',
    deleteTitle: 'Delete account?',
    deleteMsg: 'This permanently deletes @{u} and all of its ratings, games, puzzles and settings from this device. Enter your password to confirm.',
    deleteYes: 'Delete forever',
    abandonTitle: 'Abandon the current game?',
    abandonMsg: 'Switching accounts ends the game in progress without a result (no rating change).',
    abandonYes: 'Abandon & continue',
    errUserLen: 'Username must be 3–20 characters.',
    errUserChars: 'Username may only use letters a–z, numbers, _ . - and must start with a letter or number.',
    errUserReserved: 'That username is reserved.',
    errUserTaken: 'That username is already taken on this device.',
    errPwShort: 'Password must be at least 6 characters.',
    errPwLong: 'Password is too long (max 128).',
    errPwMatch: 'Passwords do not match.',
    errBadLogin: 'Wrong username or password.',
    errBadPassword: 'Wrong password.',
    errLocked: 'Too many attempts — try again in {s}s.',
    errFillAll: 'Please fill in all fields.',
    errNoAccount: 'Account not found.',
    errGeneric: 'Something went wrong. Please try again.',
    errImportJson: 'That is not valid JSON.',
    errImportFormat: 'This is not a ChessMaster Pro account export.',
    errImportTaken: 'A different account with this username already exists on this device.',
    errImportEmpty: 'Choose a file or paste the exported JSON first.',
    importReplaceTitle: 'Replace existing account?',
    importReplaceMsg: '@{u} already exists on this device. Replace its data with the imported file?',
    importReplaceYes: 'Replace',
    importGuestTitle: 'Import guest data?',
    importGuestMsg: 'This file contains guest data. It will replace the guest profile on this device.',
    checking: 'Checking…',
    welcomeUser: 'Welcome, {name}!',
    accountCreated: 'Account created — welcome, {name}!',
    loggedOut: 'Logged out — you are now playing as a guest.',
    nowGuest: 'Switched to guest.',
    pwChanged: 'Password changed.',
    accountDeleted: 'Account deleted.',
    importDone: 'Account data imported.',
    exportDone: 'Export downloaded.',
    accountGone: 'This account was removed in another tab.',
    saved: 'Saved',
    brandSub: 'Play · Learn · Improve', navHome: 'Home', navPlay: 'Play', navPuzzles: 'Puzzles', navBoard: 'Ranks', navAnalysis: 'Analysis', navSettings: 'Settings',
    dailyKicker: 'One puzzle for everyone', dailyTitle: 'Daily puzzle', dailyPlay: 'Play today’s puzzle',
    dailyRule: 'The first result counts for the streak. A mistake fails the day; you can keep playing for practice.',
    dailySolved: 'Solved today', dailyFailed: 'Missed today — practice is still open', dailyWaiting: 'Not played yet',
    dailyStreak: 'in a row', dailyBest: 'best', dailyNext: 'Next puzzle in', dailyGuest: 'Saved on this device until you sign in.',
    lbTitle: 'Leaderboard', lbYou: 'Your rank', lbUnranked: 'Not ranked yet', lbEmpty: 'No established players in this list yet.',
    lbOffline: 'Rankings come from the cloud. This device is not connected, so the list is empty.',
    lbMissing: 'The leaderboard is not installed on the server yet.', lbGuest: 'Guests can look, but only signed-in players are listed.',
    lbProvisional: 'Provisional — not in the ranking', lbRank: 'Rank', lbPlayer: 'Player', lbGames: 'Games', lbPeak: 'Peak',
    soundOn: 'Sound on', soundOff: 'Muted', langName: 'فارسی',
    telegram: 'Telegram', telegramAria: 'Contact on Telegram',
    ratingServerPending: 'Server ratings are not installed yet. This page is showing the ratings stored on this device. Rated online games will use them after the database update.',
    provisional: 'Provisional', downloadAll: 'Download all PGN', replay: 'Replay', asWhite: 'As white', asBlack: 'As black',
    credit: 'Pieces: Chessnut (A. Luengas, Apache-2.0) &amp; cburnett (C. Burnett, GPLv2+). Openings &amp; puzzles: lichess.org (CC0). Engine: Stockfish (GPLv3).',
    welcome: 'Welcome back! Ready to climb the rating ladder?', totalGames: 'Games', winRate: 'Win rate', puzzlesSolved: 'Puzzles solved', bestStreak: 'Best streak',
    bullet: 'Bullet', blitz: 'Blitz', rapid: 'Rapid', puzzles: 'Puzzles', unlimited: 'Unlimited',
    quickPlay: 'Quick play vs AI', playBots: 'Play bots', passPlay: 'Pass & Play', solvePuzzles: 'Puzzles', ratingHistory: 'Rating history', recentGames: 'Recent games',
    thOpp: 'Opponent', thResult: 'Result', thFormat: 'Time', thElo: 'Rating', thDate: 'Date', review: 'Review', noGames: 'No games yet — start your first one!',
    win: 'Win', loss: 'Loss', draw: 'Draw', games: 'games', peak: 'Peak',
    newGame: 'New Game', vsAI: 'Play vs AI', chooseBot: 'Choose opponent', playAs: 'I play as', white: 'White', black: 'Black', random: 'Random',
    autoFlip: 'Auto-flip board after each move', timeControl: 'Time control', rated: 'Rated game (updates your rating)', startGame: 'Play', backToGame: 'Back to current game',
    engine: 'Engine', bestArrow: 'Best-move arrow', takeback: 'Takeback', hint: 'Hint', offerDraw: 'Draw', resign: 'Resign', gameReview: 'Game Review',
    import: 'Import', export: 'Export', bestMove: 'Best move', undo: 'Undo', reset: 'Reset', pgnFen: 'PGN / FEN', copy: 'Copy', copyPgn: 'Copy PGN', download: 'Download .pgn',
    importHelp: 'Paste a PGN game or a FEN position.', playFromHere: 'Play vs AI from FEN', loadAnalysis: 'Open in Analysis',
    puzzleRating: 'Puzzle rating', streak: 'Streak', solved: 'Solved', theme: 'Theme', allThemes: 'All themes', retry: 'Retry', solution: 'Solution', nextPuzzle: 'Next puzzle',
    th_mate1: 'Mate in 1', th_mate2: 'Mate in 2', th_mate3: 'Mate in 3', th_fork: 'Fork', th_pin: 'Pin', th_skewer: 'Skewer', th_discovered: 'Discovered attack', th_hanging: 'Hanging piece', th_endgame: 'Endgame', th_sacrifice: 'Sacrifice',
    pzLoading: 'Loading puzzles…',
    profileName: 'Player name', save: 'Save', boardTheme: 'Board theme', pieceSet: 'Piece set', optCoords: 'Show coordinates', optLegal: 'Show legal moves',
    optEval: 'Show evaluation bar', optAnim: 'Animate pieces', optPremove: 'Enable premoves', optAutoQ: 'Always promote to queen', optSound: 'Sound effects',
    annotHelp: 'Right-click a square to highlight it, right-drag to draw an arrow (Shift = red, Ctrl = green, Alt = yellow). Left-click clears drawings. Right-click cancels a premove. Keys: ← → step moves, ↑ ↓ first/last, F flips.',
    resetProgress: 'Reset all ratings & history', resetTitle: 'Reset everything?', resetMsg: 'All ratings, puzzle progress and game history will be deleted.',
    rematch: 'Rematch', whiteWins: 'White won', blackWins: 'Black won', drawn: 'Draw', youWon: 'You won!', youLost: 'You lost',
    r_checkmate: 'by checkmate', r_resign: 'by resignation', r_timeout: 'on time', r_stalemate: 'by stalemate', r_insufficient: 'insufficient material',
    r_threefold: 'by threefold repetition', r_fifty: 'by the 50-move rule', r_agreement: 'by agreement', r_timeoutvsinsufficient: 'timeout vs insufficient material',
    you: 'You', player1: 'White player', player2: 'Black player', analysis: 'Analysis board', freeAnalysis: 'Free analysis',
    startPos: 'Starting position', noMoves: 'Make a move to begin.', thinking: 'thinking',
    confirm: 'Confirm', cancel: 'Cancel', yes: 'Yes', no: 'No',
    resignQ: 'Resign this game?', resignMsg: 'Your opponent will be awarded the win.',
    drawQ: 'Draw offered', drawMsgLocal: '{side} offers a draw. Accept?', accept: 'Accept', decline: 'Decline',
    drawDeclined: '{bot} declined the draw offer.', drawAccepted: 'Draw agreed.', drawTooSoon: 'Wait a few moves before offering again.',
    copied: 'Copied!', copyManual: 'Copying is blocked here. Select the text and copy it manually.', invalidFen: 'Invalid FEN', invalidPgn: 'Could not parse that PGN.', loaded: 'Loaded', nothingToImport: 'Paste a PGN or FEN first.',
    reviewing: 'Analyzing moves…', reviewDone: 'Review complete', reviewNeedMoves: 'Play at least one move first.', accuracy: 'Accuracy', whiteAcc: 'White', blackAcc: 'Black',
    reviewBusy: 'Review in progress…', engineLoading: 'Loading engine…', engineSF: 'Stockfish (Web Worker)', engineFB: 'Built-in engine (offline fallback)', engineNone: 'Engine unavailable',
    c_brilliant: 'Brilliant', c_great: 'Great', c_best: 'Best', c_excellent: 'Excellent', c_good: 'Good', c_inaccuracy: 'Inaccuracy', c_mistake: 'Mistake', c_blunder: 'Blunder', c_book: 'Book', c_forced: 'Forced',
    analyzeGame: 'Analyze game', reviewFast: 'Fast', reviewDeep: 'Deep', reviewSpeed: 'Depth', retryMove: 'Retry this move', cancelReview: 'Cancel', showBest: 'Show best move', engineLine: 'Engine line',
    wasBest: 'was the best move', isA: 'is a', bestWas: 'Best was',
    pzYourTurn: '{side} to move', pzFind: 'Find the best move!', pzCorrect: 'Correct!', pzKeep: 'Keep going…', pzSolved: 'Puzzle solved!', pzWrong: 'Incorrect', pzTryAgain: 'Try again or view the solution.',
    pzHintUsed: 'Hint used — this puzzle will not raise your rating.', pzWatch: 'Watch the solution…', pzDoneAll: 'All puzzles in this theme solved — repeating.',
    lowTime: 'Low time!', takebackOnlyYours: 'Nothing to take back.', unrated: 'This game is now unrated.', reviewOnlyOver: 'Finish the game first (or resign).',
    hintNotYourTurn: 'Hint is available on your turn.', engineThinking: 'Engine is thinking…', welcomeChat: 'Good luck, have fun!',
    youResigned: 'resigned', boot_chess: 'Loading rules engine…', boot_fail: 'The chess rules library failed to start. Please reload the page.',
    sideWhite: 'White', sideBlack: 'Black', perspective: 'Board flipped', premoveSet: 'Premove set', fenPlay: 'Started from custom position',
    online: 'Online', findMatch: 'Find opponent', playFriend: 'Play a friend', waitingOpp: 'Waiting for an opponent…', waitingFriend: 'Waiting for your friend to open the link…',
    onlineHelp: 'A live rated game. Colors are random. Hints, premoves and the engine are off.', friendFirst: 'Create a friend link first.', copyLink: 'Copy link',
    onlineNeedLogin: 'Log in to play online.', onlineNoHelp: 'Hints are off in online games.', onlineNoTakeback: 'No takebacks in online games.',
    cloudOff: 'Cloud database is not configured — accounts stay on this device.', cloudDown: 'Cloud database is unreachable — using on-device accounts.',
    cloudTimeout: 'Cloud database timed out — using on-device accounts. Still retrying.',
    cloudReconnecting: 'Reconnecting…',
    cloudNetwork: 'Cloud database network error — using on-device accounts. Still retrying.',
    cloudHttp: 'Cloud database returned HTTP {status} — using on-device accounts. Still retrying.',
    cloudRetry: 'Retry connection',
    cloudKeepLocal: 'Cloud database is reachable. The account you created on this device stays here and is not replaced. Sign out, then sign in, to use a cloud account.',
    cloudAccounts: 'This account is stored in the cloud database and can be used on other devices.', signUpTitleCloud: 'Create a cloud account', logInTitleCloud: 'Log in to your cloud account',
    cloudStorageNote: 'This browser will not keep you signed in after you close the page. The account stays in the cloud — sign in again here or on another device.',
    drawOfferThem: 'Your opponent offers a draw.', drawOfferYou: 'Draw offer sent.', drawDeclinedYou: 'Draw offer declined.',
    rematchWaiting: 'Rematch requested — waiting for your opponent.', opponent: 'Opponent', illegalOnline: 'Illegal move rejected.', moveRejected: 'Move was not accepted.', youFlagged: 'You ran out of time.',
    errConfirmEmail: 'The server still requires email confirmation. Turn that off in the Supabase Auth settings.', errInvite: 'That friend link is not valid.',
    r_abandon: 'opponent left the game', homeOnline: 'Play online'

  },
  fa: {
    accounts: 'حساب\u200cها',
    profile: 'پروفایل',
    logIn: 'ورود',
    signUp: 'ثبت\u200cنام',
    logOut: 'خروج',
    createAccount: 'ساخت حساب',
    logInTitle: 'ورود به حساب کاربری',
    signUpTitle: 'ساخت حساب محلی',
    importTitle: 'وارد کردن اطلاعات حساب',
    username: 'نام کاربری',
    password: 'رمز عبور',
    confirmPassword: 'تکرار رمز عبور',
    currentPassword: 'رمز فعلی',
    newPassword: 'رمز جدید',
    displayName: 'نام نمایشی',
    displayNameOpt: 'نام نمایشی (اختیاری)',
    avatar: 'آواتار',
    rememberMe: 'روی این دستگاه وارد بمانم',
    userRules: '۳ تا ۲۰ نویسه: حروف انگلیسی، عدد، _ . - (بزرگی و کوچکی حروف مهم نیست)',
    pwRules: 'حداقل ۶ نویسه',
    adoptGuest: 'پیشرفتی که قبلاً روی این دستگاه ذخیره شده (مهمان) به این حساب منتقل شود',
    noAccount: 'حساب ندارید؟ ثبت\u200cنام کنید',
    haveAccount: 'حساب دارید؟ وارد شوید',
    continueGuest: 'ادامه به\u200cعنوان مهمان',
    deviceOnly: 'حساب\u200cها فقط در همین مرورگرِ همین دستگاه ذخیره می\u200cشوند و سروری وجود ندارد. برای انتقال حساب به دستگاه دیگر از «خروجی» استفاده کنید.',
    storageWarn: 'این مرورگر ذخیرهٔ سایت را رد کرد ({name}). حسابی که فقط در همین زبانه باشد با بستن صفحه از بین می‌رود.',
    storageQuota: 'این مرورگر به‌خاطر ظرفیت، دادهٔ بیشتری ذخیره نکرد ({name}). حسابی که فقط در همین زبانه باشد ممکن است با بستن صفحه از بین برود.',
    storageError: 'ذخیرهٔ سایت خطا داد ({name}). حسابی که فقط در همین زبانه باشد ممکن است با بستن صفحه از بین برود.',
    guestName: 'مهمان',
    guestBadge: 'مهمان · وارد نشده',
    guestRowSub: 'بازی بدون حساب',
    currentAcct: 'فعلی',
    switchTo: 'تعویض',
    useGuest: 'استفاده',
    guestCtaTitle: 'در حال بازی به\u200cعنوان مهمان',
    guestCtaText: 'یک حساب بسازید تا ریتینگ، بازی\u200cها، پازل\u200cها و تنظیمات شما از بقیهٔ افرادِ این دستگاه جدا بماند.',
    statsTitle: 'آمار',
    rating: 'ریتینگ',
    memberSince: 'عضو از {d}',
    changePassword: 'تغییر رمز عبور',
    dataTitle: 'اطلاعات شما',
    dataHelp: 'همه\u200cچیز (ریتینگ، بازی\u200cها، پازل\u200cها، تنظیمات) را به فایل JSON صادر کنید و روی دستگاه دیگر وارد کنید. حساب صادرشده همچنان با رمز شما محافظت می\u200cشود.',
    exportData: 'خروجی',
    importData: 'ورود فایل',
    copyExport: 'کپی خروجی به\u200cصورت متن',
    importHelpAcct: 'فایل \u200e.json\u200e صادرشده را انتخاب کنید (یا محتوایش را بچسبانید) و رمز همان حساب را وارد کنید.',
    importPaste: '…یا JSON صادرشده را اینجا بچسبانید',
    passwordOfFile: 'رمز حساب صادرشده',
    deleteAccount: 'حذف حساب',
    deleteTitle: 'حساب حذف شود؟',
    deleteMsg: 'این کار \u200e@{u}\u200e و همهٔ ریتینگ\u200cها، بازی\u200cها، پازل\u200cها و تنظیماتش را برای همیشه از این دستگاه پاک می\u200cکند. برای تأیید رمز خود را وارد کنید.',
    deleteYes: 'حذف برای همیشه',
    abandonTitle: 'بازی فعلی رها شود؟',
    abandonMsg: 'با تعویض حساب، بازی در جریان بدون نتیجه تمام می\u200cشود (ریتینگ تغییر نمی\u200cکند).',
    abandonYes: 'رها کن و ادامه بده',
    errUserLen: 'نام کاربری باید ۳ تا ۲۰ نویسه باشد.',
    errUserChars: 'نام کاربری فقط می\u200cتواند حروف انگلیسی، عدد و _ . - داشته باشد و با حرف یا عدد شروع شود.',
    errUserReserved: 'این نام کاربری رزرو شده است.',
    errUserTaken: 'این نام کاربری روی این دستگاه قبلاً گرفته شده است.',
    errPwShort: 'رمز عبور باید حداقل ۶ نویسه باشد.',
    errPwLong: 'رمز عبور خیلی طولانی است (حداکثر ۱۲۸).',
    errPwMatch: 'رمزها یکسان نیستند.',
    errBadLogin: 'نام کاربری یا رمز عبور اشتباه است.',
    errBadPassword: 'رمز عبور اشتباه است.',
    errLocked: 'تلاش\u200cهای زیاد — {s} ثانیه دیگر دوباره امتحان کنید.',
    errFillAll: 'لطفاً همهٔ فیلدها را پر کنید.',
    errNoAccount: 'حساب پیدا نشد.',
    errGeneric: 'مشکلی پیش آمد. دوباره امتحان کنید.',
    errImportJson: 'این JSON معتبر نیست.',
    errImportFormat: 'این فایل خروجی حساب ChessMaster Pro نیست.',
    errImportTaken: 'حساب دیگری با همین نام کاربری روی این دستگاه وجود دارد.',
    errImportEmpty: 'اول فایل را انتخاب کنید یا JSON را بچسبانید.',
    importReplaceTitle: 'حساب موجود جایگزین شود؟',
    importReplaceMsg: '\u200e@{u}\u200e روی این دستگاه وجود دارد. اطلاعاتش با فایل واردشده جایگزین شود؟',
    importReplaceYes: 'جایگزین کن',
    importGuestTitle: 'اطلاعات مهمان وارد شود؟',
    importGuestMsg: 'این فایل اطلاعات مهمان دارد و جایگزین پروفایل مهمانِ این دستگاه می\u200cشود.',
    checking: 'در حال بررسی…',
    welcomeUser: 'خوش آمدی، {name}!',
    accountCreated: 'حساب ساخته شد — خوش آمدی، {name}!',
    loggedOut: 'خارج شدید — اکنون به\u200cعنوان مهمان بازی می\u200cکنید.',
    nowGuest: 'به حالت مهمان رفتید.',
    pwChanged: 'رمز عبور تغییر کرد.',
    accountDeleted: 'حساب حذف شد.',
    importDone: 'اطلاعات حساب وارد شد.',
    exportDone: 'فایل خروجی دانلود شد.',
    accountGone: 'این حساب در زبانهٔ دیگری حذف شد.',
    saved: 'ذخیره شد',
    brandSub: 'بازی · یادگیری · پیشرفت', navHome: 'خانه', navPlay: 'بازی', navPuzzles: 'پازل', navBoard: 'رده‌بندی', navAnalysis: 'آنالیز', navSettings: 'تنظیمات',
    dailyKicker: 'یک پازل برای همه', dailyTitle: 'پازل روزانه', dailyPlay: 'پازل امروز',
    dailyRule: 'فقط نتیجهٔ اول در روند حساب می‌شود. اشتباه یعنی امروز از دست رفته؛ برای تمرین می‌توانید ادامه دهید.',
    dailySolved: 'امروز حل شد', dailyFailed: 'امروز از دست رفت — تمرین هنوز باز است', dailyWaiting: 'هنوز بازی نشده',
    dailyStreak: 'روز پیاپی', dailyBest: 'بهترین', dailyNext: 'پازل بعدی تا', dailyGuest: 'تا وقتی وارد نشده‌اید روی همین دستگاه ذخیره می‌شود.',
    lbTitle: 'رده‌بندی', lbYou: 'رتبهٔ شما', lbUnranked: 'هنوز در رده‌بندی نیستید', lbEmpty: 'هنوز بازیکن تثبیت‌شده‌ای در این فهرست نیست.',
    lbOffline: 'رده‌بندی از پایگاه ابری می‌آید. این دستگاه وصل نیست، پس فهرست خالی است.',
    lbMissing: 'رده‌بندی هنوز روی سرور نصب نشده.', lbGuest: 'مهمان می‌تواند ببیند، اما فقط بازیکنان واردشده فهرست می‌شوند.',
    lbProvisional: 'موقت — خارج از رده‌بندی', lbRank: 'رتبه', lbPlayer: 'بازیکن', lbGames: 'بازی', lbPeak: 'بیشترین',
    soundOn: 'صدا روشن', soundOff: 'بی‌صدا', langName: 'English',
    telegram: 'تلگرام', telegramAria: 'ارتباط در تلگرام',
    ratingServerPending: 'ریتینگ سرور هنوز نصب نشده. این صفحه ریتینگ ذخیره‌شده روی همین دستگاه را نشان می‌دهد. بعد از به‌روزرسانی پایگاه، بازی آنلاین ریتینگ‌دار از آن استفاده می‌کند.',
    provisional: 'موقت', downloadAll: 'دانلود همهٔ PGN', replay: 'بازپخش', asWhite: 'با سفید', asBlack: 'با سیاه',
    credit: 'مهره‌ها: Chessnut (Apache-2.0) و cburnett (GPLv2+). گشایش‌ها و پازل‌ها: lichess.org (CC0). موتور: Stockfish (GPLv3).',
    welcome: 'خوش برگشتی! آماده‌ای ریتینگت رو بالا ببری؟', totalGames: 'بازی‌ها', winRate: 'درصد برد', puzzlesSolved: 'پازل حل‌شده', bestStreak: 'بهترین روند',
    bullet: 'بولت', blitz: 'بلیتز', rapid: 'رپید', puzzles: 'پازل', unlimited: 'نامحدود',
    quickPlay: 'شروع سریع مقابل هوش مصنوعی', playBots: 'بازی با ربات', passPlay: 'دو نفره (یک دستگاه)', solvePuzzles: 'پازل‌ها', ratingHistory: 'تاریخچه ریتینگ', recentGames: 'بازی‌های اخیر',
    thOpp: 'حریف', thResult: 'نتیجه', thFormat: 'زمان', thElo: 'ریتینگ', thDate: 'تاریخ', review: 'بررسی', noGames: 'هنوز بازی‌ای ثبت نشده — اولین بازی را شروع کن!',
    win: 'برد', loss: 'باخت', draw: 'تساوی', games: 'بازی', peak: 'بیشترین',
    newGame: 'بازی جدید', vsAI: 'بازی با هوش مصنوعی', chooseBot: 'انتخاب حریف', playAs: 'رنگ من', white: 'سفید', black: 'سیاه', random: 'تصادفی',
    autoFlip: 'چرخش خودکار صفحه بعد از هر حرکت', timeControl: 'کنترل زمان', rated: 'بازی ریتینگ‌دار', startGame: 'شروع بازی', backToGame: 'بازگشت به بازی جاری',
    engine: 'موتور', bestArrow: 'فلش بهترین حرکت', takeback: 'برگشت', hint: 'راهنما', offerDraw: 'تساوی', resign: 'تسلیم', gameReview: 'بررسی بازی',
    import: 'وارد کردن', export: 'خروجی', bestMove: 'بهترین حرکت', undo: 'برگشت', reset: 'از نو', pgnFen: 'PGN / FEN', copy: 'کپی', copyPgn: 'کپی PGN', download: 'دانلود ‎.pgn',
    importHelp: 'یک بازی PGN یا یک موقعیت FEN را اینجا بچسبانید.', playFromHere: 'بازی با AI از این FEN', loadAnalysis: 'باز کردن در آنالیز',
    puzzleRating: 'ریتینگ پازل', streak: 'روند', solved: 'حل‌شده', theme: 'موضوع', allThemes: 'همه موضوع‌ها', retry: 'تکرار', solution: 'جواب', nextPuzzle: 'پازل بعدی',
    th_mate1: 'مات در ۱', th_mate2: 'مات در ۲', th_mate3: 'مات در ۳', th_fork: 'چنگال', th_pin: 'آچمز', th_skewer: 'سیخ‌کشی', th_discovered: 'حمله آشکار', th_hanging: 'مهرهٔ آویزان', th_endgame: 'آخربازی', th_sacrifice: 'قربانی',
    pzLoading: 'در حال بارگذاری پازل‌ها…',
    profileName: 'نام بازیکن', save: 'ذخیره', boardTheme: 'تم صفحه', pieceSet: 'سبک مهره', optCoords: 'نمایش مختصات', optLegal: 'نمایش حرکات مجاز',
    optEval: 'نمایش نوار ارزیابی', optAnim: 'انیمیشن مهره‌ها', optPremove: 'فعال بودن پیش‌حرکت', optAutoQ: 'ارتقای خودکار به وزیر', optSound: 'جلوه‌های صوتی',
    annotHelp: 'کلیک راست روی خانه = هایلایت، کشیدن با کلیک راست = فلش (Shift قرمز، Ctrl سبز، Alt زرد). کلیک چپ پاک می‌کند. کلیک راست پیش‌حرکت را لغو می‌کند. کلیدها: ← → حرکت‌ها، ↑ ↓ اول/آخر، F چرخش.',
    resetProgress: 'بازنشانی همه ریتینگ‌ها و تاریخچه', resetTitle: 'همه چیز پاک شود؟', resetMsg: 'تمام ریتینگ‌ها، پیشرفت پازل و تاریخچه بازی‌ها حذف می‌شوند.',
    rematch: 'بازی مجدد', whiteWins: 'سفید برد', blackWins: 'سیاه برد', drawn: 'تساوی', youWon: 'بردی!', youLost: 'باختی',
    r_checkmate: 'با کیش و مات', r_resign: 'با تسلیم', r_timeout: 'با اتمام زمان', r_stalemate: 'با پات', r_insufficient: 'کمبود مهره',
    r_threefold: 'با تکرار سه‌باره', r_fifty: 'با قانون ۵۰ حرکت', r_agreement: 'با توافق', r_timeoutvsinsufficient: 'اتمام زمان در برابر کمبود مهره',
    you: 'شما', player1: 'بازیکن سفید', player2: 'بازیکن سیاه', analysis: 'صفحه آنالیز', freeAnalysis: 'آنالیز آزاد',
    startPos: 'موقعیت آغازین', noMoves: 'برای شروع یک حرکت انجام دهید.', thinking: 'در حال فکر',
    confirm: 'تأیید', cancel: 'انصراف', yes: 'بله', no: 'خیر',
    resignQ: 'تسلیم می‌شوید؟', resignMsg: 'برد به حریف داده می‌شود.',
    drawQ: 'پیشنهاد تساوی', drawMsgLocal: '{side} پیشنهاد تساوی می‌دهد. می‌پذیرید؟', accept: 'پذیرفتن', decline: 'رد',
    drawDeclined: '{bot} پیشنهاد تساوی را رد کرد.', drawAccepted: 'تساوی توافقی.', drawTooSoon: 'چند حرکت صبر کنید و دوباره پیشنهاد دهید.',
    copied: 'کپی شد!', copyManual: 'کپی خودکار اینجا مسدود است. متن را انتخاب و دستی کپی کنید.', invalidFen: 'FEN نامعتبر است', invalidPgn: 'PGN قابل خواندن نیست.', loaded: 'بارگذاری شد', nothingToImport: 'ابتدا PGN یا FEN را بچسبانید.',
    reviewing: 'در حال تحلیل حرکات…', reviewDone: 'بررسی کامل شد', reviewNeedMoves: 'ابتدا حداقل یک حرکت انجام دهید.', accuracy: 'دقت', whiteAcc: 'سفید', blackAcc: 'سیاه',
    reviewBusy: 'بررسی در حال انجام است…', engineLoading: 'در حال بارگذاری موتور…', engineSF: 'Stockfish (وب‌ورکر)', engineFB: 'موتور داخلی (حالت آفلاین)', engineNone: 'موتور در دسترس نیست',
    c_brilliant: 'درخشان', c_great: 'عالی', c_best: 'بهترین', c_excellent: 'ممتاز', c_good: 'خوب', c_inaccuracy: 'نادقیق', c_mistake: 'اشتباه', c_blunder: 'اشتباه فاحش', c_book: 'کتابی', c_forced: 'اجباری',
    analyzeGame: 'تحلیل بازی', reviewFast: 'سریع', reviewDeep: 'عمیق', reviewSpeed: 'عمق', retryMove: 'این حرکت را دوباره بزن', cancelReview: 'لغو', showBest: 'نمایش بهترین حرکت', engineLine: 'خط موتور',
    wasBest: 'بهترین حرکت بود', isA: '', bestWas: 'بهترین حرکت:',
    pzYourTurn: 'نوبت {side}', pzFind: 'بهترین حرکت را پیدا کنید!', pzCorrect: 'درست است!', pzKeep: 'ادامه بده…', pzSolved: 'پازل حل شد!', pzWrong: 'اشتباه', pzTryAgain: 'دوباره تلاش کنید یا جواب را ببینید.',
    pzHintUsed: 'از راهنما استفاده شد — ریتینگ این پازل افزایش نمی‌یابد.', pzWatch: 'جواب را ببینید…', pzDoneAll: 'همه پازل‌های این موضوع حل شده‌اند — تکرار.',
    lowTime: 'زمان کم است!', takebackOnlyYours: 'حرکتی برای برگشت نیست.', unrated: 'این بازی دیگر ریتینگ‌دار نیست.', reviewOnlyOver: 'ابتدا بازی را تمام کنید (یا تسلیم شوید).',
    hintNotYourTurn: 'راهنما در نوبت شما فعال است.', engineThinking: 'موتور در حال فکر است…', welcomeChat: 'موفق باشی، خوش بگذره!',
    youResigned: 'تسلیم شد', boot_chess: 'در حال بارگذاری قوانین…', boot_fail: 'کتابخانه قوانین شطرنج اجرا نشد. لطفاً صفحه را دوباره بارگذاری کنید.',
    sideWhite: 'سفید', sideBlack: 'سیاه', perspective: 'صفحه چرخید', premoveSet: 'پیش‌حرکت ثبت شد', fenPlay: 'شروع از موقعیت دلخواه',
    online: 'آنلاین', findMatch: 'پیدا کردن حریف', playFriend: 'بازی با دوست', waitingOpp: 'در انتظار حریف…', waitingFriend: 'در انتظار باز شدن لینک توسط دوست…',
    onlineHelp: 'بازی زنده و ریتینگ‌دار. رنگ‌ها تصادفی است. راهنما، پیش‌حرکت و موتور خاموش‌اند.', friendFirst: 'اول لینک دوست را بسازید.', copyLink: 'کپی لینک',
    onlineNeedLogin: 'برای بازی آنلاین وارد شوید.', onlineNoHelp: 'در بازی آنلاین راهنما خاموش است.', onlineNoTakeback: 'در بازی آنلاین برگرداندن حرکت ممکن نیست.',
    cloudOff: 'پایگاه ابری تنظیم نشده — حساب‌ها فقط روی همین دستگاه می‌مانند.', cloudDown: 'پایگاه ابری در دسترس نیست — از حساب‌های همین دستگاه استفاده می‌شود.',
    cloudTimeout: 'زمان اتصال به پایگاه ابری تمام شد — از حساب همین دستگاه استفاده می‌شود. تلاش ادامه دارد.',
    cloudReconnecting: 'در حال اتصال دوباره…',
    cloudNetwork: 'خطای شبکه در اتصال به پایگاه ابری — از حساب همین دستگاه استفاده می‌شود. تلاش ادامه دارد.',
    cloudHttp: 'پایگاه ابری پاسخ HTTP {status} داد — از حساب همین دستگاه استفاده می‌شود. تلاش ادامه دارد.',
    cloudRetry: 'تلاش دوباره برای اتصال',
    cloudKeepLocal: 'پایگاه ابری وصل شد. حسابی که روی این دستگاه ساخته‌اید سر جایش می‌ماند و جایگزین نمی‌شود. برای حساب ابری، خارج شوید و دوباره وارد شوید.',
    cloudAccounts: 'این حساب در پایگاه ابری ذخیره شده و روی دستگاه‌های دیگر هم قابل استفاده است.', signUpTitleCloud: 'ساخت حساب ابری', logInTitleCloud: 'ورود به حساب ابری',
    cloudStorageNote: 'این مرورگر بعد از بستن صفحه شما را وارد نگه نمی‌دارد. حساب در پایگاه ابری می‌ماند؛ اینجا یا روی دستگاه دیگر دوباره وارد شوید.',
    drawOfferThem: 'حریف پیشنهاد تساوی داده است.', drawOfferYou: 'پیشنهاد تساوی فرستاده شد.', drawDeclinedYou: 'پیشنهاد تساوی رد شد.',
    rematchWaiting: 'درخواست بازی دوباره — منتظر حریف.', opponent: 'حریف', illegalOnline: 'حرکت غیرمجاز رد شد.', moveRejected: 'حرکت پذیرفته نشد.', youFlagged: 'زمان شما تمام شد.',
    errConfirmEmail: 'سرور هنوز تأیید ایمیل می‌خواهد. آن را در تنظیمات Auth سوپابیس خاموش کنید.', errInvite: 'این لینک دوست معتبر نیست.',
    r_abandon: 'حریف بازی را ترک کرد', homeOnline: 'بازی آنلاین'

  }
};
let LANG = 'fa';
function t(key, vars) {
  let s = (I18N[LANG] && I18N[LANG][key]) ?? I18N.en[key] ?? key;
  if (vars) for (const k in vars) s = s.replace('{' + k + '}', vars[k]);
  return s;
}
function applyI18n() {
  document.documentElement.lang = LANG;
  document.documentElement.dir = LANG === 'fa' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-html]').forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
  document.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
  document.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.dataset.i18nTitle); el.setAttribute('aria-label', t(el.dataset.i18nTitle)); });
  const lt = document.getElementById('nav-lang-txt'); if (lt) lt.textContent = t('langName');
  const tl = document.getElementById('tb-lang'); if (tl) tl.textContent = LANG === 'fa' ? 'EN' : 'فا';
}

/* ============================ ICONS (original SVG paths) ============================ */
const ICONS = {
  user: '<svg viewBox="0 0 24 24"><path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-4.4 0-8 2.2-8 5v3h16v-3c0-2.8-3.6-5-8-5z"/></svg>',
  userplus: '<svg viewBox="0 0 24 24"><path d="M10 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-4.4 0-8 2.2-8 5v3h12.5a6 6 0 0 1 .7-7.6A13 13 0 0 0 10 14zm8 0v3h-3v2h3v3h2v-3h3v-2h-3v-3h-2z"/></svg>',
  login: '<svg viewBox="0 0 24 24"><path d="M10 7l-1.4 1.4 2.6 2.6H2v2h9.2l-2.6 2.6L10 17l5-5-5-5zm10 12h-8v2h8a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-8v2h8v14z"/></svg>',
  logout: '<svg viewBox="0 0 24 24"><path d="M17 7l-1.4 1.4 2.6 2.6H9v2h9.2l-2.6 2.6L17 17l5-5-5-5zM5 5h7V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h7v-2H5V5z"/></svg>',
  key: '<svg viewBox="0 0 24 24"><path d="M7 14a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm5.6-4A6 6 0 1 0 12.6 14H16v3h3v-3h2v-4h-8.4z"/></svg>',
  download: '<svg viewBox="0 0 24 24"><path d="M12 16l6-6h-4V3h-4v7H6l6 6zM4 17h2v2h12v-2h2v4H4v-4z"/></svg>',
  switch: '<svg viewBox="0 0 24 24"><path d="M7 10l5-5 5 5H7zm0 4h10l-5 5-5-5z"/></svg>',
  warn: '<svg viewBox="0 0 24 24"><path d="M12 2 1 21h22L12 2zm1 15h-2v2h2v-2zm0-7h-2v5h2v-5z"/></svg>',
  device: '<svg viewBox="0 0 24 24"><path d="M4 4h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-6v2h3v2H7v-2h3v-2H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zm1 2v8h14V6H5z"/></svg>',
  logo: '<svg viewBox="0 0 24 24"><path d="M9 3h6l-1 2h2l-1.5 4.5c1.6 1 2.5 2.6 2.5 4.5v1H7v-1c0-1.9.9-3.5 2.5-4.5L8 5h2L9 3zm-3 13h12l1 3H5l1-3zm-1 4h14v2H5v-2z"/></svg>',
  home: '<svg viewBox="0 0 24 24"><path d="M12 3l9 8h-3v9h-5v-6h-2v6H6v-9H3l9-8z"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M10 2h4v2h2v3h-1.6c1 .9 1.6 2.2 1.6 3.6 0 1.4-.6 2.6-1.5 3.4l1.5 4H8l1.5-4C8.6 13.2 8 12 8 10.6 8 9.2 8.6 7.9 9.6 7H8V4h2V2zM6 20h12v2H6z"/></svg>',
  puzzle: '<svg viewBox="0 0 24 24"><path d="M10 3a2 2 0 0 1 4 0v2h4a1 1 0 0 1 1 1v4h-1.5a2 2 0 1 0 0 4H19v4a1 1 0 0 1-1 1h-4v-1.5a2 2 0 1 0-4 0V21H6a1 1 0 0 1-1-1v-4h1.5a2 2 0 1 0 0-4H5V6a1 1 0 0 1 1-1h4V3z"/></svg>',
  analysis: '<svg viewBox="0 0 24 24"><path d="M3 20h18v2H3v-2zm2-2V9h3v9H5zm5 0V4h3v14h-3zm5 0v-6h3v6h-3z"/></svg>',
  trophy: '<svg viewBox="0 0 24 24"><path d="M7 3h10v2h3v3a5 5 0 0 1-4 4.9V14a4 4 0 0 1-3 3.9V20h3v2H8v-2h3v-2.1A4 4 0 0 1 8 14v-1.1A5 5 0 0 1 4 8V5h3V3zm10 4V5h1v3a3 3 0 0 1-1 2.2V7zM7 7v3.2A3 3 0 0 1 6 8V5h1v2z"/></svg>',
  calendar: '<svg viewBox="0 0 24 24"><path d="M7 2h2v2h6V2h2v2h3v16H4V4h3V2zm11 8H6v8h12v-8z"/></svg>',
  flame: '<svg viewBox="0 0 24 24"><path d="M12 2c1 4 4 5.5 4 9a4 4 0 0 1-1.2 2.9c.2-2.2-1.2-3.6-2.6-4.4.4 2.2-1 3.2-1.8 4.4-.5.8-.9 1.6-.9 2.6 0 .5.1 1 .3 1.4A5.5 5.5 0 0 1 6.5 12C6.5 7.2 12 6 12 2zm0 20a3.6 3.6 0 0 1-3.6-3.6c0-1.8 1.8-2.8 1.8-4.6 1.8 1 5.4 2.8 5.4 4.6A3.6 3.6 0 0 1 12 22z"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><path d="M10.3 2h3.4l.5 2.6c.6.2 1.2.5 1.7.9l2.5-.9 1.7 2.9-2 1.8a7 7 0 0 1 0 2l2 1.8-1.7 2.9-2.5-.9c-.5.4-1.1.7-1.7.9l-.5 2.6h-3.4l-.5-2.6c-.6-.2-1.2-.5-1.7-.9l-2.5.9-1.7-2.9 2-1.8a7 7 0 0 1 0-2l-2-1.8 1.7-2.9 2.5.9c.5-.4 1.1-.7 1.7-.9l.5-2.6zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/></svg>',
  sound: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4V9zm12.5 3a4.5 4.5 0 0 0-2-3.7v7.4a4.5 4.5 0 0 0 2-3.7zm-2-7.8v2.1a7 7 0 0 1 0 11.4v2.1a9 9 0 0 0 0-15.6z"/></svg>',
  mute: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4V9zm12.6.2 1.4-1.4 2 2 2-2 1.4 1.4-2 2 2 2-1.4 1.4-2-2-2 2-1.4-1.4 2-2-2-2z"/></svg>',
  globe: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.9 6h-3a15 15 0 0 0-1.3-3.9A8 8 0 0 1 18.9 8zM12 4c.8 1.2 1.5 2.5 1.9 4h-3.8c.4-1.5 1.1-2.8 1.9-4zM4.3 14a8 8 0 0 1 0-4h3.4a16 16 0 0 0 0 4H4.3zm.8 2h3a15 15 0 0 0 1.3 3.9A8 8 0 0 1 5.1 16zm3-8h-3a8 8 0 0 1 4.3-3.9A15 15 0 0 0 8.1 8zM12 20c-.8-1.2-1.5-2.5-1.9-4h3.8c-.4 1.5-1.1 2.8-1.9 4zm2.3-6H9.7a14 14 0 0 1 0-4h4.6a14 14 0 0 1 0 4zm.3 5.9A15 15 0 0 0 15.9 16h3a8 8 0 0 1-4.3 3.9zM16.3 14a16 16 0 0 0 0-4h3.4a8 8 0 0 1 0 4h-3.4z"/></svg>',
  telegram: '<svg viewBox="0 0 24 24"><path d="M21.5 4.2 2.8 11.1c-.9.3-.9 1.6.1 1.9l4.6 1.5 1.8 5.4c.3.8 1.3.9 1.8.2l2.6-3.3 4.6 3.4c.7.5 1.7.1 1.9-.7l3.4-13.6c.2-.9-.7-1.7-1.6-1.3zM9.2 13.6l8.6-6.4-6.7 7.6-.2 3.1-1.7-4.3z"/></svg>',
  bullet: '<svg viewBox="0 0 24 24"><path d="M14 2 4 14h6l-2 8 10-12h-6l2-8z"/></svg>',
  blitz: '<svg viewBox="0 0 24 24"><path d="M12 2c1 3 4 5 4 9a4 4 0 0 1-1 2.7c.1-2-1-3.4-2.5-4.2.3 2-1.1 3-2 4.2-.6.8-1 1.7-1 2.8 0 .6.1 1.1.3 1.5A6 6 0 0 1 6 13c0-5 6-6 6-11zm0 20a4 4 0 0 1-4-4c0-2 2-3 2-5 2 1 6 3 6 5a4 4 0 0 1-4 4z"/></svg>',
  rapid: '<svg viewBox="0 0 24 24"><path d="M9 1h6v2h-2v1.1A9 9 0 1 1 6.3 6L4.9 4.6l1.4-1.4L7.7 4.6A9 9 0 0 1 11 4.1V3H9V1zm3 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm-1 2h2v5.4l3.3 2-1 1.7L11 14.6V8z"/></svg>',
  robot: '<svg viewBox="0 0 24 24"><path d="M11 2h2v2h4a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-2l-3 3-3-3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h4V2zM8.5 9a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm7 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM8 14v1.5h8V14H8z"/></svg>',
  users: '<svg viewBox="0 0 24 24"><path d="M8 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm8 1a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM1 20c0-3.3 3.1-6 7-6s7 2.7 7 6v1H1v-1zm15.5-5.9c3 .3 5.5 2.5 5.5 5.4V21h-5v-1c0-2.3-.9-4.4-2.5-5.9h2z"/></svg>',
  share: '<svg viewBox="0 0 24 24"><path d="M14 3h7v7h-2V6.4l-8.3 8.3-1.4-1.4L17.6 5H14V3zM5 5h6v2H5v12h12v-6h2v8H3V5h2z"/></svg>',
  flip: '<svg viewBox="0 0 24 24"><path d="M7 3 2 8h3.5v8h3V8H12L7 3zm10 18 5-5h-3.5V8h-3v8H12l5 5z"/></svg>',
  first: '<svg viewBox="0 0 24 24"><path d="M5 5h2.5v14H5V5zm3.5 7L19 5v14L8.5 12z"/></svg>',
  prev: '<svg viewBox="0 0 24 24"><path d="M16.5 4v16L6 12l10.5-8z"/></svg>',
  next: '<svg viewBox="0 0 24 24"><path d="M7.5 4v16L18 12 7.5 4z"/></svg>',
  last: '<svg viewBox="0 0 24 24"><path d="M16.5 5H19v14h-2.5V5zM5 5l10.5 7L5 19V5z"/></svg>',
  undo: '<svg viewBox="0 0 24 24"><path d="M8 5 2 10l6 5v-3.5h6.5a3.5 3.5 0 0 1 0 7H11v3h3.5a6.5 6.5 0 0 0 0-13H8V5z"/></svg>',
  bulb: '<svg viewBox="0 0 24 24"><path d="M12 2a7 7 0 0 1 4 12.7V17H8v-2.3A7 7 0 0 1 12 2zM8 18h8v2H8v-2zm2 3h4v1h-4v-1z"/></svg>',
  half: '<svg viewBox="0 0 24 24"><path d="M5 3h2v6H5V3zm13 1-9 16h2.3l9-16H18zM14 14h7v1.8l-3.5 3.7H21V21h-7v-1.8l3.5-3.7H14V14z"/></svg>',
  flag: '<svg viewBox="0 0 24 24"><path d="M5 2h2v1h12l-3 5 3 5H7v9H5V2z"/></svg>',
  upload: '<svg viewBox="0 0 24 24"><path d="M12 3 6 9h4v6h4V9h4l-6-6zM4 17h2v2h12v-2h2v4H4v-4z"/></svg>',
  reset: '<svg viewBox="0 0 24 24"><path d="M12 4a8 8 0 1 1-7.7 10h2.1A6 6 0 1 0 12 6a6 6 0 0 0-4.2 1.8L10 10H3V3l2.4 2.4A8 8 0 0 1 12 4z"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="m12 2 3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21l1.4-7L2 9.3l7-.8L12 2z"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M10.5 4h3v6.5H20v3h-6.5V20h-3v-6.5H4v-3h6.5V4z"/></svg>',
  eye: '<svg viewBox="0 0 24 24"><path d="M12 5c5 0 9 4.5 10 7-1 2.5-5 7-10 7S3 14.5 2 12c1-2.5 5-7 10-7zm0 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm0 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4z"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M9 2h6l1 2h4v2H4V4h4l1-2zM5 8h14l-1 14H6L5 8z"/></svg>',
  clockico: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm-1 4v7l5 3 1-1.7-4-2.4V6h-2z"/></svg>'
};
function icon(name) { return ICONS[name] || ''; }
function hydrateIcons(root = document) {
  root.querySelectorAll('i[data-icon]').forEach(el => { if (!el.dataset.done) { el.outerHTML = icon(el.dataset.icon).replace('<svg', `<svg${el.id ? ` id="${el.id}"` : ''}${el.className ? ` class="${el.className}"` : ''}`); } });
}

/* Original move-classification badges (simple circles + glyphs; not derived from any third-party icon set). */
const CLASS_META = {
  brilliant:  { color: '#1baca6', glyph: '!!' },
  great:      { color: '#5c8bb0', glyph: '!' },
  best:       { color: '#81b64c', glyph: '★' },
  excellent:  { color: '#96bc4b', glyph: '!' },
  good:       { color: '#77915f', glyph: '✓' },
  book:       { color: '#a88865', glyph: '≡' },
  forced:     { color: '#97a0a7', glyph: '→' },
  inaccuracy: { color: '#f0c15c', glyph: '?!' },
  mistake:    { color: '#e6912c', glyph: '?' },
  blunder:    { color: '#ca3431', glyph: '??' }
};
function badgeSVG(cls) {
  const m = CLASS_META[cls]; if (!m) return '';
  const fs = m.glyph.length > 1 ? 9.5 : 12;
  return `<svg viewBox="0 0 20 20" class="bdg"><circle cx="10" cy="10" r="9.3" fill="${m.color}" stroke="rgba(0,0,0,.25)" stroke-width="1"/><text x="10" y="10.2" text-anchor="middle" dominant-baseline="central" font-family="Inter,Arial,sans-serif" font-weight="900" font-size="${fs}" fill="#fff">${m.glyph}</text></svg>`;
}

/* ---- 03_store_sound.js ---- */
/* ============================ 3. STORAGE / PROFILE / ELO ============================ */
/** localStorage that never throws. A failure here must not stop the cloud backend.
    Quota, a SecurityError, and a missing object are different: the UI names which one happened.
    A memory-only boot fallback is not "storage blocked". */
function classifyStorage(getStore) {
  let store;
  try { store = getStore(); } catch (e) {
    return { ok: false, reason: 'access', name: (e && e.name) || 'Error', message: (e && e.message) || String(e), store: null };
  }
  if (!store || typeof store.getItem !== 'function' || typeof store.setItem !== 'function') {
    return { ok: false, reason: 'missing', name: 'TypeError', message: 'no storage', store: null };
  }
  const key = 'cm.storage.probe';
  let prev = null;
  try { prev = store.getItem(key); }
  catch (e) { return { ok: false, reason: 'access', name: (e && e.name) || 'Error', message: (e && e.message) || 'getItem', store: null }; }
  try {
    store.setItem(key, '1');
    const got = store.getItem(key);
    try { if (prev == null) store.removeItem(key); else store.setItem(key, prev); } catch (_) { }
    if (got !== '1') return { ok: false, reason: 'readback', name: 'Error', message: 'setItem did not round-trip', store: null };
    return { ok: true, reason: 'ok', name: '', message: '', store };
  } catch (e) {
    const name = (e && e.name) || 'Error';
    const message = (e && e.message) || String(e);
    try { if (prev == null) store.removeItem(key); else store.setItem(key, prev); } catch (_) { }
    if (name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED' || /quota/i.test(name + ' ' + message)) {
      return { ok: false, reason: 'quota', name, message, store };
    }
    if (name === 'SecurityError') return { ok: false, reason: 'blocked', name, message, store: null };
    return { ok: false, reason: 'error', name, message, store: null };
  }
}
function applyStorageWarning() {
  const st = window.__cmStorageStatus || { ok: true, reason: 'ok', name: '', message: '' };
  const cloud = typeof Backend !== 'undefined' && Backend.capabilities && Backend.capabilities.cloud;
  const key = st.ok ? null : st.reason === 'quota' ? 'storageQuota' : (st.reason === 'blocked' || st.reason === 'access' || st.reason === 'missing') ? 'storageWarn' : 'storageError';
  const diag = st.ok ? '' : ['storage-' + st.reason, st.name, st.message].filter(Boolean).join(' · ');
  for (const id of ['au-warn', 'ac-warn', 'pf-warn']) {
    const el = document.getElementById(id); if (!el) continue;
    el.classList.toggle('hidden', !key || !!cloud);
    const span = el.querySelector('[data-i18n]'); if (span && key) span.textContent = t(key, { name: st.name || st.reason });
    let line = el.querySelector('.cloud-diag');
    if (!line) { line = document.createElement('div'); line.className = 'cloud-diag'; el.appendChild(line); }
    line.textContent = (!key || cloud) ? '' : diag;
  }
  for (const id of ['au-cloud-store', 'ac-cloud-store', 'pf-cloud-store']) {
    const el = document.getElementById(id); if (!el) continue;
    el.classList.toggle('hidden', !(cloud && key));
    let line = el.querySelector('.cloud-diag');
    if (!line) { line = document.createElement('div'); line.className = 'cloud-diag'; el.appendChild(line); }
    line.textContent = (cloud && key) ? diag : '';
  }
}
const SafeStorage = (() => {
  const mem = new Map();
  const found = classifyStorage(() => window.localStorage);
  try { window.__cmStorageStatus = { ok: found.ok, reason: found.reason, name: found.name, message: found.message }; } catch (_) { }
  const ls = found.ok ? found.store : (found.reason === 'quota' ? found.store : null);
  return {
    get persistent() { return !!found.ok; },
    getItem(k) { if (ls) { try { return ls.getItem(k); } catch (_) { } } return mem.has(k) ? mem.get(k) : null; },
    setItem(k, v) { mem.set(k, String(v)); if (ls) { try { ls.setItem(k, String(v)); } catch (_) { } } },
    removeItem(k) { mem.delete(k); if (ls) { try { ls.removeItem(k); } catch (_) { } } }
  };
})();
/** A plain in-memory storage (same API as SafeStorage); used when real storage hangs or is unusable at boot. */
const makeMemoryStorage = () => { const m = new Map(); return { persistent: false, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); } }; };
/** In-memory copy of the active user's (or guest's) data; persisted through the `Backend` adapter. */
const Store = {
  data: null,
  defaults() {
    // Glicko-2 starts at 1500 (RD 350). Puzzles keep their own 1200 start.
    const r = start => ({ elo: start, peak: start, games: 0, wins: 0, delta: 0, rd: 350, vol: 0.06, history: [start], scale: 2 });
    return {
      name: '', avatar: 0,
      ratings: { bullet: r(1500), blitz: r(1500), rapid: r(1500), puzzles: r(1200) },
      puzzle: { solved: [], bits: '', streak: 0, bestStreak: 0, attempts: 0 },
      daily: { results: {}, best: 0 },
      recent: [],
      settings: { theme: 'green', pieces: 'modern', coords: true, legal: true, evalBar: true, anim: true, premove: true, autoQueen: false, sound: true, lang: 'fa', reviewSpeed: 'fast' },
      setup: { mode: 'ai', bot: 'kian', color: 'r', tc: '600,0', rated: true, autoFlip: false }
    };
  },
  /** Deep-merge defaults into (possibly partial / old / imported) data and coerce types, so every key always exists. */
  normalize(d) {
    const def = this.defaults();
    if (!d || typeof d !== 'object' || Array.isArray(d)) return def;
    // The old local Elo started at 800. That seed is not a measured rating, so an
    // unplayed bullet/blitz/rapid row becomes the Glicko-2 start (1500, RD 350).
    // A row that was actually played is shifted by +700 once: games, wins and the
    // shape of the history stay, and the number now sits on the same origin as
    // Glicko-2. `scale: 2` stops a second pass from adding 700 again. Puzzles
    // already started at 1200 and are not shifted.
    if (d.ratings && typeof d.ratings === 'object') {
      for (const k of ['bullet', 'blitz', 'rapid']) {
        const r = d.ratings[k];
        if (!r || typeof r !== 'object' || r.scale === 2) continue;
        const games = r.games | 0, wins = r.wins | 0, elo = Number(r.elo);
        const peak = r.peak == null ? elo : Number(r.peak);
        const hist = Array.isArray(r.history) ? r.history : [];
        const seed = games === 0 && wins === 0 && elo === 800 && peak === 800 && (hist.length === 0 || (hist.length === 1 && Number(hist[0]) === 800));
        if (seed) { r.elo = 1500; r.peak = 1500; r.history = [1500]; r.rd = 350; r.vol = 0.06; }
        else {
          const shift = n => Math.round(Number(n) + 700);
          if (Number.isFinite(elo)) r.elo = shift(elo);
          if (Number.isFinite(peak)) r.peak = shift(peak);
          if (hist.length) r.history = hist.map(shift);
          if (r.rd == null) r.rd = Math.max(50, Math.round(350 / Math.sqrt(1 + Math.max(0, games) / 5)));
          if (r.vol == null) r.vol = 0.06;
        }
        r.scale = 2;
      }
      const p = d.ratings.puzzles;
      if (p && typeof p === 'object' && p.scale !== 2) {
        if (p.rd == null) p.rd = 350;
        if (p.vol == null) p.vol = 0.06;
        p.scale = 2;
      }
    }
    const merge = (a, b) => { for (const k in b) { if (a[k] === undefined || a[k] === null || typeof a[k] !== typeof b[k] || Array.isArray(a[k]) !== Array.isArray(b[k])) a[k] = b[k]; else if (typeof b[k] === 'object' && !Array.isArray(b[k])) merge(a[k], b[k]); } return a; };
    const out = merge(d, def);
    out.name = String(out.name || '').slice(0, 24); out.avatar = Math.abs(parseInt(out.avatar, 10) || 0);
    if (!Array.isArray(out.recent)) out.recent = []; out.recent = out.recent.slice(0, 30);
    out.puzzle.solved = [...new Set(out.puzzle.solved.map(String))];
    return out;
  },
  /** Active namespace owner: user id, or null for the guest. Data is fetched by the caller through `Backend`. */
  owner: null,
  load(data, owner = null) { this.owner = owner || null; this.data = this.normalize(data); return this.data; },
  /** Persist through the storage adapter (local: synchronous write; cloud: async upsert). Errors never break play. */
  save() {
    if (!this.data || typeof Backend === 'undefined') return;
    try { const p = Backend.saveUserData(this.owner, this.data); if (p && p.catch) p.catch(e => console.info('[store] save deferred:', e && e.message)); } catch (_) { }
  },
  /** Reset ratings/progress of the active namespace only; keeps name, avatar and language. */
  reset() { const keep = { lang: this.data.settings.lang, name: this.data.name, avatar: this.data.avatar }; this.data = this.defaults(); this.data.settings.lang = keep.lang; this.data.name = keep.name; this.data.avatar = keep.avatar; this.save(); }
};
function eloUpdate(cat, oppElo, score) {
  const r = Store.data.ratings[cat];
  const K = r.games < 20 ? 40 : r.elo >= 2000 ? 16 : 24;
  const exp = 1 / (1 + Math.pow(10, (oppElo - r.elo) / 400));
  let delta = Math.round(K * (score - exp));
  if (score === 1 && delta < 1) delta = 1;
  if (score === 0 && delta > -1) delta = -1;
  const old = r.elo;
  r.elo = Math.max(100, r.elo + delta); r.peak = Math.max(r.peak, r.elo); r.delta = r.elo - old; r.games++;
  if (score === 1) r.wins++;
  r.history.push(r.elo); if (r.history.length > 60) r.history.shift();
  Store.save();
  return { old, now: r.elo, delta: r.delta };
}
function leagueOf(peak) {
  // Cutoffs moved up by 700 with the rating origin, so a new 1500 player is still Bronze.
  const L = [[2900, '👑', 'Legend', 'افسانه', '#f7c631'], [2550, '💎', 'Master', 'استاد', '#a68cf2'], [2200, '🔷', 'Crystal', 'کریستال', '#5d9be0'],
    [1900, '🥇', 'Gold', 'طلایی', '#f0b429'], [1650, '🥈', 'Silver', 'نقره‌ای', '#cbd5e1'], [1400, '🥉', 'Bronze', 'برنز', '#d08a3a'], [0, '🪵', 'Wood', 'چوبی', '#a8a29e']];
  const x = L.find(l => peak >= l[0]); return { label: `${x[1]} ${LANG === 'fa' ? x[3] : x[2]}`, col: x[4] };
}

/* ============================ 4. SOUND (Web Audio synthesis, no audio files) ============================ */
const Sound = {
  ctx: null, master: null, noiseBuf: null,
  get enabled() { return !!(Store.data && Store.data.settings.sound); },
  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = 0.7; this.master.connect(this.ctx.destination);
        const len = Math.floor(this.ctx.sampleRate * 0.25); this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const ch = this.noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      }
      this.resume();
    } catch (_) { this.ctx = null; this.master = null; this.noiseBuf = null; }
  },
  resume() {
    try { if (this.ctx && this.ctx.state === 'suspended') { const p = this.ctx.resume(); if (p && p.catch) p.catch(() => { }); } } catch (_) { }
  },
  // wooden "knock": band-passed noise burst + short low sine body
  knock(t, { freq = 1700, q = 1.4, gain = 0.9, dur = 0.07, body = 150, bodyGain = 0.5 } = {}) {
    const c = this.ctx;
    const src = c.createBufferSource(); src.buffer = this.noiseBuf;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(bp); bp.connect(g); g.connect(this.master); src.start(t); src.stop(t + dur + 0.02);
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(body, t); o.frequency.exponentialRampToValueAtTime(body * 0.55, t + dur);
    const og = c.createGain(); og.gain.setValueAtTime(bodyGain, t); og.gain.exponentialRampToValueAtTime(0.001, t + dur * 1.2);
    o.connect(og); og.connect(this.master); o.start(t); o.stop(t + dur * 1.3);
  },
  tone(t, f, dur, { type = 'sine', gain = 0.25, attack = 0.005 } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  },
  play(type) {
    if (!this.enabled) return;
    if (!this.ctx) { if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; this.unlock(); }
    else this.resume();
    if (!this.ctx || !this.noiseBuf) return;
    const t = this.ctx.currentTime + 0.005;
    try {
      switch (type) {
        case 'move': this.knock(t); break;
        case 'capture': this.knock(t, { freq: 2300, q: 0.9, gain: 1.2, dur: 0.06, body: 210, bodyGain: 0.55 }); this.knock(t + 0.035, { freq: 1300, gain: 0.7, dur: 0.07 }); break;
        case 'castle': this.knock(t); this.knock(t + 0.11, { freq: 1500 }); break;
        case 'check': this.knock(t, { gain: 0.7 }); this.tone(t + 0.01, 880, 0.16, { type: 'triangle', gain: 0.22 }); this.tone(t + 0.1, 698, 0.2, { type: 'triangle', gain: 0.2 }); break;
        case 'promote': this.knock(t, { gain: 0.6 }); [523, 659, 784, 1047].forEach((f, i) => this.tone(t + 0.02 + i * 0.065, f, 0.16, { type: 'triangle', gain: 0.17 })); break;
        case 'start': this.tone(t, 587, 0.18, { type: 'triangle', gain: 0.18 }); this.tone(t + 0.12, 880, 0.26, { type: 'triangle', gain: 0.18 }); break;
        case 'end': [392, 494, 587].forEach(f => this.tone(t, f, 0.9, { type: 'sine', gain: 0.12, attack: 0.02 })); this.tone(t + 0.25, 784, 0.7, { type: 'sine', gain: 0.1, attack: 0.02 }); break;
        case 'lowtime': this.tone(t, 1250, 0.05, { type: 'square', gain: 0.07 }); this.tone(t + 0.13, 1250, 0.05, { type: 'square', gain: 0.07 }); break;
        case 'premove': this.knock(t, { freq: 2600, gain: 0.35, dur: 0.04, bodyGain: 0.1 }); break;
        case 'illegal': this.tone(t, 180, 0.12, { type: 'square', gain: 0.06 }); break;
        case 'correct': [659, 880].forEach((f, i) => this.tone(t + i * 0.09, f, 0.2, { type: 'triangle', gain: 0.18 })); break;
        case 'wrong': this.tone(t, 300, 0.14, { type: 'sawtooth', gain: 0.07 }); this.tone(t + 0.12, 220, 0.2, { type: 'sawtooth', gain: 0.07 }); break;
      }
    } catch (_) { /* audio failures must never break gameplay */ }
  },
  forMove(mv, inCheck, gameOver) {
    if (gameOver) { this.play(mv.captured ? 'capture' : 'move'); setTimeout(() => this.play('end'), 140); return; }
    if (inCheck) this.play('check');
    else if (mv.promotion) this.play('promote');
    else if (mv.flags && (mv.flags.includes('k') || mv.flags.includes('q'))) this.play('castle');
    else if (mv.captured) this.play('capture');
    else this.play('move');
  }
};
['pointerdown', 'keydown', 'touchstart'].forEach(ev => window.addEventListener(ev, () => Sound.unlock(), { passive: true }));

/* ---- 03b_accounts.js ---- */
/* ============================ 3b. LOCAL ACCOUNTS (device-only, salted PBKDF2-SHA256 password hashes) ============================ */
/* Pure-JS SHA-256 + PBKDF2-HMAC-SHA256 (bit-identical to WebCrypto). Used when crypto.subtle is missing
   (insecure contexts such as file:// in some WebKit builds, or sandboxed webviews). */
const CryptoJS256 = (() => {
  const K = new Int32Array([0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
  const IV = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const W = new Int32Array(64);
  function compress(H, M, off) {
    for (let i = 0; i < 16; i++) W[i] = M[off + i];
    for (let i = 16; i < 64; i++) { const a = W[i - 15], b = W[i - 2]; W[i] = (((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3)) + W[i - 16] + (((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10)) + W[i - 7] | 0; }
    let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
    for (let i = 0; i < 64; i++) {
      const t1 = h + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + K[i] + W[i] | 0;
      const t2 = (((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & b) ^ (a & c) ^ (b & c)) | 0;
      h = g; g = f; f = e; e = d + t1 | 0; d = c; c = b; b = a; a = t1 + t2 | 0;
    }
    H[0] = H[0] + a | 0; H[1] = H[1] + b | 0; H[2] = H[2] + c | 0; H[3] = H[3] + d | 0; H[4] = H[4] + e | 0; H[5] = H[5] + f | 0; H[6] = H[6] + g | 0; H[7] = H[7] + h | 0;
  }
  function sha256(bytes) {
    const l = bytes.length, n = ((l + 9 + 63) >> 6) << 4; const M = new Int32Array(n);
    for (let i = 0; i < l; i++) M[i >> 2] |= bytes[i] << (24 - (i & 3) * 8);
    M[l >> 2] |= 0x80 << (24 - (l & 3) * 8); M[n - 1] = l * 8; M[n - 2] = Math.floor(l / 0x20000000);
    const H = new Int32Array(IV); for (let o = 0; o < n; o += 16) compress(H, M, o);
    const out = new Uint8Array(32); for (let i = 0; i < 32; i++) out[i] = H[i >> 2] >>> (24 - (i & 3) * 8) & 255; return out;
  }
  /** PBKDF2-HMAC-SHA256; yields to the event loop every `yieldEvery` iterations so the UI stays responsive. */
  async function pbkdf2(pw, salt, iter, dkLen = 32, yieldEvery = 5000) {
    let key = pw; if (key.length > 64) key = sha256(key);
    const kp = new Uint8Array(64); kp.set(key);
    const ipad = new Int32Array(16), opad = new Int32Array(16);
    for (let i = 0; i < 16; i++) { const w = (kp[i * 4] << 24) | (kp[i * 4 + 1] << 16) | (kp[i * 4 + 2] << 8) | kp[i * 4 + 3]; ipad[i] = w ^ 0x36363636; opad[i] = w ^ 0x5c5c5c5c; }
    const IS = new Int32Array(IV); compress(IS, ipad, 0); const OS = new Int32Array(IV); compress(OS, opad, 0);
    const hmac = msg => {
      const inner = new Uint8Array(64 + msg.length); for (let i = 0; i < 64; i++) inner[i] = kp[i] ^ 0x36; inner.set(msg, 64);
      const outer = new Uint8Array(96); for (let i = 0; i < 64; i++) outer[i] = kp[i] ^ 0x5c; outer.set(sha256(inner), 64); return sha256(outer);
    };
    const blk = new Int32Array(16); blk[8] = 0x80000000 | 0; blk[15] = 96 * 8;
    const out = new Uint8Array(dkLen), nb = Math.ceil(dkLen / 32), U = new Int32Array(8), T = new Int32Array(8), S = new Int32Array(8);
    for (let b = 1; b <= nb; b++) {
      const msg = new Uint8Array(salt.length + 4); msg.set(salt); msg[salt.length] = b >>> 24; msg[salt.length + 1] = b >>> 16 & 255; msg[salt.length + 2] = b >>> 8 & 255; msg[salt.length + 3] = b & 255;
      const u0 = hmac(msg);
      for (let i = 0; i < 8; i++) { U[i] = (u0[i * 4] << 24) | (u0[i * 4 + 1] << 16) | (u0[i * 4 + 2] << 8) | u0[i * 4 + 3]; T[i] = U[i]; }
      for (let it = 1; it < iter; it++) {
        for (let i = 0; i < 8; i++) blk[i] = U[i]; S.set(IS); compress(S, blk, 0);
        for (let i = 0; i < 8; i++) blk[i] = S[i]; S.set(OS); compress(S, blk, 0);
        for (let i = 0; i < 8; i++) { U[i] = S[i]; T[i] ^= S[i]; }
        if (yieldEvery && it % yieldEvery === 0) await new Promise(r => setTimeout(r, 0));
      }
      for (let i = 0; i < 32 && (b - 1) * 32 + i < dkLen; i++) out[(b - 1) * 32 + i] = T[i >> 2] >>> (24 - (i & 3) * 8) & 255;
    }
    return out;
  }
  return { sha256, pbkdf2 };
})();

const B64 = {
  enc(u8) { let s = ''; for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); },
  dec(str) { const s = atob(str); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
};
const utf8 = s => (typeof TextEncoder === 'function' ? new TextEncoder().encode(s) : new Uint8Array(unescape(encodeURIComponent(s)).split('').map(c => c.charCodeAt(0))));

const PasswordHash = {
  ALGO: 'PBKDF2-SHA256',
  /** Set once WebCrypto hung or failed in this page (e.g. opaque-origin previews); later calls go straight to pure JS. */
  subtleBroken: false,
  SUBTLE_TIMEOUT_MS: 2000,
  /** True when hashing will run on WebCrypto right now. */
  get fast() { return this.webCrypto && !this.subtleBroken; },
  get webCrypto() { try { return !!(window.crypto && crypto.subtle && typeof crypto.subtle.importKey === 'function' && window.isSecureContext !== false); } catch (_) { return false; } },
  randomSalt() {
    const u = new Uint8Array(16);
    try { if (window.crypto && crypto.getRandomValues) { crypto.getRandomValues(u); return u; } } catch (_) { }
    // last resort (no crypto at all): mix time sources through SHA-256
    const seed = utf8(`${Date.now()}|${performance.now()}|${Math.random()}|${Math.random()}|${navigator.userAgent}`); return CryptoJS256.sha256(seed).slice(0, 16);
  },
  /** Returns { hash(base64), impl }. Uses WebCrypto when present; falls back to the identical pure-JS implementation. */
  async derive(password, saltB64, iter, forceJs = false) {
    const pw = utf8(String(password).normalize ? String(password).normalize('NFC') : String(password)), salt = B64.dec(saltB64);
    if (!forceJs && this.fast) {
      // time-bounded: a WebCrypto promise that never settles (seen in sandboxed webviews) must not hang sign-up / log-in
      let timer = null;
      try {
        const work = (async () => {
          const k = await crypto.subtle.importKey('raw', pw, { name: 'PBKDF2' }, false, ['deriveBits']);
          return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, k, 256);
        })();
        const limit = new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('webcrypto timeout')), this.SUBTLE_TIMEOUT_MS); });
        const bits = await Promise.race([work, limit]);
        return { hash: B64.enc(new Uint8Array(bits)), impl: 'webcrypto' };
      } catch (e) { this.subtleBroken = true; console.info('[accounts] WebCrypto unavailable (' + (e && e.message) + '); using the pure-JS PBKDF2.'); }
      finally { clearTimeout(timer); }
    }
    return { hash: B64.enc(await CryptoJS256.pbkdf2(pw, salt, iter)), impl: 'js' };
  },
  /** New credentials. The pure-JS path uses CFG.PBKDF2_ITER_JS (fewer rounds, stays well under ~1 s on slow phones); the count is stored per user, so verification always uses the right one. */
  async create(password, iter) { if (!this.fast) iter = Math.min(iter, CFG.PBKDF2_ITER_JS); const salt = B64.enc(this.randomSalt()); const r = await this.derive(password, salt, iter); return { algo: this.ALGO, iter, salt, hash: r.hash, impl: r.impl }; },
  async verify(password, cred) {
    if (!cred || cred.algo !== this.ALGO || !cred.salt || !cred.hash) return false;
    const r = await this.derive(password, cred.salt, cred.iter);
    const a = r.hash, b = cred.hash; if (a.length !== b.length) return false;
    let diff = 0; for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i); return diff === 0;
  }
};

/**
 * Account registry. `storage` is any getItem/setItem/removeItem object (SafeStorage in the app, an in-memory
 * store in the self-test), so the logic is testable without touching real accounts.
 */
function makeAccounts(storage, opts = {}) {
  const ITER = opts.iter || CFG.PBKDF2_ITER;
  const META_KEY = CFG.ACCOUNTS_KEY;
  const USER_RE = /^[A-Za-z0-9][A-Za-z0-9_.-]{2,19}$/;
  const now = () => new Date().toISOString();
  const api = {
    meta: null, current: null,
    dataKey(id) { return id ? `${CFG.STORE_KEY}:u:${id}` : `${CFG.STORE_KEY}:guest`; },
    loadMeta() {
      let m = null; try { m = JSON.parse(storage.getItem(META_KEY) || 'null'); } catch (_) { m = null; }
      if (!m || typeof m !== 'object' || !Array.isArray(m.users)) m = { v: 1, users: [], lastUser: null, fails: {}, migrated: false };
      if (!m.fails || typeof m.fails !== 'object') m.fails = {};
      this.meta = m; return m;
    },
    saveMeta() { try { storage.setItem(META_KEY, JSON.stringify(this.meta)); } catch (_) { } },
    list() { return this.meta.users.slice().sort((a, b) => (b.lastLogin || '').localeCompare(a.lastLogin || '')); },
    find(username) { const u = String(username || '').trim().toLowerCase(); return this.meta.users.find(x => x.username.toLowerCase() === u) || null; },
    byId(id) { return this.meta.users.find(x => x.id === id) || null; },
    loadData(id) { let d = null; try { d = JSON.parse(storage.getItem(this.dataKey(id)) || 'null'); } catch (_) { d = null; } return Store.normalize(d); },
    saveData(id, data) { try { storage.setItem(this.dataKey(id), JSON.stringify(data)); } catch (_) { } },
    hasProgress(d) { if (!d) return false; const R = d.ratings; return (R.bullet.games + R.blitz.games + R.rapid.games) > 0 || d.puzzle.solved.length > 0 || d.puzzle.attempts > 0 || d.recent.length > 0; },
    guestHasProgress() { return this.hasProgress(this.loadData(null)); },
    /** One-time migration: the pre-accounts single profile becomes the guest profile (offered to the first account at sign-up). */
    boot() {
      this.loadMeta();
      if (!this.meta.migrated) {
        try {
          const guestKey = this.dataKey(null);
          if (!storage.getItem(guestKey)) {
            let legacy = null; try { legacy = JSON.parse(storage.getItem(CFG.STORE_KEY) || 'null'); } catch (_) { legacy = null; }
            if (!legacy) {
              try {
                const old = JSON.parse(storage.getItem(CFG.LEGACY_KEY) || 'null');
                if (old && old.ratings) { legacy = Store.defaults(); legacy.name = old.name || ''; legacy.avatar = old.avatarIdx || 0; for (const k of ['bullet', 'blitz', 'rapid']) if (old.ratings[k] && Number.isFinite(old.ratings[k].elo)) Object.assign(legacy.ratings[k], old.ratings[k]); }
              } catch (_) { legacy = null; }
            }
            if (legacy) { const d = Store.normalize(legacy); if (d.name === 'Player') d.name = ''; this.saveData(null, d); }
          }
        } catch (_) { /* never block boot on migration */ }
        this.meta.migrated = true; this.saveMeta();
      }
      const last = this.meta.lastUser && this.byId(this.meta.lastUser);
      this.current = last || null;
      return this.dataKey(this.current && this.current.id);
    },
    validateUsername(u) {
      u = String(u || '').trim();
      if (u.length < 3 || u.length > 20) return 'errUserLen';
      if (!USER_RE.test(u)) return 'errUserChars';
      if (u.toLowerCase() === 'guest') return 'errUserReserved';
      if (this.find(u)) return 'errUserTaken';
      return null;
    },
    validatePassword(p, confirm) {
      p = String(p || '');
      if (p.length < 6) return 'errPwShort';
      if (p.length > 128) return 'errPwLong';
      if (confirm !== undefined && p !== confirm) return 'errPwMatch';
      return null;
    },
    newId() { const r = PasswordHash.randomSalt(); return 'u' + Date.now().toString(36) + Array.from(r.slice(0, 6), b => b.toString(16).padStart(2, '0')).join(''); },
    /** Create an account. adoptGuest moves the guest profile (incl. pre-accounts progress) into it. */
    async signup({ username, displayName, password, confirm, avatar = 0, remember = true, adoptGuest = false, lang = null }) {
      this.loadMeta();
      const ue = this.validateUsername(username); if (ue) return { ok: false, error: ue, field: 'username' };
      const pe = this.validatePassword(password, confirm); if (pe) return { ok: false, error: pe, field: pe === 'errPwMatch' ? 'confirm' : 'password' };
      const name = String(displayName || '').trim().slice(0, 24) || String(username).trim();
      const cred = await PasswordHash.create(password, ITER);
      this.loadMeta(); if (this.find(username)) return { ok: false, error: 'errUserTaken', field: 'username' };
      const user = { id: this.newId(), username: String(username).trim(), displayName: name, avatar: Math.abs(+avatar || 0), created: now(), lastLogin: now(), cred: { algo: cred.algo, iter: cred.iter, salt: cred.salt, hash: cred.hash } };
      let data;
      if (adoptGuest) { data = this.loadData(null); const guestLang = data.settings.lang; this.saveData(null, Object.assign(Store.defaults(), { settings: Object.assign(Store.defaults().settings, { lang: guestLang }) })); }
      else { data = Store.defaults(); if (lang === 'en' || lang === 'fa') data.settings.lang = lang; }
      data.name = name; data.avatar = user.avatar;
      this.saveData(user.id, data);
      this.meta.users.push(user); this.meta.lastUser = remember ? user.id : null; this.saveMeta();
      this.current = user;
      return { ok: true, user, impl: cred.impl };
    },
    lockState(username) { const f = this.meta.fails[String(username || '').trim().toLowerCase()]; const wait = f && f.until ? Math.ceil((f.until - Date.now()) / 1000) : 0; return wait > 0 ? wait : 0; },
    async login(username, password, remember = true) {
      this.loadMeta();
      const key = String(username || '').trim().toLowerCase();
      const wait = this.lockState(key); if (wait) return { ok: false, error: 'errLocked', wait };
      const user = this.find(username);
      const ok = user ? await PasswordHash.verify(password, user.cred) : (await PasswordHash.derive(password, 'AAAAAAAAAAAAAAAAAAAAAA==', Math.min(ITER, 20000)), false);
      this.loadMeta();
      if (!ok) {
        const f = this.meta.fails[key] || { n: 0, until: 0 }; f.n++;
        if (f.n >= 3) f.until = Date.now() + Math.min(30000, 1000 * Math.pow(2, f.n - 3));
        this.meta.fails[key] = f; this.saveMeta();
        return { ok: false, error: 'errBadLogin', wait: this.lockState(key) };
      }
      delete this.meta.fails[key];
      const u = this.byId(user.id); u.lastLogin = now(); this.meta.lastUser = remember ? u.id : null; this.saveMeta();
      this.current = u; return { ok: true, user: u };
    },
    logout() { this.loadMeta(); this.meta.lastUser = null; this.saveMeta(); this.current = null; },
    updateProfile(id, { displayName, avatar }) {
      this.loadMeta(); const u = this.byId(id); if (!u) return null;
      if (displayName !== undefined) u.displayName = String(displayName).trim().slice(0, 24) || u.username;
      if (avatar !== undefined) u.avatar = Math.abs(+avatar || 0);
      this.saveMeta(); if (this.current && this.current.id === id) this.current = u; return u;
    },
    async changePassword(id, current, next, confirm) {
      this.loadMeta(); const u = this.byId(id); if (!u) return { ok: false, error: 'errNoAccount' };
      if (!(await PasswordHash.verify(current, u.cred))) return { ok: false, error: 'errBadPassword', field: 'current' };
      const pe = this.validatePassword(next, confirm); if (pe) return { ok: false, error: pe, field: pe === 'errPwMatch' ? 'confirm' : 'password' };
      const cred = await PasswordHash.create(next, ITER);
      this.loadMeta(); const u2 = this.byId(id); u2.cred = { algo: cred.algo, iter: cred.iter, salt: cred.salt, hash: cred.hash }; this.saveMeta();
      if (this.current && this.current.id === id) this.current = u2; return { ok: true };
    },
    async deleteAccount(id, password) {
      this.loadMeta(); const u = this.byId(id); if (!u) return { ok: false, error: 'errNoAccount' };
      if (!(await PasswordHash.verify(password, u.cred))) return { ok: false, error: 'errBadPassword' };
      this.loadMeta(); this.meta.users = this.meta.users.filter(x => x.id !== id); if (this.meta.lastUser === id) this.meta.lastUser = null;
      delete this.meta.fails[u.username.toLowerCase()]; this.saveMeta();
      try { storage.removeItem(this.dataKey(id)); } catch (_) { }
      if (this.current && this.current.id === id) this.current = null;
      return { ok: true };
    },
    exportAccount(id, data) {
      const base = { app: 'ChessMaster Pro', format: 'chessmaster-account', version: 1, exported: now() };
      if (!id) return Object.assign(base, { kind: 'guest', data: data || this.loadData(null) });
      const u = this.byId(id); if (!u) return null;
      return Object.assign(base, { kind: 'account', account: { id: u.id, username: u.username, displayName: u.displayName, avatar: u.avatar, created: u.created, cred: Object.assign({}, u.cred) }, data: data || this.loadData(id) });
    },
    /** Parse + sanity-check an export file. Returns { ok, file } or { ok:false, error }. */
    parseExport(text) {
      let f; try { f = typeof text === 'string' ? JSON.parse(text) : text; } catch (_) { return { ok: false, error: 'errImportJson' }; }
      if (!f || f.format !== 'chessmaster-account' || (f.kind !== 'account' && f.kind !== 'guest') || typeof f.data !== 'object') return { ok: false, error: 'errImportFormat' };
      if (f.kind === 'account') { const a = f.account; if (!a || typeof a.username !== 'string' || !USER_RE.test(a.username) || !a.cred || a.cred.algo !== PasswordHash.ALGO || !a.cred.salt || !a.cred.hash || !(a.cred.iter > 0 && a.cred.iter <= 5000000)) return { ok: false, error: 'errImportFormat' }; }
      return { ok: true, file: f };
    },
    /**
     * Import an exported account. The password must match the file (proves ownership). An existing account with the
     * same username is only replaced when it is the same account (same id) and `replace` is true.
     */
    async importAccount(file, password, { replace = false, remember = true } = {}) {
      const a = file.account;
      if (!(await PasswordHash.verify(password, a.cred))) return { ok: false, error: 'errBadPassword' };
      this.loadMeta();
      const existing = this.find(a.username);
      if (existing && existing.id !== a.id) return { ok: false, error: 'errImportTaken' };
      if (existing && !replace) return { ok: false, error: 'needReplace' };
      const id = /^[a-z0-9]{6,40}$/i.test(String(a.id || '')) ? a.id : this.newId();
      const user = { id, username: a.username, displayName: String(a.displayName || a.username).slice(0, 24), avatar: Math.abs(+a.avatar || 0), created: a.created || now(), lastLogin: now(), cred: { algo: a.cred.algo, iter: a.cred.iter, salt: a.cred.salt, hash: a.cred.hash } };
      const data = Store.normalize(JSON.parse(JSON.stringify(file.data))); data.name = user.displayName; data.avatar = user.avatar;
      this.saveData(id, data);
      this.meta.users = this.meta.users.filter(x => x.id !== id); this.meta.users.push(user);
      this.meta.lastUser = remember ? id : null; this.saveMeta();
      this.current = user; return { ok: true, user };
    },
    importGuest(file) { const data = Store.normalize(JSON.parse(JSON.stringify(file.data))); this.saveData(null, data); return { ok: true }; }
  };
  return api;
}
const Accounts = makeAccounts(SafeStorage);

/* ---- 03c_backend.js ---- */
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

/* ---- 03d_cloud.js ---- */
/* ============================ 3d. CLOUD BACKEND (Supabase) + LOCAL FALLBACK ============================
   UI code keeps talking to `Backend`. When config.js has a URL and anon key and the
   project answers in time, this swaps in a Supabase implementation of the same adapter.
   Otherwise the device-local backend stays in place and a banner explains why. */
const CLOUD_SESSION_KEY = 'chessmaster_cloud_session_v1';

function cloudCfg() {
  const c = window.CHESSMASTER_CONFIG || {};
  return { url: String(c.SUPABASE_URL || '').replace(/\/$/, ''), key: String(c.SUPABASE_ANON_KEY || ''), domain: c.EMAIL_DOMAIN || 'users.chessmaster.invalid', realtime: c.REALTIME !== false };
}
function cloudEmail(username) {
  return 'cm.' + String(username || '').trim().toLowerCase() + '@' + cloudCfg().domain;
}
/** Login token. Memory is the source of truth so a blocked localStorage/sessionStorage cannot drop the cloud session. */
let memoryCloudSession = null;
function readStore(getStore) {
  try {
    const s = getStore(); if (!s) return null;
    const raw = s.getItem(CLOUD_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) { return null; }
}
function writeStore(getStore, value) {
  try {
    const s = getStore(); if (!s) return;
    if (!value) s.removeItem(CLOUD_SESSION_KEY);
    else s.setItem(CLOUD_SESSION_KEY, JSON.stringify(value));
  } catch (_) { }
}
function readCloudSession() {
  if (memoryCloudSession && memoryCloudSession.access_token) return memoryCloudSession;
  const saved = readStore(() => window.localStorage) || readStore(() => window.sessionStorage);
  if (saved && saved.access_token) memoryCloudSession = saved;
  return memoryCloudSession;
}
function writeCloudSession(s) {
  memoryCloudSession = s && s.access_token ? s : null;
  writeStore(() => window.localStorage, memoryCloudSession);
  writeStore(() => window.sessionStorage, memoryCloudSession);
}

function makeCloudApi(cfg) {
  let session = readCloudSession();
  let probeGen = 0;
  const timeoutMs = 15000;
  const probeMs = 6000;
  /** User session JWT only. The publishable key stays in `apikey` and is never a Bearer token. */
  function userAuthHeader() {
    const tok = session && session.access_token;
    if (!tok || tok === cfg.key || /^sb_(publishable|secret)_/.test(tok)) return {};
    return { Authorization: 'Bearer ' + tok };
  }
  async function req(path, { method = 'GET', body, auth = true, timeout = timeoutMs } = {}) {
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = setTimeout(() => { if (ctrl) ctrl.abort(); }, timeout);
    let res;
    try {
      res = await fetch(cfg.url + path, {
        method,
        headers: Object.assign({
          apikey: cfg.key,
          Accept: 'application/json',
          'Content-Type': 'application/json'
        }, auth ? userAuthHeader() : {}),
        body: body == null ? undefined : JSON.stringify(body),
        signal: ctrl ? ctrl.signal : undefined
      });
    } catch (e) {
      const err = new Error(e && e.name === 'AbortError' ? 'timeout' : 'network');
      err.cloudType = e && e.name === 'AbortError' ? 'timeout' : 'network';
      err.errName = (e && e.name) || 'TypeError';
      err.errMessage = (e && e.message) || '';
      err.unreachable = true;
      try { if (typeof window.__cmCloudBlip === 'function') window.__cmCloudBlip(err); } catch (_) { }
      throw err;
    } finally { clearTimeout(timer); }
    const text = await res.text();
    let json = null; try { json = text ? JSON.parse(text) : null; } catch (_) { json = { message: text }; }
    if (!res.ok) {
      const msg = (json && (json.msg || json.message || json.error_description || json.error)) || ('HTTP ' + res.status);
      const err = new Error(String(msg)); err.status = res.status; err.body = json;
      if (res.status >= 500 || res.status === 0) err.unreachable = true;
      throw err;
    }
    return json;
  }
  function storeAuth(json) {
    if (!json || !json.access_token) return null;
    session = { access_token: json.access_token, refresh_token: json.refresh_token, user: json.user || null };
    writeCloudSession(session);
    return session;
  }
  return {
    get session() { return session; },
    clear() { session = null; writeCloudSession(null); },
    bumpProbes() { probeGen++; },
    /** GET /auth/v1/health with only the apikey header (no Content-Type) so the browser
        does not add a JSON preflight on top of the custom-header check. 6s, one retry. */
    async probeOnce() {
      const gen = ++probeGen;
      const mine = gen;
      const t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
      const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      const timer = setTimeout(() => { if (ctrl && mine === probeGen) ctrl.abort(); }, probeMs);
      try {
        // Only `apikey`. A Content-Type on this GET would add a second preflight.
        const res = await fetch(cfg.url + '/auth/v1/health', { method: 'GET', headers: { apikey: cfg.key }, signal: ctrl ? ctrl.signal : undefined });
        const ms = Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0);
        if (!res.ok) { const err = new Error('HTTP ' + res.status); err.cloudType = 'http'; err.status = res.status; err.ms = ms; throw err; }
        return { ok: true, ms };
      } catch (e) {
        if (e && e.cloudType === 'hidden') throw e;
        if (e && e.cloudType) throw e;
        const ms = Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0);
        if (mine !== probeGen || (typeof document !== 'undefined' && document.hidden)) {
          const hidden = new Error('hidden'); hidden.cloudType = 'hidden'; hidden.ms = ms; throw hidden;
        }
        const abort = e && (e.name === 'AbortError' || e.name === 'TimeoutError');
        const err = new Error(abort ? 'timeout' : ((e && e.message) || 'network'));
        err.cloudType = abort ? 'timeout' : 'network';
        err.errName = (e && e.name) || 'TypeError';
        err.errMessage = (e && e.message) || String(e || 'network');
        err.status = 0; err.ms = ms; err.unreachable = true;
        throw err;
      } finally { clearTimeout(timer); }
    },
    async signUp(email, password, data) {
      const json = await req('/auth/v1/signup', { method: 'POST', auth: false, body: { email, password, data } });
      if (!json || !json.access_token) {
        const err = new Error('errConfirmEmail'); err.status = 400; throw err;
      }
      return storeAuth(json);
    },
    async signIn(email, password) {
      const json = await req('/auth/v1/token?grant_type=password', { method: 'POST', auth: false, body: { email, password } });
      return storeAuth(json);
    },
    async refresh() {
      if (!session || !session.refresh_token) return null;
      const json = await req('/auth/v1/token?grant_type=refresh_token', { method: 'POST', auth: false, body: { refresh_token: session.refresh_token } });
      return storeAuth(json);
    },
    async user() { return req('/auth/v1/user'); },
    async signOut() { try { await req('/auth/v1/logout', { method: 'POST', body: {} }); } catch (_) { } this.clear(); },
    async updatePassword(password) { return req('/auth/v1/user', { method: 'PUT', body: { password } }); },
    async rpc(name, args) { return req('/rest/v1/rpc/' + name, { method: 'POST', body: args || {} }); },
    async rest(method, path, body, prefer) {
      const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      const timer = setTimeout(() => { if (ctrl) ctrl.abort(); }, timeoutMs);
      let res;
      try {
        res = await fetch(cfg.url + '/rest/v1/' + path, {
          method,
          headers: Object.assign({
            apikey: cfg.key,
            Accept: 'application/json',
            'Content-Type': 'application/json',
            Prefer: prefer || 'return=representation'
          }, userAuthHeader()),
          body: body == null ? undefined : JSON.stringify(body),
          signal: ctrl ? ctrl.signal : undefined
        });
      } catch (e) { const err = new Error('unreachable'); err.unreachable = true; throw err; }
      finally { clearTimeout(timer); }
      const text = await res.text();
      let json = null; try { json = text ? JSON.parse(text) : null; } catch (_) { json = null; }
      if (!res.ok) {
        const msg = (json && (json.message || json.msg || json.error)) || ('HTTP ' + res.status);
        const err = new Error(String(msg)); err.status = res.status; err.code = json && (json.code || ''); throw err;
      }
      return json;
    },
    listen(onPing) {
      if (!cfg.realtime || typeof WebSocket !== 'function') return () => { };
      let ws, hb;
      try { ws = new WebSocket(cfg.url.replace(/^http/, 'ws') + '/realtime/v1/websocket?apikey=' + encodeURIComponent(cfg.key) + '&vsn=1.0.0'); }
      catch (_) { return () => { }; }
      ws.onopen = () => {
        try {
          ws.send(JSON.stringify({
            topic: 'realtime:cm-online',
            event: 'phx_join',
            payload: {
              config: { broadcast: { self: true }, postgres_changes: [{ event: '*', schema: 'public', table: 'online_games' }] },
              access_token: session && session.access_token
            },
            ref: '1'
          }));
        } catch (_) { }
      };
      ws.onmessage = () => { try { onPing(); } catch (_) { } };
      ws.onerror = () => { };
      hb = setInterval(() => { try { if (ws.readyState === 1) ws.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(Date.now()) })); } catch (_) { } }, 25000);
      return () => { clearInterval(hb); try { ws.close(); } catch (_) { } };
    }
  };
}

function cloudErrorCode(err) {
  const m = String(err && (err.message || err) || '');
  for (const code of ['errUserTaken', 'errUserReserved', 'errUserChars', 'errUserLen', 'errBadLogin', 'errBadPassword', 'errConfirmEmail', 'errNoAccount']) {
    if (m.indexOf(code) >= 0) return code;
  }
  if (/already registered|duplicate key|unique/i.test(m)) return 'errUserTaken';
  if (/invalid login|invalid_grant|Invalid login/i.test(m)) return 'errBadLogin';
  return 'errGeneric';
}

function profileToUser(row) {
  if (!row) return null;
  return { id: row.id, username: row.username, displayName: row.display_name || row.username, avatar: row.avatar || 0, created: row.created_at ? Date.parse(row.created_at) || row.created_at : Date.now() };
}

function makeCloudBackend(local, cfg) {
  const api = makeCloudApi(cfg);
  let user = null;
  function setUserFromSession() {
    const u = api.session && api.session.user;
    const meta = (u && (u.user_metadata || u.raw_user_meta_data)) || {};
    if (!u) { user = null; return null; }
    user = { id: u.id, username: meta.username || (u.email || '').split('@')[0], displayName: meta.display_name || meta.username || 'Player', avatar: +(meta.avatar || 0), created: u.created_at ? Date.parse(u.created_at) : Date.now() };
    return user;
  }
  async function loadProfile() {
    if (!user) return null;
    const rows = await api.rest('GET', 'profiles?id=eq.' + user.id + '&select=*');
    const row = Array.isArray(rows) ? rows[0] : rows;
    if (row) user = profileToUser(row);
    return row;
  }
  return assertBackend({
    kind: 'supabase',
    capabilities: { cloud: true, multiDevice: true, realtime: true, exportImport: true, deviceAccountList: false, persistent: true },
    api,
    /** Signed-in user from the saved session, with no network call. A slow health check must not drop this. */
    restoreCached() {
      if (!api.session || !api.session.access_token) return null;
      if (!user) setUserFromSession();
      return publicUser(user);
    },
    async init() {
      if (!api.session || !api.session.access_token) { user = null; return null; }
      try {
        if (api.session.refresh_token) { try { await api.refresh(); } catch (e) { if (e.unreachable || e.cloudType) throw e; } }
        const u = await api.user();
        if (api.session) api.session.user = u;
        setUserFromSession();
        const row = await loadProfile();
        if (row) user = profileToUser(row);
        return publicUser(user);
      } catch (e) {
        if (e.unreachable || e.cloudType) throw e;
        api.clear(); user = null; return null;
      }
    },
    currentUser() { return publicUser(user); },
    async listAccounts() { return user ? [publicUser(user)] : []; },
    async signUp(args) {
      const username = String(args.username || '').trim();
      const ve = this.validateUsername(username) || this.validatePassword(args.password, args.confirm);
      if (ve) return { ok: false, error: ve, field: ve.indexOf('Pw') >= 0 || ve === 'errPwMatch' ? 'password' : 'username' };
      let taken = false;
      try { taken = !(await api.rpc('username_available', { p_name: username })); } catch (e) { if (e.unreachable) throw e; }
      if (taken) return { ok: false, error: 'errUserTaken', field: 'username' };
      const display = String(args.displayName || '').trim().slice(0, 24) || username;
      try {
        await api.signUp(cloudEmail(username), args.password, { username, display_name: display, avatar: args.avatar || 0, lang: args.lang || 'fa' });
      } catch (e) {
        if (e.unreachable) throw e;
        return { ok: false, error: cloudErrorCode(e), field: 'username' };
      }
      setUserFromSession();
      let row = null; try { row = await loadProfile(); } catch (_) { }
      if (row) user = profileToUser(row);
      if (args.adoptGuest) {
        try {
          const guest = await local.getUserData(null);
          guest.name = display; guest.avatar = user ? user.avatar : (args.avatar || 0);
          await api.rest('PATCH', 'profiles?id=eq.' + user.id, { data: guest, display_name: display, avatar: guest.avatar });
          await local.saveUserData(null, Object.assign(Store.defaults(), { settings: Store.defaults().settings }));
        } catch (_) { }
      }
      return { ok: true, user: publicUser(user) };
    },
    async logIn(username, password) {
      const ve = this.validateUsername(username);
      if (ve === 'errUserLen' || ve === 'errUserChars') return { ok: false, error: 'errBadLogin' };
      try { await api.signIn(cloudEmail(username), password); }
      catch (e) { if (e.unreachable) throw e; return { ok: false, error: 'errBadLogin' }; }
      setUserFromSession();
      try { const row = await loadProfile(); if (row) user = profileToUser(row); } catch (_) { }
      return { ok: true, user: publicUser(user) };
    },
    async logOut() { user = null; await api.signOut(); return { ok: true }; },
    async getUserData(userId) {
      if (!userId) return local.getUserData(null);
      const row = await loadProfile();
      const data = row && row.data && typeof row.data === 'object' ? row.data : {};
      if (row) { data.name = row.display_name; data.avatar = row.avatar; }
      return data;
    },
    async saveUserData(userId, data) {
      if (!userId) return local.saveUserData(null, data);
      if (!user || user.id !== userId) return { ok: false };
      await api.rest('PATCH', 'profiles?id=eq.' + userId, { data, display_name: data.name || user.displayName, avatar: data.avatar || 0 });
      return { ok: true };
    },
    async listGames(userId, opts) {
      if (!userId) return local.listGames(null, opts);
      const limit = (opts && opts.limit) || 30;
      const rows = await api.rest('GET', 'saved_games?user_id=eq.' + userId + '&select=record,created_at&order=created_at.desc&limit=' + limit);
      return (rows || []).map(r => r.record).filter(Boolean);
    },
    async saveGame(userId, record) {
      if (!userId) return local.saveGame(null, record);
      const rec = Object.assign({}, record);
      if (!rec.id) rec.id = 'g' + Date.now().toString(36);
      await api.rest('POST', 'saved_games?on_conflict=user_id,id', { user_id: userId, id: rec.id, record: rec }, 'resolution=merge-duplicates,return=representation');
      return { ok: true, id: rec.id };
    },
    async updateProfile(userId, patch) {
      if (!user) return null;
      const body = {};
      if (patch.displayName != null) { body.display_name = String(patch.displayName).trim().slice(0, 24) || user.username; user.displayName = body.display_name; }
      if (patch.avatar != null) { body.avatar = Math.abs(+patch.avatar || 0); user.avatar = body.avatar; }
      const row = await loadProfile();
      const data = Object.assign({}, (row && row.data) || {});
      if (body.display_name) data.name = body.display_name;
      if (body.avatar != null) data.avatar = body.avatar;
      body.data = data;
      await api.rest('PATCH', 'profiles?id=eq.' + user.id, body);
      return publicUser(user);
    },
    async changePassword(userId, current, next, confirm) {
      const pe = this.validatePassword(next, confirm);
      if (pe) return { ok: false, error: pe, field: pe === 'errPwMatch' ? 'confirm' : 'password' };
      try { await api.signIn(cloudEmail(user.username), current); }
      catch (e) { return { ok: false, error: 'errBadPassword', field: 'current' }; }
      try { await api.updatePassword(next); } catch (e) { return { ok: false, error: 'errGeneric' }; }
      return { ok: true };
    },
    async deleteAccount(userId, password) {
      try { await api.signIn(cloudEmail(user.username), password); }
      catch (e) { return { ok: false, error: 'errBadPassword' }; }
      try { await api.rpc('delete_own_account', {}); } catch (e) { return { ok: false, error: 'errGeneric' }; }
      user = null; api.clear();
      return { ok: true };
    },
    async exportAccount(userId, data) {
      if (!userId) return local.exportAccount(null, data);
      const row = await loadProfile();
      return { app: 'ChessMaster Pro', format: 'chessmaster-account', version: 1, kind: 'cloud', exported: Date.now(), account: { username: user.username, displayName: user.displayName, avatar: user.avatar }, data: data || (row && row.data) || {} };
    },
    parseExport(text) {
      const localParse = local.parseExport(text);
      if (localParse.ok) return localParse;
      let f; try { f = typeof text === 'string' ? JSON.parse(text) : text; } catch (_) { return { ok: false, error: 'errImportJson' }; }
      if (f && f.format === 'chessmaster-account' && f.kind === 'cloud' && f.data && typeof f.data === 'object') return { ok: true, file: f };
      return localParse;
    },
    async importAccount(file, password) {
      if (!user) return { ok: false, error: 'errNoAccount' };
      if (file.kind === 'account') {
        if (!(await PasswordHash.verify(password, file.account.cred))) return { ok: false, error: 'errBadPassword' };
      } else if (file.kind === 'cloud') {
        try { await api.signIn(cloudEmail(user.username), password); }
        catch (e) { return { ok: false, error: 'errBadPassword' }; }
      } else return { ok: false, error: 'errImportFormat' };
      const data = Store.normalize(JSON.parse(JSON.stringify(file.data)));
      data.name = user.displayName; data.avatar = user.avatar;
      await api.rest('PATCH', 'profiles?id=eq.' + user.id, { data });
      return { ok: true, user: publicUser(user) };
    },
    async importGuest(file) { return local.importGuest(file); },
    async guestHasProgress() { return local.guestHasProgress(); },
    validateUsername(u) {
      try { Accounts.loadMeta(); } catch (_) { }
      const code = Accounts.validateUsername(u);
      return code === 'errUserTaken' ? null : code;
    },
    validatePassword(p, c) { return Accounts.validatePassword(p, c); },
    onSessionLost(cb) {
      window.addEventListener('storage', e => { if (e.key === CLOUD_SESSION_KEY && !e.newValue && user) { user = null; cb(); } });
    }
  });
}

function cloudCode(e) {
  if (!e) return 'probe-ok';
  if (e.cloudType === 'timeout') return 'probe-timeout';
  if (e.cloudType === 'http') return 'probe-http-' + (e.status || '?');
  return 'probe-' + (e.errName || 'TypeError');
}
function paintCloudBanner() {
  const b = document.getElementById('cloud-banner');
  if (!b) return;
  const kind = window.__cmCloudBanner;
  const text = document.getElementById('cloud-banner-text');
  const diag = document.getElementById('cloud-banner-diag');
  const btn = document.getElementById('cloud-retry');
  const d = window.__cmCloudDiag || {};
  b.classList.toggle('hidden', !kind);
  b.classList.toggle('reconnecting', kind === 'reconnecting');
  const key = !kind ? null : kind === 'unconfigured' ? 'cloudOff' : kind === 'reconnecting' ? 'cloudReconnecting' : kind === 'timeout' ? 'cloudTimeout' : kind === 'network' ? 'cloudNetwork' : kind === 'http' ? 'cloudHttp' : kind === 'cloudKeepLocal' ? 'cloudKeepLocal' : 'cloudDown';
  const shown = (kind && d.code === 'probe-ok' && window.__cmCloudFailure) ? window.__cmCloudFailure : d;
  const line = (kind && shown.code === 'probe-ok') ? '' : [shown.code, shown.detail, shown.ms != null ? shown.ms + ' ms' : ''].filter(Boolean).join(' · ');
  if (!kind) {
    if (text) text.textContent = '';
    if (diag) diag.textContent = '';
    if (btn) btn.classList.add('hidden');
  } else {
    if (text) text.textContent = t(key, { status: d.status || '?' });
    if (diag) diag.textContent = line;
    if (btn) { btn.textContent = t('cloudRetry'); btn.classList.toggle('hidden', kind === 'unconfigured' || kind === 'cloudKeepLocal'); }
  }
  document.querySelectorAll('.cloud-modal-box').forEach(box => {
    box.classList.toggle('hidden', !kind);
    if (!kind) return;
    const mt = box.querySelector('.cloud-modal-text');
    const md = box.querySelector('.cloud-diag');
    const mb = box.querySelector('.cloud-retry-btn');
    if (mt) mt.textContent = t(key, { status: d.status || '?' });
    if (md) md.textContent = line;
    if (mb) { mb.textContent = t('cloudRetry'); mb.classList.toggle('hidden', kind === 'unconfigured' || kind === 'cloudKeepLocal'); }
  });
  const cloudOn = typeof Backend !== 'undefined' && Backend.capabilities && Backend.capabilities.cloud;
  document.querySelectorAll('[data-i18n="deviceOnly"]').forEach(el => { el.textContent = t(cloudOn ? 'cloudAccounts' : 'deviceOnly'); });
  const title = document.getElementById('au-title');
  const signupOn = document.getElementById('au-signup') && !document.getElementById('au-signup').classList.contains('hidden');
  const loginOn = document.getElementById('au-login') && !document.getElementById('au-login').classList.contains('hidden');
  if (title && cloudOn && signupOn) title.textContent = t('signUpTitleCloud');
  else if (title && cloudOn && loginOn) title.textContent = t('logInTitleCloud');
  if (cloudOn && typeof App !== 'undefined' && App.renderAccountUI && typeof Store !== 'undefined' && Store.data) { try { App.renderAccountUI(); } catch (_) { } }
  try { applyStorageWarning(); } catch (_) { }
}
window.__cmPaintCloudBanner = paintCloudBanner;

function installBackendRouter() {
  let active = Backend;
  const state = { kind: active.kind || 'local', api: null, cloud: null, cloudReady: false, probing: false, timer: null, step: 0 };
  const forward = (name) => function () { return active[name].apply(active, arguments); };
  function note(e, okMs) {
    if (e && e.cloudType === 'hidden') return;
    if (!e) {
      window.__cmCloudLastOk = { code: 'probe-ok', ms: okMs, type: 'ok', at: Date.now() };
      console.info('[cloud] probe-ok ' + (okMs != null ? okMs + 'ms' : ''));
      return;
    }
    const diag = {
      ms: e.ms,
      type: e.cloudType || 'network',
      status: e.status || 0,
      detail: (e.errName ? e.errName + ': ' : '') + (e.errMessage || e.message || ''),
      code: cloudCode(e),
      at: Date.now()
    };
    window.__cmCloudDiag = diag;
    window.__cmCloudFailure = diag;
    console.info('[cloud] ' + diag.code + (diag.detail ? ' ' + diag.detail : '') + ' ' + (diag.ms != null ? diag.ms + 'ms' : ''));
    const signedIn = state.kind === 'supabase' && active.currentUser();
    window.__cmCloudBanner = signedIn ? 'reconnecting' : (e.cloudType || 'network');
    paintCloudBanner();
    if (signedIn) showSignedIn();
  }
  function gameBusy() {
    try { const P = (typeof App !== 'undefined') && App.P; return !!(P && P.started && !P.over); } catch (_) { return false; }
  }
  async function resyncOnline() {
    try {
      if (typeof Backend === 'undefined' || !Backend.currentUser()) return;
      if (typeof Online === 'undefined' || !Online.cloudOn || !Online.cloudOn()) return;
      Online._api = Online.findApi();
      const P = (typeof App !== 'undefined') && App.P;
      if (P && P.mode === 'online' && P.online && P.online.id) {
        const full = await Online.rpc('fetch_game', { p_game: P.online.id });
        if (full && full.game) Online.attach(full.game);
        return;
      }
      const res = await Online.rpc('my_active_game', {});
      if (res && res.game && res.game.status === 'active' && !(P && P.started && !P.over)) Online.attach(res.game);
    } catch (_) { }
  }
  function showSignedIn() {
    try { if (typeof App !== 'undefined' && App.renderAccountUI) App.renderAccountUI(); } catch (_) { }
    try { if (typeof App !== 'undefined' && App.view === 'home' && App.renderHome) App.renderHome(); } catch (_) { }
  }
  async function adopt(cloud, background) {
    let cloudUser = null;
    const pending = cloud.init().then(u => ({ u })).catch(e => ({ e }));
    try {
      // Boot already spent up to 6s on the probe. Do not also wait out a 15s session refresh
      // or the boot step falls through to a memory-only guest.
      const raced = background ? await pending : await Promise.race([pending, new Promise(res => setTimeout(() => res({ slow: true }), 1500))]);
      if (raced.slow) {
        pending.then(done => {
          if (done.e || !done.u || !window.ChessMasterReady) return;
          if (gameBusy()) { resyncOnline(); return; }
          if (typeof App !== 'undefined' && App.applyAccount) App.applyAccount('home');
        }).catch(() => { });
      } else if (raced.e && (raced.e.cloudType || raced.e.unreachable)) throw raced.e;
      else cloudUser = raced.u || null;
    } catch (e) { if (e && (e.cloudType || e.unreachable)) throw e; cloudUser = null; }
    state.api = cloud.api; state.cloud = cloud; state.cloudReady = true; window.__cmCloudApi = cloud.api;
    if (state.timer) { clearTimeout(state.timer); state.timer = null; }
    const deviceUser = state.kind === 'local' ? active.currentUser() : null;
    if (background && deviceUser) {
      window.__cmCloudBanner = 'cloudKeepLocal';
      console.info('[cloud] reachable; keeping on-device account @' + deviceUser.username);
      paintCloudBanner();
      return cloudUser;
    }
    active = cloud; state.kind = 'supabase'; window.__cmCloudBanner = null; paintCloudBanner();
    if (background && cloudUser && window.ChessMasterReady && typeof App !== 'undefined') {
      if (gameBusy()) await resyncOnline();
      else {
        try { await App.applyAccount('home'); } catch (_) { showSignedIn(); }
      }
    } else if (cloudUser) showSignedIn();
    if (gameBusy()) await resyncOnline();
    return cloudUser;
  }
  function schedule(delay) { if (state.timer) clearTimeout(state.timer); state.timer = setTimeout(() => { state.timer = null; cycle(); }, delay); }
  function nextDelay() { const gaps = [5000, 15000, 30000]; const d = state.step < gaps.length ? gaps[state.step] : 60000; state.step++; return d; }
  async function cycle() {
    if (state.probing || !state.cloud) return;
    if (state.kind === 'supabase' && !window.__cmCloudBanner && !state.needRefresh) return;
    state.probing = true;
    state.needRefresh = false;
    try {
      const r = await state.cloud.api.probeOnce();
      note(null, r.ms);
      if (state.kind === 'supabase') {
        try { await state.cloud.init(); } catch (err) { if (!(err && (err.unreachable || err.cloudType))) state.cloud.restoreCached(); }
        window.__cmCloudBanner = null;
        paintCloudBanner();
        showSignedIn();
        await resyncOnline();
      } else await adopt(state.cloud, true);
    } catch (e) {
      note(e);
      if (!(e && e.cloudType === 'hidden')) schedule(nextDelay());
    } finally { state.probing = false; }
  }
  window.__cmCloudRetry = () => { state.step = 0; state.needRefresh = true; if (state.timer) { clearTimeout(state.timer); state.timer = null; } cycle(); };
  window.__cmCloudBlip = (e) => {
    if (state.kind !== 'supabase' || !(e && (e.unreachable || e.cloudType))) return;
    if (typeof document !== 'undefined' && document.hidden) { state.paused = true; return; }
    note(e);
    schedule(800);
  };
  function onHidden() {
    state.hidden = true;
    state.paused = true;
    if (state.timer) { clearTimeout(state.timer); state.timer = null; }
    if (state.cloud && state.cloud.api && state.cloud.api.bumpProbes) state.cloud.api.bumpProbes();
  }
  function onVisible() {
    state.hidden = false;
    const paused = state.paused;
    state.paused = false;
    state.step = 0;
    if (paused || window.__cmCloudBanner) { state.needRefresh = true; cycle(); }
    else if (state.kind === 'supabase' && state.cloud && active.currentUser()) {
      state.cloud.init().then(() => { showSignedIn(); return resyncOnline(); }).catch(() => { state.needRefresh = true; cycle(); });
    }
  }
  window.__cmCloudOnHidden = onHidden;
  window.__cmCloudOnVisible = onVisible;
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => { if (document.hidden) onHidden(); else onVisible(); });
    window.addEventListener('pagehide', onHidden);
    window.addEventListener('pageshow', onVisible);
  }
  const router = assertBackend({
    get kind() { return state.kind; },
    get api() { return state.api || (active && active.api) || null; },
    get capabilities() { return active.capabilities; },
    async init() {
      const cfg = cloudCfg();
      if (!cfg.url || !cfg.key) { window.__cmCloudBanner = 'unconfigured'; state.kind = 'local'; paintCloudBanner(); return active.init(); }
      const localUser = await active.init();
      const cloud = makeCloudBackend(active, cfg);
      state.cloud = cloud; state.api = cloud.api;
      const cached = cloud.restoreCached();
      if (cached) {
        active = cloud; state.kind = 'supabase'; state.cloudReady = true; window.__cmCloudApi = cloud.api;
        window.__cmCloudBanner = null; paintCloudBanner();
        state.needRefresh = true;
        cycle();
        return cached;
      }
      try {
        const r = await cloud.api.probeOnce();
        note(null, r.ms);
        await adopt(cloud, false);
        return active.currentUser();
      } catch (e) {
        note(e);
        cycle();
        return localUser;
      }
    },
    currentUser: forward('currentUser'),
    listAccounts: forward('listAccounts'),
    signUp: forward('signUp'),
    logIn: forward('logIn'),
    async logOut() {
      const r = await active.logOut();
      if (state.cloudReady && state.kind === 'local' && state.cloud) {
        active = state.cloud; state.kind = 'supabase'; window.__cmCloudBanner = null; window.__cmCloudApi = state.cloud.api; paintCloudBanner();
      }
      return r;
    },
    getUserData: forward('getUserData'),
    saveUserData: forward('saveUserData'),
    listGames: forward('listGames'),
    saveGame: forward('saveGame'),
    updateProfile: forward('updateProfile'),
    changePassword: forward('changePassword'),
    deleteAccount: forward('deleteAccount'),
    exportAccount: forward('exportAccount'),
    parseExport: forward('parseExport'),
    importAccount: forward('importAccount'),
    importGuest: forward('importGuest'),
    guestHasProgress: forward('guestHasProgress'),
    validateUsername: forward('validateUsername'),
    validatePassword: forward('validatePassword'),
    onSessionLost(cb) { if (active.onSessionLost) active.onSessionLost(cb); }
  });
  Backend = router;
  return router;
}
installBackendRouter();

/* ---- 03e_glicko.js ---- */
/* Glicko-2 (Mark Glickman). Ratings start at 1500 with RD 350.
   A player is provisional while RD is 110 or higher, and the UI shows "?" instead of a number.
   http://www.glicko.net/glicko/glicko2.pdf */
const Glicko2 = {
  TAU: 0.5,
  SCALE: 173.7178,
  update(player, results) {
    const mu = (player.rating - 1500) / this.SCALE;
    const phi = player.rd / this.SCALE;
    const sigma = player.vol == null ? 0.06 : player.vol;
    if (!results || !results.length) {
      const phiStar = Math.sqrt(phi * phi + sigma * sigma);
      const rd = Math.min(350, phiStar * this.SCALE);
      return { rating: player.rating, rd, vol: sigma };
    }
    const g = ph => 1 / Math.sqrt(1 + 3 * ph * ph / (Math.PI * Math.PI));
    const E = (m, mj, phj) => 1 / (1 + Math.exp(-g(phj) * (m - mj)));
    let invV = 0, dSum = 0;
    for (const r of results) {
      const mj = (r.rating - 1500) / this.SCALE;
      const phj = r.rd / this.SCALE;
      const gg = g(phj);
      const ee = E(mu, mj, phj);
      invV += gg * gg * ee * (1 - ee);
      dSum += gg * (r.score - ee);
    }
    const v = 1 / invV;
    const delta = v * dSum;
    const a = Math.log(sigma * sigma);
    const tau2 = this.TAU * this.TAU;
    const f = x => {
      const ex = Math.exp(x);
      const num = ex * (delta * delta - phi * phi - v - ex);
      const den = 2 * Math.pow(phi * phi + v + ex, 2);
      return num / den - (x - a) / tau2;
    };
    let A = a;
    let B;
    if (delta * delta > phi * phi + v) B = Math.log(delta * delta - phi * phi - v);
    else {
      let k = 1;
      while (f(a - k * this.TAU) < 0) k += 1;
      B = a - k * this.TAU;
    }
    let fA = f(A), fB = f(B);
    for (let i = 0; i < 80 && Math.abs(B - A) > 1e-6; i++) {
      const C = A + (A - B) * fA / (fB - fA);
      const fC = f(C);
      if (fC * fB <= 0) { A = B; fA = fB; }
      else fA = fA / 2;
      B = C; fB = fC;
    }
    const vol = Math.exp(A / 2);
    const phiStar = Math.sqrt(phi * phi + vol * vol);
    const phiP = 1 / Math.sqrt(1 / (phiStar * phiStar) + 1 / v);
    const muP = mu + phiP * phiP * dSum;
    return { rating: this.SCALE * muP + 1500, rd: this.SCALE * phiP, vol };
  },
  provisional(row) { return !row || row.rd == null || row.rd >= 110; },
  show(row) { return this.provisional(row) ? '?' : String(Math.round(row.rating)); }
};
if (typeof globalThis !== 'undefined') globalThis.Glicko2 = Glicko2;

/* ---- 04_rules.js ---- */
/* ============================ 5. RULES / GAME STATE (chess.js 0.10.3 wrapper) ============================ */
const Rules = {
  /** Validate a FEN fully: chess.js syntax check + exactly one king each + side not to move not in check. */
  validateFen(fen) {
    if (typeof fen !== 'string') return { ok: false, error: 'not a string' };
    fen = fen.trim().replace(/\s+/g, ' ');
    const parts = fen.split(' ');
    if (parts.length === 4) fen += ' 0 1';
    else if (parts.length === 5) fen += ' 1';
    const v = new Chess().validate_fen(fen);
    if (!v.valid) return { ok: false, error: v.error };
    const place = fen.split(' ')[0];
    const wk = (place.match(/K/g) || []).length, bk = (place.match(/k/g) || []).length;
    if (wk !== 1 || bk !== 1) return { ok: false, error: 'each side needs exactly one king' };
    if (/[pP]/.test(place.split('/')[0]) || /[pP]/.test(place.split('/')[7])) return { ok: false, error: 'pawn on first/last rank' };
    const c = new Chess(fen);
    // side NOT to move must not be in check
    const flipped = fen.split(' '); flipped[1] = flipped[1] === 'w' ? 'b' : 'w'; flipped[3] = '-';
    const c2 = new Chess(); if (c2.load(flipped.join(' ')) && c2.in_check()) return { ok: false, error: 'side not to move is in check' };
    return { ok: true, fen: c.fen() };
  },
  /** Can `color` still deliver mate with its remaining material? (used for flag-fall rule) */
  canMate(fen, color) {
    const place = fen.split(' ')[0];
    let n = 0, b = 0, other = 0;
    for (const ch of place) {
      if (!/[a-zA-Z]/.test(ch)) continue;
      const isW = ch === ch.toUpperCase(); if ((color === 'w') !== isW) continue;
      const p = ch.toLowerCase();
      if (p === 'k') continue; if (p === 'n') n++; else if (p === 'b') b++; else other++;
    }
    if (other > 0) return true;           // any pawn / rook / queen
    if (n + b >= 2) return true;          // two minors can (in principle) mate
    return false;                         // bare king or a single minor piece
  },
  materialDiff(fen) {
    let w = 0, bl = 0;
    for (const ch of fen.split(' ')[0]) { const p = ch.toLowerCase(); if (PIECE_VALUE[p] === undefined) continue; if (ch === p) bl += PIECE_VALUE[p]; else w += PIECE_VALUE[p]; }
    return w - bl;
  },
  uci(m) { return m.from + m.to + (m.promotion || ''); },
  parseUci(u) { return u && u.length >= 4 ? { from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || undefined } : null; }
};

/** GameState: a start position + list of plies, with a live chess.js instance at the tip. */
class GameState {
  constructor(fen) { this.reset(fen); }
  reset(fen = CFG.START_FEN) {
    const v = Rules.validateFen(fen);
    if (!v.ok) throw new Error('Invalid FEN: ' + v.error);
    this.chess = new Chess(v.fen);
    this.startFen = this.chess.fen();
    this.plies = [];
    this.headers = {};
    return this;
  }
  get length() { return this.plies.length; }
  get fen() { return this.chess.fen(); }
  get turn() { return this.chess.turn(); }
  fenAt(ply) { return ply <= 0 ? this.startFen : this.plies[Math.min(ply, this.plies.length) - 1].fenAfter; }
  turnAt(ply) { return this.fenAt(ply).split(' ')[1]; }
  legalFrom(sq) { return this.chess.moves({ square: sq, verbose: true }); }
  allLegal() { return this.chess.moves({ verbose: true }); }
  isPromotion(from, to) { return this.legalFrom(from).some(m => m.to === to && m.promotion); }
  /** Play a move {from,to,promotion} or SAN/UCI string; returns ply record or null if illegal. */
  move(input, extra) {
    let mvIn = input;
    if (typeof input === 'string') mvIn = /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(input) ? Rules.parseUci(input) : input;
    if (mvIn && typeof mvIn === 'object' && !mvIn.promotion) {
      // default-free promotion: caller must specify; but tolerate missing piece by refusing
      if (this.isPromotion(mvIn.from, mvIn.to)) return null;
    }
    const fenBefore = this.chess.fen();
    const m = this.chess.move(mvIn, typeof mvIn === 'string' ? { sloppy: true } : undefined);
    if (!m) return null;
    const ply = {
      san: m.san, from: m.from, to: m.to, promotion: m.promotion, color: m.color, piece: m.piece, captured: m.captured, flags: m.flags,
      uci: Rules.uci(m), fenBefore, fenAfter: this.chess.fen(), check: this.chess.in_check(), ...(extra || {})
    };
    this.plies.push(ply);
    return ply;
  }
  undo() { if (!this.plies.length) return null; this.chess.undo(); return this.plies.pop(); }
  /** Truncate history to `ply` plies (used when moving from a reviewed position in analysis). */
  truncate(ply) { while (this.plies.length > ply) this.undo(); }
  status() {
    const c = this.chess;
    if (c.in_checkmate()) { const w = c.turn() === 'w' ? 'b' : 'w'; return { over: true, winner: w, result: w === 'w' ? '1-0' : '0-1', reason: 'checkmate' }; }
    if (c.in_stalemate()) return { over: true, winner: null, result: '1/2-1/2', reason: 'stalemate' };
    if (c.insufficient_material()) return { over: true, winner: null, result: '1/2-1/2', reason: 'insufficient' };
    if (c.in_threefold_repetition()) return { over: true, winner: null, result: '1/2-1/2', reason: 'threefold' };
    if (c.in_draw()) return { over: true, winner: null, result: '1/2-1/2', reason: 'fifty' };
    return { over: false };
  }
  pgn(headers = {}, result = '*') {
    const c = new Chess(this.startFen);
    const H = Object.assign({ Event: 'ChessMaster Pro game', Site: 'ChessMaster Pro', Date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'), Round: '-', White: 'White', Black: 'Black', Result: result }, this.headers, headers);
    if (this.startFen !== CFG.START_FEN) { H.SetUp = '1'; H.FEN = this.startFen; }
    const args = []; for (const k in H) args.push(k, String(H[k]));
    c.header(...args);
    for (const p of this.plies) c.move({ from: p.from, to: p.to, promotion: p.promotion });
    let s = c.pgn({ max_width: 80, newline_char: '\n' });
    if (!/(1-0|0-1|1\/2-1\/2|\*)\s*$/.test(s)) s += ' ' + H.Result;
    return s;
  }
  /** Replace this game with a parsed PGN. Returns true on success. */
  loadPgn(text) {
    const probe = new Chess();
    const clean = String(text).replace(/\r/g, '').replace(/\{[^}]*\}/g, ' ').replace(/\$\d+/g, ' ').trim();
    if (!clean) return false;
    let ok = probe.load_pgn(clean, { sloppy: true });
    if (!ok) { // tolerate move lists without headers / odd spacing
      ok = probe.load_pgn(clean.replace(/\s+/g, ' '), { sloppy: true });
      if (!ok) return false;
    }
    const hdr = probe.header();
    const hist = probe.history({ verbose: true });
    if (!hist.length && !hdr.FEN) return false;
    const start = hdr.FEN || CFG.START_FEN;
    this.reset(start);
    for (const m of hist) if (!this.move({ from: m.from, to: m.to, promotion: m.promotion })) return false;
    this.headers = {}; for (const k of ['Event', 'Site', 'Date', 'White', 'Black', 'WhiteElo', 'BlackElo', 'TimeControl']) if (hdr[k]) this.headers[k] = hdr[k];
    this.importedResult = hdr.Result;
    return true;
  }
  clone() { const g = new GameState(this.startFen); for (const p of this.plies) g.move({ from: p.from, to: p.to, promotion: p.promotion }); g.headers = { ...this.headers }; return g; }
}

/* Opponent-geometry helper for premoves: squares a piece could reach on an empty board (+ captures). */
function premoveDests(fen, sq, color) {
  const board = new Chess(fen);
  const p = board.get(sq); if (!p || p.color !== color) return [];
  const f = FILES.indexOf(sq[0]), r = +sq[1], out = new Set();
  const add = (ff, rr) => { if (ff >= 0 && ff < 8 && rr >= 1 && rr <= 8) out.add(FILES[ff] + rr); };
  const ray = dirs => dirs.forEach(([df, dr]) => { for (let i = 1; i < 8; i++) add(f + df * i, r + dr * i); });
  switch (p.type) {
    case 'p': { const d = color === 'w' ? 1 : -1; add(f, r + d); if ((color === 'w' && r === 2) || (color === 'b' && r === 7)) add(f, r + 2 * d); add(f - 1, r + d); add(f + 1, r + d); break; }
    case 'n': [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]].forEach(([a, b]) => add(f + a, r + b)); break;
    case 'b': ray([[1, 1], [1, -1], [-1, 1], [-1, -1]]); break;
    case 'r': ray([[1, 0], [-1, 0], [0, 1], [0, -1]]); break;
    case 'q': ray([[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]); break;
    case 'k': for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) add(f + a, r + b);
      { const home = color === 'w' ? 'e1' : 'e8'; const cast = fen.split(' ')[2]; if (sq === home) { if (cast.includes(color === 'w' ? 'K' : 'k')) add(6, r); if (cast.includes(color === 'w' ? 'Q' : 'q')) add(2, r); } }
      break;
  }
  // can't premove onto own king (never capturable)
  return [...out].filter(s => { const q = board.get(s); return !(q && q.color === color && q.type === 'k'); });
}

/* ---- 05_board.js ---- */
/* ============================ 6. BOARD UI (render, drag & drop, click-move, premove, arrows, promotion) ============================ */
const PieceArt = {
  urls: {},
  init() {
    for (const set in PIECE_SVGS) { this.urls[set] = {}; for (const k in PIECE_SVGS[set]) this.urls[set][k] = "url('data:image/svg+xml;charset=utf-8," + encodeURIComponent(PIECE_SVGS[set][k]).replace(/'/g, '%27') + "')"; }
  },
  url(code, set) { return (this.urls[set || Store.data.settings.pieces] || this.urls.modern)[code]; } // code e.g. 'wK'
};
const pieceCode = p => p.color + p.type.toUpperCase();

class BoardView {
  constructor(el, hooks) {
    this.el = el; this.hooks = hooks;
    this.orientation = 'w';
    this.fen = CFG.START_FEN;
    this.lastMove = null; this.checkSq = null; this.premove = null; this.badge = null;
    this.sysArrows = [];            // engine / hint arrows (not cleared by left click)
    this.marks = {}; this.arrows = []; // user drawings
    this.sel = null; this.dests = []; this.destMode = 'legal';
    this.drag = null; this.rdraw = null; this.promo = null; this.hoverSq = null;
    this.build();
    this.bind();
  }
  build() {
    this.el.innerHTML = `<div class="layer squares"></div><div class="layer hls"></div><div class="layer pieces"></div>
      <svg class="layer arrows" viewBox="0 0 8 8" preserveAspectRatio="none"></svg><div class="layer promo-layer hidden"></div>`;
    this.$sq = this.el.querySelector('.squares'); this.$hl = this.el.querySelector('.hls');
    this.$pc = this.el.querySelector('.pieces'); this.$ar = this.el.querySelector('.arrows'); this.$promo = this.el.querySelector('.promo-layer');
    this.renderSquares();
  }
  /* ---- geometry ---- */
  xy(sq) { const f = FILES.indexOf(sq[0]), r = +sq[1] - 1; return this.orientation === 'w' ? [f, 7 - r] : [7 - f, r]; }
  sqAt(clientX, clientY) {
    const rc = this.el.getBoundingClientRect();
    const x = Math.floor((clientX - rc.left) / rc.width * 8), y = Math.floor((clientY - rc.top) / rc.height * 8);
    if (x < 0 || x > 7 || y < 0 || y > 7) return null;
    return this.orientation === 'w' ? FILES[x] + (8 - y) : FILES[7 - x] + (y + 1);
  }
  pos(sq) { const [x, y] = this.xy(sq); return `left:${x * 12.5}%;top:${y * 12.5}%`; }
  renderSquares() {
    const coords = Store.data.settings.coords; let h = '';
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const sq = this.orientation === 'w' ? FILES[x] + (8 - y) : FILES[7 - x] + (y + 1);
      const light = (x + y) % 2 === 0;
      let c = '';
      if (coords) { if (x === 0) c += `<span class="coord rk">${sq[1]}</span>`; if (y === 7) c += `<span class="coord fl">${sq[0]}</span>`; }
      h += `<div class="sq ${light ? 'l' : 'd'}" data-sq="${sq}">${c}</div>`;
    }
    this.$sq.innerHTML = h;
  }
  setOrientation(o) { if (o !== this.orientation) { this.orientation = o; this.renderSquares(); this.renderPieces(); this.renderOverlays(); } }
  /* ---- state ---- */
  setPosition(fen, { lastMove = null, animate = null, check = null } = {}) {
    const prevFen = this.fen; this.fen = fen; this.lastMove = lastMove; this.checkSq = check;
    this.cancelPromotion(true);
    if (this.drag) this.endDrag();
    this.sel = null; this.dests = [];
    this.renderPieces(Store.data.settings.anim && animate && prevFen !== fen ? animate : null);
    this.renderOverlays();
  }
  pieceMap(fen) {
    const m = {}; const rows = fen.split(' ')[0].split('/');
    for (let r = 0; r < 8; r++) { let f = 0; for (const ch of rows[r]) { if (/\d/.test(ch)) f += +ch; else { m[FILES[f] + (8 - r)] = (ch === ch.toUpperCase() ? 'w' : 'b') + ch.toUpperCase(); f++; } } }
    return m;
  }
  renderPieces(anim) {
    const map = this.pieceMap(this.fen); const set = Store.data.settings.pieces;
    let h = '';
    const moving = {};
    if (anim) { // animate the moved piece (and castling rook) from their origin squares
      moving[anim.to] = anim.from;
      if (anim.flags && anim.flags.includes('k')) { const r = anim.to[1]; moving['f' + r] = 'h' + r; }
      if (anim.flags && anim.flags.includes('q')) { const r = anim.to[1]; moving['d' + r] = 'a' + r; }
    }
    for (const sq in map) {
      const from = moving[sq] || sq; const [x, y] = this.xy(from);
      h += `<div class="pc" data-sq="${sq}" style="background-image:${PieceArt.url(map[sq], set)};transform:translate(${x * 100}%,${y * 100}%)"></div>`;
    }
    this.$pc.innerHTML = h;
    if (anim) {
      this.el.style.setProperty('--anim-ms', CFG.ANIM_MS + 'ms');
      void this.$pc.offsetWidth; // force reflow so the transition runs
      for (const sq in moving) {
        const el = this.$pc.querySelector(`.pc[data-sq="${sq}"]`); if (!el) continue;
        const [x, y] = this.xy(sq); el.classList.add('anim'); el.style.transform = `translate(${x * 100}%,${y * 100}%)`;
      }
    }
  }
  renderOverlays() {
    const s = Store.data.settings; let h = '';
    if (this.lastMove) { h += `<div class="hl last" style="${this.pos(this.lastMove.from)}"></div><div class="hl last" style="${this.pos(this.lastMove.to)}"></div>`; }
    for (const sq in this.marks) h += `<div class="hl mark" style="${this.pos(sq)};background:${this.marks[sq]}"></div>`;
    if (this.premove) { h += `<div class="hl pre" style="${this.pos(this.premove.from)}"></div><div class="hl pre" style="${this.pos(this.premove.to)}"></div>`; }
    if (this.checkSq) h += `<div class="hl check" style="${this.pos(this.checkSq)}"></div>`;
    if (this.sel) h += `<div class="hl ${this.destMode === 'premove' ? 'pre' : 'sel'}" style="${this.pos(this.sel)}"></div>`;
    if (this.sel && s.legal) {
      const map = this.pieceMap(this.fen);
      for (const d of this.dests) { const occ = map[d.to] || d.ep; h += `<div class="hl ${occ ? 'ring' : 'dot'}" style="${this.pos(d.to)}"></div>`; }
    }
    if (this.drag && this.drag.active && this.hoverSq) h += `<div class="hl hover" style="${this.pos(this.hoverSq)}"></div>`;
    if (this.badge) h += `<div class="hl badge" style="${this.pos(this.badge.sq)}">${badgeSVG(this.badge.cls)}</div>`;
    this.$hl.innerHTML = h;
    this.renderArrows();
    this.el.classList.toggle('can-grab', !!this.hooks.movableColor());
  }
  arrowSVG(a, preview) {
    const [x1, y1] = this.xy(a.from), [x2, y2] = this.xy(a.to);
    const cx1 = x1 + .5, cy1 = y1 + .5, cx2 = x2 + .5, cy2 = y2 + .5;
    const dx = cx2 - cx1, dy = cy2 - cy1;
    const knight = (Math.abs(dx) === 1 && Math.abs(dy) === 2) || (Math.abs(dx) === 2 && Math.abs(dy) === 1);
    const w = 0.17, head = 0.42, hw = 0.38, op = preview ? 0.55 : (a.opacity || 0.82);
    let pts;
    if (knight) {
      const mx = Math.abs(dx) === 2 ? cx2 : cx1, my = Math.abs(dx) === 2 ? cy1 : cy2; // long leg first
      const ex = cx2 - Math.sign(cx2 - mx) * head, ey = cy2 - Math.sign(cy2 - my) * head;
      const leg1 = `M${cx1},${cy1} L${mx},${my} L${ex},${ey}`;
      const ang = Math.atan2(cy2 - my, cx2 - mx);
      return `<g opacity="${op}"><path d="${leg1}" fill="none" stroke="${a.color}" stroke-width="${w}" stroke-linejoin="miter"/>${this.headPath(cx2, cy2, ang, head, hw, a.color)}</g>`;
    }
    const len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
    const sx = cx1 + ux * 0.0, sy = cy1 + uy * 0.0, ex = cx2 - ux * head, ey = cy2 - uy * head;
    pts = `<line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="${a.color}" stroke-width="${w}"/>`;
    return `<g opacity="${op}">${pts}${this.headPath(cx2, cy2, Math.atan2(uy, ux), head, hw, a.color)}</g>`;
  }
  headPath(x, y, ang, head, hw, col) {
    const bx = x - Math.cos(ang) * head, by = y - Math.sin(ang) * head;
    const px = -Math.sin(ang) * hw / 2, py = Math.cos(ang) * hw / 2;
    return `<polygon points="${x},${y} ${bx + px},${by + py} ${bx - px},${by - py}" fill="${col}"/>`;
  }
  renderArrows() {
    let h = '';
    for (const a of this.sysArrows) h += this.arrowSVG(a);
    for (const a of this.arrows) h += this.arrowSVG(a);
    if (this.rdraw && this.rdraw.to && this.rdraw.to !== this.rdraw.from) h += this.arrowSVG({ from: this.rdraw.from, to: this.rdraw.to, color: this.rdraw.color }, true);
    this.$ar.innerHTML = h;
  }
  setSysArrows(list) { this.sysArrows = list || []; this.renderArrows(); }
  setBadge(b) { this.badge = b; this.renderOverlays(); }
  setPremove(p) { this.premove = p; this.renderOverlays(); }
  clearDrawings() { if (Object.keys(this.marks).length || this.arrows.length) { this.marks = {}; this.arrows = []; this.renderOverlays(); } }
  deselect() { this.sel = null; this.dests = []; this.renderOverlays(); }
  /* ---- selection ---- */
  trySelect(sq) {
    const map = this.pieceMap(this.fen); const code = map[sq]; if (!code) return false;
    const color = code[0];
    if (this.hooks.movableColor() === color || this.hooks.movableColor() === 'both' && color === this.fen.split(' ')[1]) {
      const d = this.hooks.legalDests(sq); this.sel = sq; this.dests = d; this.destMode = 'legal'; this.renderOverlays(); return true;
    }
    if (Store.data.settings.premove && this.hooks.premoveColor() === color) {
      this.sel = sq; this.dests = premoveDests(this.fen, sq, color).map(to => ({ to })); this.destMode = 'premove'; this.renderOverlays(); return true;
    }
    return false;
  }
  attempt(from, to) {
    if (this.destMode === 'premove') {
      const promo = (this.pieceMap(this.fen)[from] || '')[1] === 'P' && (to[1] === '8' || to[1] === '1');
      this.hooks.onPremove({ from, to, promotion: promo ? 'q' : undefined });
      this.deselect(); return true;
    }
    if (!this.dests.some(d => d.to === to)) return false;
    const isPromo = this.dests.some(d => d.to === to && d.promotion);
    if (isPromo) {
      if (Store.data.settings.autoQueen) { this.hooks.onMove({ from, to, promotion: 'q' }); return true; }
      this.openPromotion(from, to); return true;
    }
    this.hooks.onMove({ from, to });
    return true;
  }
  /* ---- promotion chooser ---- */
  openPromotion(from, to) {
    const color = this.pieceMap(this.fen)[from][0];
    const [x, y] = this.xy(to); const up = y !== 0; // promoting at the bottom edge => stack upwards
    const pieces = ['Q', 'N', 'R', 'B'];
    // show the moved pawn on its target square while choosing
    const pcEl = this.$pc.querySelector(`.pc[data-sq="${from}"]`); if (pcEl) pcEl.style.visibility = 'hidden';
    this.promo = { from, to };
    this.$promo.innerHTML = `<div class="promo-back" data-act="cancel"></div>
      <div class="promo-box ${up ? 'up' : ''}" style="left:${x * 12.5}%;${up ? 'bottom:0' : 'top:0'}">
        ${pieces.map(p => `<div class="promo-opt" data-promo="${p.toLowerCase()}" style="background-image:${PieceArt.url(color + p)}" title="${p}"></div>`).join('')}
        <div class="promo-cancel" data-act="cancel">✕</div></div>`;
    this.$promo.classList.remove('hidden');
    this.hooks.onPromotionOpen && this.hooks.onPromotionOpen();
  }
  cancelPromotion(silent) {
    if (!this.promo) return;
    this.promo = null; this.$promo.classList.add('hidden'); this.$promo.innerHTML = '';
    if (!silent) { this.renderPieces(); this.deselect(); }
  }
  pickPromotion(piece) {
    if (!this.promo) return;
    const { from, to } = this.promo; this.promo = null; this.$promo.classList.add('hidden'); this.$promo.innerHTML = '';
    this.sel = null; this.dests = [];
    this.hooks.onMove({ from, to, promotion: piece });
  }
  /* ---- pointer interaction ---- */
  bind() {
    const el = this.el;
    el.addEventListener('contextmenu', e => e.preventDefault());
    this.$promo.addEventListener('pointerdown', e => {
      e.stopPropagation(); e.preventDefault();
      const opt = e.target.closest('[data-promo]'); if (opt) { this.pickPromotion(opt.dataset.promo); return; }
      if (e.target.closest('[data-act="cancel"]')) this.cancelPromotion(false);
    });
    el.addEventListener('pointerdown', e => this.onDown(e));
    el.addEventListener('pointermove', e => this.onMove(e));
    el.addEventListener('pointerup', e => this.onUp(e));
    el.addEventListener('pointercancel', () => { if (this.drag) { this.endDrag(); this.renderPieces(); this.renderOverlays(); } this.rdraw = null; this.renderArrows(); });
    el.addEventListener('lostpointercapture', () => { if (this.drag && this.drag.active) { this.endDrag(); this.renderPieces(); this.renderOverlays(); } });
  }
  drawColor(e) { return e.shiftKey ? '#e2463a' : e.ctrlKey || e.metaKey ? '#5fae3c' : e.altKey ? '#f2c12e' : '#f08a24'; }
  onDown(e) {
    if (this.promo) return;
    const sq = this.sqAt(e.clientX, e.clientY); if (!sq) return;
    if (e.button === 2) {
      e.preventDefault();
      if (this.premove || (this.sel && this.destMode === 'premove')) { this.hooks.onPremove(null); this.deselect(); this.rdraw = null; return; }
      this.rdraw = { from: sq, to: sq, color: this.drawColor(e) };
      try { el_capture(this.el, e.pointerId); } catch (_) { }
      return;
    }
    if (e.button !== 0) return;
    this.clearDrawings();
    if (this.hooks.beforeInteract && this.hooks.beforeInteract() === false) return;
    // click-to-move onto a destination of the currently selected piece
    if (this.sel && sq !== this.sel && this.dests.some(d => d.to === sq)) { this.attempt(this.sel, sq); return; }
    const wasSelected = this.sel === sq;
    if (this.trySelect(sq)) {
      this.drag = { sq, startX: e.clientX, startY: e.clientY, active: false, pointerId: e.pointerId, wasSelected };
      try { this.el.setPointerCapture(e.pointerId); } catch (_) { }
      e.preventDefault();
    } else if (this.sel) { this.deselect(); }
  }
  onMove(e) {
    if (this.rdraw) { const sq = this.sqAt(e.clientX, e.clientY); if (sq && sq !== this.rdraw.to) { this.rdraw.to = sq; this.renderArrows(); } return; }
    const d = this.drag; if (!d) return;
    if (!d.active) {
      if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < 4) return;
      d.active = true;
      const rc = this.el.getBoundingClientRect(); const size = rc.width / 8;
      const code = this.pieceMap(this.fen)[d.sq];
      const g = document.createElement('div'); g.className = 'drag-ghost';
      g.style.width = g.style.height = size + 'px'; g.style.backgroundImage = PieceArt.url(code);
      document.body.appendChild(g); d.ghost = g; d.size = size;
      const orig = this.$pc.querySelector(`.pc[data-sq="${d.sq}"]`); if (orig) orig.classList.add('ghosted');
      this.el.classList.add('grabbing');
    }
    d.ghost.style.transform = `translate(${e.clientX - d.size / 2}px,${e.clientY - d.size / 2}px)`;
    const hs = this.sqAt(e.clientX, e.clientY);
    if (hs !== this.hoverSq) { this.hoverSq = hs; this.renderOverlays(); }
  }
  onUp(e) {
    if (this.rdraw && e.button === 2) {
      const r = this.rdraw; this.rdraw = null;
      const to = this.sqAt(e.clientX, e.clientY) || r.to;
      if (to === r.from) { if (this.marks[to] === r.color) delete this.marks[to]; else this.marks[to] = r.color; }
      else { const i = this.arrows.findIndex(a => a.from === r.from && a.to === to); if (i >= 0 && this.arrows[i].color === r.color) this.arrows.splice(i, 1); else { if (i >= 0) this.arrows.splice(i, 1); this.arrows.push({ from: r.from, to, color: r.color }); } }
      this.renderOverlays(); return;
    }
    const d = this.drag; if (!d) return;
    const drop = this.sqAt(e.clientX, e.clientY);
    const wasActive = d.active;
    this.endDrag();
    if (wasActive) {
      if (drop && drop !== d.sq && this.attempt(d.sq, drop)) return;
      this.renderPieces(); this.renderOverlays();
      if (drop && drop !== d.sq) { this.deselect(); }
      return;
    }
    // simple click: clicking an already-selected piece toggles it off
    if (d.wasSelected && drop === d.sq) this.deselect();
  }
  endDrag() {
    const d = this.drag; if (!d) return;
    if (d.ghost) d.ghost.remove();
    const orig = this.$pc.querySelector('.pc.ghosted'); if (orig) orig.classList.remove('ghosted');
    this.el.classList.remove('grabbing'); this.hoverSq = null;
    try { this.el.releasePointerCapture(d.pointerId); } catch (_) { }
    this.drag = null;
  }
}
function el_capture(el, id) { if (el.setPointerCapture) el.setPointerCapture(id); }

/* ---- 06_engine.js ---- */
/* ============================ 7. ENGINE (Stockfish in a Blob-URL Web Worker, built-in fallback in a worker or time-sliced on the main thread) ============================ */
/* Built-in fallback engine. Speaks a UCI subset (uci/isready/position/go/stop/setoption) through `scope`:
   inside a Worker scope = self; on the main thread scope = an in-page shim. The search is a generator that
   yields every few milliseconds, so on the main thread it runs in small setTimeout slices and the UI never freezes. */
function builtinEngineWorkerMain(scope) {
  const postMessage = s => scope.postMessage(s);
  const SLICE_MS = scope.sliceMs || 40;
  let sliceEnd = 0, running = null;
  const PV = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  const PST = {
    p: [0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,10,10,20,30,30,20,10,10,5,5,10,25,25,10,5,5,0,0,0,20,20,0,0,0,5,-5,-10,0,0,-10,-5,5,5,10,10,-20,-20,10,10,5,0,0,0,0,0,0,0,0],
    n: [-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,0,0,0,-20,-40,-30,0,10,15,15,10,0,-30,-30,5,15,20,20,15,5,-30,-30,0,15,20,20,15,0,-30,-30,5,10,15,15,10,5,-30,-40,-20,0,5,5,0,-20,-40,-50,-40,-30,-30,-30,-30,-40,-50],
    b: [-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,10,10,5,0,-10,-10,5,5,10,10,5,5,-10,-10,0,10,10,10,10,0,-10,-10,10,10,10,10,10,10,-10,-10,5,0,0,0,0,5,-10,-20,-10,-10,-10,-10,-10,-10,-20],
    r: [0,0,0,0,0,0,0,0,5,10,10,10,10,10,10,5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,0,5,5,0,0,0],
    q: [-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20],
    k: [-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,20,20,0,0,0,0,20,20,20,30,10,0,0,10,30,20],
    ke: [-50,-30,-20,-20,-20,-20,-30,-50,-30,-10,0,0,0,0,-10,-30,-20,0,15,20,20,15,0,-20,-20,0,20,25,25,20,0,-20,-20,0,20,25,25,20,0,-20,-20,0,15,20,20,15,0,-20,-30,-10,0,0,0,0,-10,-30,-50,-30,-20,-20,-20,-20,-30,-50]
  };
  const F = 'abcdefgh';
  let B, turn, castle, ep, half, deadline, nodes, stopFlag, skill = 20;
  const alg = i => F[i & 7] + (8 - (i >> 3)), idx = a => (8 - +a[1]) * 8 + F.indexOf(a[0]);
  function load(fen) {
    const [pl, t, c, e, h] = fen.split(' '); B = new Array(64).fill(null); let i = 0;
    for (const ch of pl) { if (ch === '/') continue; if (/\d/.test(ch)) i += +ch; else { B[i++] = (ch === ch.toUpperCase() ? 'w' : 'b') + ch.toLowerCase(); } }
    turn = t; castle = c === '-' ? '' : c; ep = e && e !== '-' ? idx(e) : -1; half = +h || 0;
  }
  function attacked(sq, by) {
    const r = sq >> 3, c = sq & 7, pd = by === 'w' ? 1 : -1;
    for (const dc of [-1, 1]) { const rr = r + pd, cc = c + dc; if (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && B[rr * 8 + cc] === by + 'p') return true; }
    for (const [a, b] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) { const rr = r + a, cc = c + b; if (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && B[rr * 8 + cc] === by + 'n') return true; }
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const rr = r + a, cc = c + b; if (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && B[rr * 8 + cc] === by + 'k') return true; }
    for (const [a, b, s] of [[-1,0,'rq'],[1,0,'rq'],[0,-1,'rq'],[0,1,'rq'],[-1,-1,'bq'],[-1,1,'bq'],[1,-1,'bq'],[1,1,'bq']]) {
      let rr = r + a, cc = c + b;
      while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) { const p = B[rr * 8 + cc]; if (p) { if (p[0] === by && s.includes(p[1])) return true; break; } rr += a; cc += b; }
    }
    return false;
  }
  const king = col => B.indexOf(col + 'k');
  function gen(col) {
    const ms = [], opp = col === 'w' ? 'b' : 'w';
    for (let i = 0; i < 64; i++) {
      const p = B[i]; if (!p || p[0] !== col) continue; const t = p[1], r = i >> 3, c = i & 7;
      if (t === 'p') {
        const d = col === 'w' ? -1 : 1, sr = col === 'w' ? 6 : 1, pr = col === 'w' ? 0 : 7, f1 = i + d * 8;
        if (r + d >= 0 && r + d < 8 && !B[f1]) { if (r + d === pr) for (const q of 'qrbn') ms.push({ f: i, t: f1, pr: q }); else { ms.push({ f: i, t: f1 }); if (r === sr && !B[f1 + d * 8]) ms.push({ f: i, t: f1 + d * 8, dbl: 1 }); } }
        for (const dc of [-1, 1]) { const cc = c + dc, rr = r + d; if (cc < 0 || cc > 7 || rr < 0 || rr > 7) continue; const tt = rr * 8 + cc;
          if (B[tt] && B[tt][0] === opp) { if (rr === pr) for (const q of 'qrbn') ms.push({ f: i, t: tt, pr: q, cap: B[tt] }); else ms.push({ f: i, t: tt, cap: B[tt] }); }
          else if (tt === ep) ms.push({ f: i, t: tt, ep: 1, cap: opp + 'p' }); }
      } else if (t === 'n' || t === 'k') {
        const ds = t === 'n' ? [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]] : [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
        for (const [a, b] of ds) { const rr = r + a, cc = c + b; if (rr < 0 || rr > 7 || cc < 0 || cc > 7) continue; const tt = rr * 8 + cc; if (!B[tt] || B[tt][0] === opp) ms.push({ f: i, t: tt, cap: B[tt] }); }
        if (t === 'k' && !attacked(i, opp)) {
          if (col === 'w' && i === 60) { if (castle.includes('K') && B[63] === 'wr' && !B[61] && !B[62] && !attacked(61, 'b') && !attacked(62, 'b')) ms.push({ f: 60, t: 62, cs: 'K' }); if (castle.includes('Q') && B[56] === 'wr' && !B[57] && !B[58] && !B[59] && !attacked(59, 'b') && !attacked(58, 'b')) ms.push({ f: 60, t: 58, cs: 'Q' }); }
          if (col === 'b' && i === 4) { if (castle.includes('k') && B[7] === 'br' && !B[5] && !B[6] && !attacked(5, 'w') && !attacked(6, 'w')) ms.push({ f: 4, t: 6, cs: 'k' }); if (castle.includes('q') && B[0] === 'br' && !B[1] && !B[2] && !B[3] && !attacked(3, 'w') && !attacked(2, 'w')) ms.push({ f: 4, t: 2, cs: 'q' }); }
        }
      } else {
        const ds = t === 'r' ? [[-1,0],[1,0],[0,-1],[0,1]] : t === 'b' ? [[-1,-1],[-1,1],[1,-1],[1,1]] : [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]];
        for (const [a, b] of ds) { let rr = r + a, cc = c + b; while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) { const tt = rr * 8 + cc; if (!B[tt]) ms.push({ f: i, t: tt }); else { if (B[tt][0] === opp) ms.push({ f: i, t: tt, cap: B[tt] }); break; } rr += a; cc += b; } }
      }
    }
    return ms;
  }
  function make(m) {
    const st = { cap: B[m.t], castle, ep, half, mv: B[m.f], turn }; const p = B[m.f], col = p[0];
    B[m.t] = m.pr ? col + m.pr : p; B[m.f] = null;
    if (m.ep) { const cs = col === 'w' ? m.t + 8 : m.t - 8; st.epc = B[cs]; B[cs] = null; }
    if (m.cs === 'K') { B[61] = 'wr'; B[63] = null; } else if (m.cs === 'Q') { B[59] = 'wr'; B[56] = null; } else if (m.cs === 'k') { B[5] = 'br'; B[7] = null; } else if (m.cs === 'q') { B[3] = 'br'; B[0] = null; }
    for (const [s, rm] of [[60, /[KQ]/g], [4, /[kq]/g], [63, /K/g], [56, /Q/g], [7, /k/g], [0, /q/g]]) if (m.f === s || m.t === s) castle = castle.replace(rm, '');
    ep = m.dbl ? (col === 'w' ? m.t + 8 : m.t - 8) : -1; half = p[1] === 'p' || m.cap ? 0 : half + 1; turn = col === 'w' ? 'b' : 'w';
    return st;
  }
  function unmake(m, st) {
    B[m.f] = st.mv; B[m.t] = st.cap; castle = st.castle; ep = st.ep; half = st.half; turn = st.turn; const col = st.mv[0];
    if (m.ep) B[col === 'w' ? m.t + 8 : m.t - 8] = st.epc;
    if (m.cs === 'K') { B[63] = 'wr'; B[61] = null; } else if (m.cs === 'Q') { B[56] = 'wr'; B[59] = null; } else if (m.cs === 'k') { B[7] = 'br'; B[5] = null; } else if (m.cs === 'q') { B[0] = 'br'; B[3] = null; }
  }
  function legal(col) { const out = [], opp = col === 'w' ? 'b' : 'w'; for (const m of gen(col)) { const st = make(m); if (!attacked(king(col), opp)) out.push(m); unmake(m, st); } return out; }
  function evaluate() { // from side-to-move perspective
    let s = 0, np = 0; for (let i = 0; i < 64; i++) { const p = B[i]; if (p && p[1] !== 'p' && p[1] !== 'k') np += PV[p[1]]; }
    const end = np < 2600;
    for (let i = 0; i < 64; i++) { const p = B[i]; if (!p) continue; const ix = p[0] === 'w' ? i : (7 - (i >> 3)) * 8 + (i & 7); const tb = p[1] === 'k' && end ? PST.ke : PST[p[1]]; const v = PV[p[1]] + tb[ix]; s += p[0] === 'w' ? v : -v; }
    return turn === 'w' ? s : -s;
  }
  const order = ms => ms.sort((a, b) => ((b.cap ? 10 * PV[b.cap[1]] - PV[B[b.f][1]] / 10 : 0) + (b.pr === 'q' ? 800 : 0)) - ((a.cap ? 10 * PV[a.cap[1]] - PV[B[a.f][1]] / 10 : 0) + (a.pr === 'q' ? 800 : 0)));
  function timeUp() { return (++nodes & 1023) === 0 && Date.now() > deadline ? (stopFlag = true) : stopFlag; }
  const shouldYield = () => (nodes & 127) === 0 && Date.now() > sliceEnd;
  function qs(a, b, d) {
    const sp = evaluate(); if (d <= 0) return sp; if (sp >= b) return b; if (sp > a) a = sp;
    if (timeUp()) return a;
    const opp = turn === 'w' ? 'b' : 'w', col = turn;
    for (const m of order(gen(col).filter(x => x.cap))) { const st = make(m); if (attacked(king(col), opp)) { unmake(m, st); continue; } const v = -qs(-b, -a, d - 1); unmake(m, st); if (v >= b) return b; if (v > a) a = v; }
    return a;
  }
  function* search(d, a, b, ply) {
    if (timeUp()) return 0;
    if (shouldYield()) yield;
    if (half >= 100) return 0;
    const ms = legal(turn);
    if (!ms.length) return attacked(king(turn), turn === 'w' ? 'b' : 'w') ? -100000 + ply : 0;
    if (d <= 0) return qs(a, b, 4);
    order(ms);
    let best = -Infinity;
    for (const m of ms) { const st = make(m); const v = -(yield* search(d - 1, -b, -a, ply + 1)); unmake(m, st); if (stopFlag) return best === -Infinity ? 0 : best; if (v > best) best = v; if (v > a) a = v; if (a >= b) break; }
    return best;
  }
  function* go(maxDepth, movetime) {
    const ms = legal(turn); if (!ms.length) { postMessage('info depth 0 score ' + (attacked(king(turn), turn === 'w' ? 'b' : 'w') ? 'mate 0' : 'cp 0')); postMessage('bestmove (none)'); return; }
    deadline = Date.now() + movetime; nodes = 0; stopFlag = false;
    order(ms); let bestM = ms[0], bestV = 0;
    for (let d = 1; d <= maxDepth; d++) {
      let a = -Infinity, curBest = null, curV = -Infinity; const scored = [];
      for (const m of ms) { const st = make(m); const v = -(yield* search(d - 1, -Infinity, -a, 1)); unmake(m, st); if (stopFlag && d > 1) break; scored.push([m, v]); if (v > curV) { curV = v; curBest = m; } if (v > a) a = v; }
      if (stopFlag && d > 1) break;
      bestM = curBest; bestV = curV;
      // skill emulation: occasionally prefer a slightly worse move
      if (skill < 20 && scored.length > 1) { scored.sort((x, y) => y[1] - x[1]); const margin = (20 - skill) * 18; const pool = scored.filter(s => s[1] >= curV - margin); const pick = pool[Math.floor(Math.random() * pool.length)]; bestM = pick[0]; }
      ms.sort((x, y) => (x === curBest ? -1 : y === curBest ? 1 : 0));
      const u = alg(bestM.f) + alg(bestM.t) + (bestM.pr || '');
      const sc = Math.abs(bestV) > 90000 ? 'mate ' + (bestV > 0 ? Math.ceil((100000 - bestV) / 2) : -Math.ceil((100000 + bestV) / 2)) : 'cp ' + Math.round(bestV);
      postMessage(`info depth ${d} multipv 1 score ${sc} nodes ${nodes} pv ${u}`);
      if (Math.abs(bestV) > 90000 || Date.now() > deadline) break;
    }
    postMessage('bestmove ' + alg(bestM.f) + alg(bestM.t) + (bestM.pr || ''));
  }
  function runSliced(gen) {
    running = gen;
    const step = () => {
      if (running !== gen || scope.dead) return;
      sliceEnd = Date.now() + SLICE_MS; let r;
      try { r = gen.next(); } catch (err) { running = null; postMessage('bestmove (none)'); return; }
      if (r.done) { running = null; return; }
      setTimeout(step, 0);
    };
    step();
  }
  scope.onmessage = e => {
    const line = String(e.data).trim();
    if (line === 'uci') { postMessage('id name ChessMaster Builtin'); postMessage('option name Skill Level type spin default 20 min 0 max 20'); postMessage('uciok'); }
    else if (line === 'isready') postMessage('readyok');
    else if (line.startsWith('setoption name Skill Level value')) skill = +line.split(' ').pop();
    else if (line.startsWith('position fen ')) {
      const rest = line.slice(13); const mi = rest.indexOf(' moves ');
      load(mi >= 0 ? rest.slice(0, mi) : rest);
      if (mi >= 0) for (const u of rest.slice(mi + 7).split(' ')) { const m = legal(turn).find(x => alg(x.f) + alg(x.t) + (x.pr || '') === u); if (m) make(m); }
    } else if (line === 'position startpos') load('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
    else if (line.startsWith('go')) {
      const dm = line.match(/depth (\d+)/), tm = line.match(/movetime (\d+)/);
      if (running) return; // the host serialises jobs; never start two searches at once
      runSliced(go(dm ? Math.min(+dm[1], 6) : 6, tm ? +tm[1] : 1500));
    } else if (line === 'stop') stopFlag = true;
  };
}

function uciLines(data) {
  if (data == null) return [];
  if (typeof data === 'object') { if (typeof data.data === 'string') data = data.data; else if (typeof data.line === 'string') data = data.line; else return []; }
  return String(data).split(/\r?\n/).map(s => s.trim()).filter(Boolean);
}
class UciEngine {
  constructor(label) {
    this.label = label; this.worker = null; this.kind = 'none'; this.ready = false; this.options = new Set();
    this.queue = []; this.active = null; this.seq = 0; this.listeners = []; this.sentOpts = {};
    this.readyPromise = null; this.settled = null; this.pendingSwap = null; this.thread = null;
  }
  static workerFromSource(src) {
    if (typeof Worker !== 'function' || typeof Blob !== 'function' || !window.URL || !URL.createObjectURL) throw new Error('Web Workers unavailable');
    const url = URL.createObjectURL(new Blob([src], { type: 'application/javascript' }));
    let w; try { w = new Worker(url); } finally { setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) { } }, 30000); }
    return w;
  }
  /** The built-in engine on the main thread, behind a Worker-shaped shim (async message passing, time-sliced search). */
  static inlineBuiltin() {
    const host = {
      onmessage: null, onerror: null, dead: false,
      postMessage(cmd) { if (host.dead) return; setTimeout(() => { if (host.dead || !scope.onmessage) return; try { scope.onmessage({ data: cmd }); } catch (e) { if (host.onerror) host.onerror({ message: e.message }); } }, 0); },
      terminate() { host.dead = true; scope.dead = true; }
    };
    const scope = { sliceMs: 10, dead: false, onmessage: null, postMessage(line) { if (host.dead) return; setTimeout(() => { if (!host.dead && host.onmessage) host.onmessage({ data: line }); }, 0); } };
    builtinEngineWorkerMain(scope);
    return host;
  }
  static builtinWorkerSource() { return '(' + builtinEngineWorkerMain.toString() + ')(self);'; }
  static workerFromUrl(url) {
    if (typeof Worker !== 'function') throw new Error('Web Workers unavailable');
    return new Worker(url);
  }
  /**
   * Never blocks app start. Resolves with the engine kind as soon as one is usable:
   * Stockfish if it loads within CFG.ENGINE_FALLBACK_MS, otherwise the built-in engine (worker, or main thread if
   * Workers are blocked). Stockfish keeps loading in the background and is hot-swapped in when it arrives and the
   * engine is idle. `settled` resolves once the final engine is known (Stockfish or "all CDNs failed").
   */
  init() {
    if (this.readyPromise) return this.readyPromise;
    let resolveReady, resolveSettled;
    this.readyPromise = new Promise(r => { resolveReady = r; });
    this.settled = new Promise(r => { resolveSettled = r; });
    const announce = () => { resolveReady(this.kind); try { if (typeof App !== 'undefined' && App.onEngineKind) App.onEngineKind(); } catch (_) { } };
    let builtinStarted = false;
    const startBuiltin = async () => {
      if (builtinStarted || this.ready) return; builtinStarted = true;
      try { const b = await this.spawnBuiltin(); if (!this.ready) this.adopt(b.w, 'builtin', b.options, b.thread); else try { b.w.terminate(); } catch (_) { } }
      catch (err) { console.warn(`[engine:${this.label}] built-in engine failed to start`, err); }
      announce();
    };
    const fallbackTimer = setTimeout(startBuiltin, CFG.ENGINE_FALLBACK_MS);
    (async () => {
      const canWorker = typeof Worker === 'function';
      if (canWorker && CFG.STOCKFISH_WORKER) {
        try {
          const r = await this.spawn(() => UciEngine.workerFromUrl(CFG.STOCKFISH_WORKER), CFG.ENGINE_LOAD_TIMEOUT);
          clearTimeout(fallbackTimer);
          r.build = 'Stockfish 18 NNUE';
          if (this.ready) { this.pendingSwap = { w: r.w, kind: 'stockfish', options: r.options, thread: 'worker', build: r.build }; this.pump(); }
          else this.adopt(r.w, 'stockfish', r.options, 'worker', r.build);
          announce(); resolveSettled('stockfish'); return;
        } catch (err) { console.info(`[engine:${this.label}] self-hosted Stockfish unavailable (${err.message}); trying CDNs.`); }
      }
      if (canWorker && typeof Blob === 'function') {
        for (const url of CFG.CDN.stockfish) {
          try {
            const r = await this.spawn(() => UciEngine.workerFromSource(`try{importScripts(${JSON.stringify(url)});}catch(e){postMessage('__load_error__ '+e.message);}`), CFG.ENGINE_LOAD_TIMEOUT);
            clearTimeout(fallbackTimer);
            if (this.ready) { this.pendingSwap = { w: r.w, kind: 'stockfish', options: r.options, thread: 'worker', build: 'Stockfish 10' }; this.pump(); }
            else this.adopt(r.w, 'stockfish', r.options, 'worker', 'Stockfish 10');
            announce(); resolveSettled(this.kind); return;
          } catch (err) { console.info(`[engine:${this.label}] Stockfish from ${url} unavailable (${err.message}); trying next source.`); }
        }
      } else console.info(`[engine:${this.label}] Web Workers unavailable; using the built-in engine on the main thread.`);
      clearTimeout(fallbackTimer); await startBuiltin(); resolveSettled(this.kind);
    })();
    return this.readyPromise;
  }
  /** Built-in engine: a Blob worker if allowed, otherwise the time-sliced main-thread shim. */
  async spawnBuiltin() {
    try { const r = await this.spawn(() => UciEngine.workerFromSource(UciEngine.builtinWorkerSource()), 3000); r.thread = 'worker'; return r; }
    catch (err) { console.info(`[engine:${this.label}] built-in worker unavailable (${err.message}); running it on the main thread.`); }
    const r = await this.spawn(() => UciEngine.inlineBuiltin(), 3000); r.thread = 'main'; return r;
  }
  /** Start a UCI endpoint and complete the uci/isready handshake. Resolves {w, options}; never touches the live engine. */
  spawn(factory, timeout) {
    return new Promise((resolve, reject) => {
      let w; const options = new Set();
      try { w = factory(); } catch (e) { reject(e); return; }
      let done = false;
      const fail = msg => { if (done) return; done = true; clearTimeout(tm); try { w.terminate(); } catch (_) { } reject(new Error(msg)); };
      const tm = setTimeout(() => fail('timeout'), timeout);
      w.onerror = ev => { if (ev && ev.preventDefault) ev.preventDefault(); fail((ev && ev.message) || 'worker error'); };
      w.onmessage = ev => {
        if (done) return;
        for (const line of uciLines(ev.data)) {
          if (line.startsWith('__load_error__')) { fail(line); return; }
          if (line.startsWith('option name ')) { const m = line.match(/^option name (.+?) type /); if (m) options.add(m[1]); }
          if (line === 'uciok') w.postMessage('isready');
          if (line === 'readyok') { done = true; clearTimeout(tm); resolve({ w, options }); }
        }
      };
      try { w.postMessage('uci'); } catch (e) { fail(e.message); }
    });
  }
  /** Make `w` the live engine (only called while idle). */
  adopt(w, kind, options, thread, build) {
    const old = this.worker;
    this.worker = w; this.kind = kind; this.options = options; this.thread = thread || 'worker'; this.buildName = build || this.buildName || ''; this.sentOpts = {}; this.ready = true;
    w.onmessage = e => { if (this.worker === w) for (const line of uciLines(e.data)) this.onLine(line); };
    w.onerror = ev => { if (ev && ev.preventDefault) ev.preventDefault(); if (this.worker === w) this.crash(ev); };
    if (old && old !== w) { try { old.terminate(); } catch (_) { } }
    if (this.options.has('Hash')) w.postMessage('setoption name Hash value 16');
    if (old) console.info(`[engine:${this.label}] switched to ${kind}`);
    try { if (typeof App !== 'undefined' && App.onEngineKind) App.onEngineKind(); } catch (_) { }
    this.pump();
  }
  crash(ev) {
    console.warn(`[engine:${this.label}] engine crashed; switching to built-in engine`, ev && ev.message);
    try { this.worker && this.worker.terminate(); } catch (_) { }
    this.worker = null; this.ready = false; this.kind = 'none';
    const a = this.active; this.active = null; if (a) { clearTimeout(a.watchdog); clearTimeout(a.watchdog2); a.resolve({ cancelled: true, error: 'crash', lines: [] }); }
    this.readyPromise = this.spawnBuiltin().then(b => { this.adopt(b.w, 'builtin', b.options, b.thread); return this.kind; }).catch(() => { this.kind = 'none'; return 'none'; });
    try { if (typeof App !== 'undefined' && App.onEngineKind) App.onEngineKind(); } catch (_) { }
  }
  send(cmd) { if (this.worker) this.worker.postMessage(cmd); }
  setOpt(name, value) {
    if (!this.options.has(name)) return;
    if (this.sentOpts[name] === String(value)) return;
    this.sentOpts[name] = String(value); this.send(`setoption name ${name} value ${value}`);
  }
  /** Queue a search. Resolves {bestmove, lines[], cancelled}. Scores are from the side-to-move's point of view. */
  search(opts, onInfo) {
    return new Promise(resolve => {
      const job = { id: ++this.seq, opts, onInfo, resolve, lines: [], cancelled: false };
      if (opts.exclusive) { for (const q of this.queue) q.resolve({ cancelled: true, lines: [] }); this.queue = []; if (this.active) { this.active.cancelled = true; this.send('stop'); } }
      this.queue.push(job); this.pump();
    });
  }
  cancelAll() { for (const q of this.queue) q.resolve({ cancelled: true, lines: [] }); this.queue = []; if (this.active && !this.active.cancelled) { this.active.cancelled = true; this.send('stop'); } }
  get busy() { return !!this.active || this.queue.length > 0; }
  pump() {
    if (!this.active && this.pendingSwap) { const p = this.pendingSwap; this.pendingSwap = null; this.adopt(p.w, p.kind, p.options, p.thread, p.build); return; }
    if (this.active || !this.ready || !this.queue.length) return;
    const job = this.queue.shift(); this.active = job; const o = job.opts;
    this.setOpt('MultiPV', o.multipv || 1);
    this.setOpt('Skill Level', o.skill ?? 20);
    if (this.options.has('UCI_LimitStrength')) { const lim = !!o.elo && this.options.has('UCI_Elo'); this.setOpt('UCI_LimitStrength', lim); if (lim) this.setOpt('UCI_Elo', o.elo); }
    if (o.newGame) this.send('ucinewgame');
    this.send('position fen ' + o.fen);
    let go = 'go';
    if (o.depth) go += ' depth ' + o.depth;
    if (o.movetime) go += ' movetime ' + o.movetime;
    if (!o.depth && !o.movetime) go += ' movetime 1000';
    this.send(go);
    // watchdog: never wait forever for "bestmove"
    const limit = (o.movetime || 4000) + 8000;
    job.watchdog = setTimeout(() => { if (this.active === job) { this.send('stop'); job.watchdog2 = setTimeout(() => { if (this.active === job) { this.active = null; job.resolve({ cancelled: true, error: 'watchdog', lines: job.lines }); this.pump(); } }, 3000); } }, limit);
  }
  onLine(line) {
    const job = this.active;
    if (line.startsWith('info') && job && line.includes(' score ') && line.includes(' pv ')) {
      const mp = +((line.match(/ multipv (\d+)/) || [])[1] || 1);
      const sc = line.match(/ score (cp|mate) (-?\d+)/); const dp = +((line.match(/ depth (\d+)/) || [])[1] || 0);
      const pv = line.split(' pv ')[1].trim().split(' ');
      if (!sc) return;
      if (line.includes(' lowerbound') || line.includes(' upperbound')) return;
      const entry = { multipv: mp, depth: dp, score: { type: sc[1], value: +sc[2] }, pv };
      job.lines[mp - 1] = entry;
      if (!job.cancelled && job.onInfo) try { job.onInfo(entry, job.lines); } catch (e) { console.error(e); }
    } else if (line.startsWith('bestmove')) {
      if (!job) return;
      clearTimeout(job.watchdog); clearTimeout(job.watchdog2);
      this.active = null;
      const bm = line.split(' ')[1];
      job.resolve({ bestmove: bm && bm !== '(none)' ? bm : null, lines: job.lines.filter(Boolean), cancelled: job.cancelled });
      this.pump();
    }
  }
}
const Engines = { player: new UciEngine('player'), analyst: new UciEngine('analyst') };
/** Convert a side-to-move score to White's point of view; returns {type:'cp'|'mate', value}. */
function whitePOV(score, turn) { return { type: score.type, value: turn === 'w' ? score.value : -score.value }; }
function scoreToCp(s) { if (!s) return 0; if (s.type === 'mate') return s.value > 0 ? 100000 - s.value * 100 : s.value < 0 ? -100000 - s.value * 100 : 0; return s.value; }
function fmtScore(s) {
  if (!s) return '0.0';
  if (s.type === 'mate') return s.value === 0 ? '#' : (s.value > 0 ? 'M' : '-M') + Math.abs(s.value);
  const v = s.value / 100; return (v > 0 ? '+' : '') + v.toFixed(Math.abs(v) >= 10 ? 0 : 1);
}

/* ---- 07_clock.js ---- */
/* ============================ 8. CLOCK (monotonic, drift-free, increment, low-time, flag) ============================ */
class ChessClock {
  constructor({ onTick, onFlag, onLow } = {}) {
    this.onTick = onTick || (() => { }); this.onFlag = onFlag || (() => { }); this.onLow = onLow || (() => { });
    this.base = 0; this.inc = 0; this.ms = { w: 0, b: 0 }; this.running = null; this.since = 0; this.timer = null; this.flagged = null; this.lowFired = { w: false, b: false };
  }
  get unlimited() { return this.base === 0; }
  lowThreshold() { return Math.max(10000, Math.min(30000, this.base * 1000 * 0.1)); }
  setup(baseSec, incSec) { this.stop(); this.base = baseSec; this.inc = incSec; this.ms = { w: baseSec * 1000, b: baseSec * 1000 }; this.flagged = null; this.lowFired = { w: false, b: false }; this.onTick(); }
  remaining(c) { if (this.running === c) return Math.max(0, this.ms[c] - (performance.now() - this.since)); return this.ms[c]; }
  start(c) {
    if (this.unlimited || this.flagged) return;
    this.commit(); this.running = c; this.since = performance.now();
    if (!this.timer) this.timer = setInterval(() => this.tick(), 100);
    this.onTick();
  }
  commit() { if (this.running) { this.ms[this.running] = Math.max(0, this.ms[this.running] - (performance.now() - this.since)); this.since = performance.now(); } }
  /** Called right after `mover` completes a move: bank elapsed time, add increment, start opponent. */
  punch(mover, startOpponent = true) {
    if (this.unlimited || this.flagged) return;
    if (this.running === mover) { this.commit(); this.ms[mover] += this.inc * 1000; }
    if (this.ms[mover] >= this.lowThreshold()) this.lowFired[mover] = false;
    this.running = null;
    if (startOpponent) this.start(mover === 'w' ? 'b' : 'w'); else this.onTick();
  }
  stop() { this.commit(); this.running = null; if (this.timer) { clearInterval(this.timer); this.timer = null; } this.onTick(); }
  pause() { this.commit(); const r = this.running; this.running = null; if (this.timer) { clearInterval(this.timer); this.timer = null; } return r; }
  snapshot() { this.commit(); return { w: this.ms.w, b: this.ms.b }; }
  restore(s) { if (s) { this.ms = { w: s.w, b: s.b }; this.since = performance.now(); this.lowFired = { w: false, b: false }; } this.onTick(); }
  tick() {
    if (!this.running) return;
    const c = this.running, rem = this.remaining(c);
    if (rem <= 0) { this.ms[c] = 0; this.running = null; this.flagged = c; clearInterval(this.timer); this.timer = null; this.onTick(); this.onFlag(c); return; }
    if (!this.lowFired[c] && rem < this.lowThreshold() && this.base >= 60) { this.lowFired[c] = true; this.onLow(c); }
    this.onTick();
  }
  static fmt(ms, unlimited) {
    if (unlimited) return '∞';
    if (ms < 10000) { const s = Math.max(0, ms) / 1000; return `0:${s.toFixed(1).padStart(4, '0')}`; }
    const s = Math.ceil(ms / 1000); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
    return h ? `${h}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `${m}:${String(ss).padStart(2, '0')}`;
  }
}

/* ============================ 9. OPENINGS (ECO dictionary keyed by position hash) ============================ */
const Openings = {
  map: null,
  hash(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); },
  init() {
    this.map = new Map();
    for (const e of ECO_DATA.split(';')) {
      const a = e.indexOf(','), b = e.indexOf(',', a + 1), c = e.indexOf(',', b + 1);
      const h = e.slice(0, a), eco = e.slice(a + 1, b), fam = ECO_FAMILIES[parseInt(c < 0 ? e.slice(b + 1) : e.slice(b + 1, c), 36)];
      const rest = c < 0 ? '' : e.slice(c + 1);
      this.map.set(h, { eco, name: rest ? `${fam}: ${rest}` : fam });
    }
  },
  lookupFen(fen) { if (!this.map) this.init(); return this.map.get(this.hash(fen.split(' ').slice(0, 4).join(' '))) || null; },
  /** Most specific named opening reached at or before `ply`. */
  forGame(game, ply) {
    for (let i = Math.min(ply, game.length); i >= 1; i--) { const o = this.lookupFen(game.fenAt(i)); if (o) return o; }
    return null;
  },
  POPULAR: [
    ['Italian Game', 'e4 e5 Nf3 Nc6 Bc4'], ['Ruy Lopez', 'e4 e5 Nf3 Nc6 Bb5'], ['Sicilian Defense: Najdorf Variation', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6'],
    ['French Defense', 'e4 e6 d4 d5'], ['Caro-Kann Defense', 'e4 c6 d4 d5'], ["Queen's Gambit Declined", 'd4 d5 c4 e6'], ["Queen's Gambit Accepted", 'd4 d5 c4 dxc4'],
    ["King's Indian Defense", 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6'], ['Nimzo-Indian Defense', 'd4 Nf6 c4 e6 Nc3 Bb4'], ['London System', 'd4 d5 Bf4 Nf6 e3'],
    ['English Opening', 'c4 e5'], ['Scandinavian Defense', 'e4 d5 exd5 Qxd5'], ['Slav Defense', 'd4 d5 c4 c6'], ['Pirc Defense', 'e4 d6 d4 Nf6 Nc3 g6'],
    ['Scotch Game', 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4'], ["King's Gambit", 'e4 e5 f4'], ['Dutch Defense', 'd4 f5'], ['Grünfeld Defense', 'd4 Nf6 c4 g6 Nc3 d5']
  ]
};

/* ---- 08_review.js ---- */
/* ============================ 10. GAME REVIEW (win% model, move classification, accuracy) ============================ */
const Review = {
  /** Win probability (0..100) for White from a White-POV score (lichess-style logistic model). */
  winPct(s) {
    if (!s) return 50;
    if (s.type === 'mate') return s.value > 0 ? 100 : s.value < 0 ? 0 : 50;
    const cp = Math.max(-1000, Math.min(1000, s.value));
    return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
  },
  moveAccuracy(winLoss) { return Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * winLoss) - 3.1669)); },
  aggregate(accs) {
    if (!accs.length) return null;
    const mean = accs.reduce((a, b) => a + b, 0) / accs.length;
    const harm = accs.length / accs.reduce((a, b) => a + 1 / Math.max(1, b), 0);
    return Math.round(((mean + harm) / 2) * 10) / 10;
  },
  /** Did the mover leave material en prise in a way that loses >= 2 points if the opponent captures? */
  isSacrifice(ply) {
    if (ply.piece === 'k' || ply.promotion) return false;
    const c = new Chess(ply.fenAfter);
    const myVal = PIECE_VALUE[ply.piece], gained = ply.captured ? PIECE_VALUE[ply.captured] : 0;
    const takers = c.moves({ verbose: true }).filter(m => m.to === ply.to && m.captured);
    if (!takers.length) {
      // also count leaving another piece hanging (e.g. a discovered sac): any capture winning >= 3 net
      const caps = c.moves({ verbose: true }).filter(m => m.captured && PIECE_VALUE[m.captured] >= 3);
      for (const m of caps) { c.move(m); const re = c.moves({ verbose: true }).some(x => x.to === m.to && x.captured); c.undo(); if (!re && PIECE_VALUE[m.captured] >= 3 && m.piece !== 'k') return true; }
      return false;
    }
    if (myVal - gained < 2) return false;
    const low = takers.reduce((a, m) => Math.min(a, PIECE_VALUE[m.piece] || 0.5), 99);
    if (low + 1 < myVal) return true; // can be taken by a cheaper piece
    // equal attacker: is it defended?
    const t = takers[0]; c.move(t);
    const recapture = c.moves({ verbose: true }).some(x => x.to === ply.to && x.captured);
    return !recapture;
  },
  /** Win% loss bands (mover's win% before minus after). The top engine move, or a loss under 2, is Best.
      Excellent < 5, Good < 10, Inaccuracy < 20, Mistake < 30, otherwise Blunder.
      Brilliant: the engine's only top move, a real sacrifice, and the mover stays at least 45 win% (and was under 97).
      Great: the top move is at least 18 win% better than the second line (staying above 40), or it turns a position under 35 into one of at least 50.
      Missing a forced mate (mate score before, not the mating move, and not still mating) is always a Blunder. */
  classify(ply, before, after, idx, game) {
    const mover = ply.color;
    const wb = mover === 'w' ? this.winPct(before.score) : 100 - this.winPct(before.score);
    const wa = mover === 'w' ? this.winPct(after.score) : 100 - this.winPct(after.score);
    const loss = Math.max(0, wb - wa);
    const acc = this.moveAccuracy(loss);
    const legalCount = new Chess(ply.fenBefore).moves().length;
    if (legalCount === 1) return { cls: 'forced', loss, acc: 100 };
    if (idx < 20 && typeof Openings !== 'undefined' && Openings.lookupFen(ply.fenAfter) && loss < 10) return { cls: 'book', loss, acc: Math.max(acc, 90) };
    const mateFor = (s) => s && s.type === 'mate' && ((mover === 'w' && s.value > 0) || (mover === 'b' && s.value < 0));
    if (mateFor(before.score) && before.best && before.best !== ply.uci && !mateFor(after.score)) {
      const hard = Math.max(loss, 30);
      return { cls: 'blunder', loss: hard, acc: this.moveAccuracy(hard) };
    }
    if (after.terminal === 'mate') return { cls: 'best', loss: 0, acc: 100 };
    const isBest = before.best === ply.uci || loss < 2;
    let cls;
    if (isBest) {
      cls = 'best';
      const secondWin = before.second ? (mover === 'w' ? this.winPct(before.second) : 100 - this.winPct(before.second)) : null;
      if (wa >= 45 && wb < 97 && this.isSacrifice(ply) && before.best === ply.uci) cls = 'brilliant';
      else if (secondWin !== null && before.best === ply.uci && wb - secondWin >= 18 && wa >= 40) cls = 'great';
      else if (wb < 35 && wa >= 50 && before.best === ply.uci) cls = 'great';
    }
    else if (loss < 5) cls = 'excellent';
    else if (loss < 10) cls = 'good';
    else if (loss < 20) cls = 'inaccuracy';
    else if (loss < 30) cls = 'mistake';
    else cls = 'blunder';
    if (cls === 'blunder' && wa > 85) cls = 'inaccuracy';
    return { cls, loss, acc };
  },
  speedOf(name) { return name === 'deep' ? { depth: 14, movetime: 700, id: 'deep' } : { depth: 8, movetime: 220, id: 'fast' }; },
  cacheKey(game, speed) { return (speed || 'fast') + '|' + game.startFen + '|' + game.plies.map(p => p.uci).join(' '); },
  cacheGet(key) {
    try {
      const all = JSON.parse(SafeStorage.getItem('chessmaster_review_v1') || '{}');
      return all[key] || null;
    } catch (_) { return null; }
  },
  cacheSet(key, review) {
    try {
      const all = JSON.parse(SafeStorage.getItem('chessmaster_review_v1') || '{}');
      const slim = { evals: review.evals.map(e => ({ score: e.score, best: e.best, second: e.second, terminal: e.terminal, pv: (e.pv || []).slice(0, 6) })), moves: review.moves, accuracy: review.accuracy, counts: review.counts, fenKey: review.fenKey, speed: review.speed };
      all[key] = slim;
      const keys = Object.keys(all);
      while (keys.length > 12) delete all[keys.shift()];
      SafeStorage.setItem('chessmaster_review_v1', JSON.stringify(all));
    } catch (_) { }
  },
  /** Run engine over every position; reports progress; returns review object or null if cancelled. */
  async run(game, { onProgress, token, speed } = {}) {
    const pace = this.speedOf(speed);
    const n = game.length; const evals = new Array(n + 1);
    await Engines.analyst.init();
    Engines.analyst.cancelAll();
    for (let i = 0; i <= n; i++) {
      if (token && token.cancelled) return null;
      const fen = game.fenAt(i); const c = new Chess(fen); const turn = c.turn();
      if (c.in_checkmate()) evals[i] = { score: { type: 'mate', value: turn === 'w' ? -1 : 1 }, best: null, second: null, terminal: 'mate' };
      else if (c.in_stalemate() || c.insufficient_material()) evals[i] = { score: { type: 'cp', value: 0 }, best: null, second: null, terminal: 'draw' };
      else {
        const r = await Engines.analyst.search({ fen, depth: pace.depth, movetime: pace.movetime, multipv: 2 });
        if (token && token.cancelled) return null;
        if (r.cancelled && !(r.lines && r.lines.length)) return null;
        const l1 = r.lines[0], l2 = r.lines[1];
        evals[i] = { score: l1 ? whitePOV(l1.score, turn) : { type: 'cp', value: 0 }, best: r.bestmove || (l1 && l1.pv[0]) || null, second: l2 ? whitePOV(l2.score, turn) : null, pv: l1 ? l1.pv : [] };
      }
      onProgress && onProgress((i + 1) / (n + 1), i, evals[i]);
    }
    const moves = [], acc = { w: [], b: [] }, counts = { w: {}, b: {} };
    for (let i = 1; i <= n; i++) {
      const ply = game.plies[i - 1];
      const res = this.classify(ply, evals[i - 1], evals[i], i - 1, game);
      moves.push({ ...res, best: evals[i - 1].best, bestSan: this.uciToSan(ply.fenBefore, evals[i - 1].best) });
      acc[ply.color].push(res.acc); counts[ply.color][res.cls] = (counts[ply.color][res.cls] || 0) + 1;
    }
    return { evals, moves, accuracy: { w: this.aggregate(acc.w), b: this.aggregate(acc.b) }, counts, speed: pace.id, fenKey: game.startFen + '|' + game.plies.map(p => p.uci).join(' ') };
  },
  uciToSan(fen, uci) { if (!uci) return null; try { const c = new Chess(fen); const m = c.move(Rules.parseUci(uci)); return m ? m.san : null; } catch (_) { return null; } }
};

/* ============================ 11. PUZZLES ============================
   The page ships 50 built-in puzzles. About 20,000 more live in data/puzzles/rNNNN.json
   and are fetched the first time the puzzles tab needs that rating band.
   Lichess semantics: moves[0] is the opponent's move and is played before the user moves. */
const PUZZLE_THEMES = ['mate1', 'mate2', 'mate3', 'fork', 'pin', 'skewer', 'discovered', 'hanging', 'endgame', 'sacrifice'];
function puzzlePopcount(bits) {
  if (!bits) return 0;
  let n = 0;
  try {
    const bin = atob(bits);
    for (let i = 0; i < bin.length; i++) { let x = bin.charCodeAt(i); while (x) { n += x & 1; x >>= 1; } }
  } catch (_) { return 0; }
  return n;
}
function puzzleBitOn(bits, index) {
  if (!bits || index < 0) return false;
  try {
    const bin = atob(bits);
    const byte = bin.charCodeAt(index >> 3);
    if (!byte) return false;
    return !!(byte & (1 << (index & 7)));
  } catch (_) { return false; }
}
function puzzleSetBit(index) {
  const total = (Puzzles.index && Puzzles.index.total) || (index + 1);
  const len = Math.ceil(Math.max(total, index + 1) / 8);
  const bytes = new Uint8Array(len);
  try {
    const bin = atob(Store.data.puzzle.bits || '');
    for (let i = 0; i < bin.length && i < len; i++) bytes[i] = bin.charCodeAt(i);
  } catch (_) { }
  bytes[index >> 3] |= 1 << (index & 7);
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  Store.data.puzzle.bits = btoa(s);
}
const Puzzles = {
  themes: PUZZLE_THEMES,
  index: null,
  bands: new Map(),
  failed: false,
  _indexP: null,
  assetV() {
    try {
      const s = document.querySelector('script[src*="bundle.js"]');
      const m = s && /[?&]v=([^&]+)/.exec(s.getAttribute('src') || '');
      return m ? m[1] : '';
    } catch (_) { return ''; }
  },
  url(file) {
    const v = this.assetV();
    return 'data/puzzles/' + file + (v ? ('?v=' + encodeURIComponent(v)) : '');
  },
  primary(mask) {
    for (let i = 0; i < PUZZLE_THEMES.length; i++) if (mask & (1 << i)) return PUZZLE_THEMES[i];
    return 'fork';
  },
  decode(row) {
    const mask = row[4] | 0;
    return { id: row[0], fen: row[1], moves: String(row[2]).split(' '), rating: row[3] | 0, mask, n: row[5] | 0, theme: this.primary(mask) };
  },
  async ensureIndex() {
    if (this.index || this.failed) return this.index;
    if (this._indexP) return this._indexP;
    this._indexP = (async () => {
      try {
        const res = await fetch(this.url('index.json'));
        if (!res.ok) throw new Error('HTTP ' + res.status);
        this.index = await res.json();
        return this.index;
      } catch (e) {
        console.info('[puzzles] using the built-in set (' + ((e && e.message) || 'unavailable') + ')');
        this.failed = true; this.index = null; return null;
      } finally { this._indexP = null; }
    })();
    return this._indexP;
  },
  async ensureBand(id) {
    if (this.bands.has(id)) return this.bands.get(id);
    const res = await fetch(this.url(id + '.json'));
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const raw = await res.json();
    const solved = new Set(Store.data.puzzle.solved || []);
    const list = raw.puzzles.map(row => this.decode(row));
    for (const p of list) if (solved.has(p.id) && !puzzleBitOn(Store.data.puzzle.bits, p.n)) puzzleSetBit(p.n);
    this.bands.set(id, list);
    return list;
  },
  isSolved(p) {
    if (!p) return false;
    if (Number.isInteger(p.n) && puzzleBitOn(Store.data.puzzle.bits, p.n)) return true;
    return (Store.data.puzzle.solved || []).includes(p.id);
  },
  markSolved(p) {
    if (!p) return;
    if (Number.isInteger(p.n)) puzzleSetBit(p.n);
    else if (!(Store.data.puzzle.solved || []).includes(p.id)) Store.data.puzzle.solved.push(p.id);
  },
  progress() {
    if (this.index && this.index.total) return { solved: puzzlePopcount(Store.data.puzzle.bits), total: this.index.total };
    return { solved: (Store.data.puzzle.solved || []).length, total: PUZZLES.length };
  },
  label() { const p = this.progress(); return p.solved + '/' + p.total; },
  pickBuiltin(theme, rating, excludeId) {
    const solved = new Set(Store.data.puzzle.solved || []);
    let pool = PUZZLES.filter(p => (theme === 'all' || p.theme === theme) && p.id !== excludeId);
    let fresh = pool.filter(p => !solved.has(p.id));
    if (!fresh.length) { fresh = pool; if (pool.length) { try { toast(t('pzDoneAll')); } catch (_) { } } }
    if (!fresh.length) return PUZZLES[0];
    fresh.sort((a, b) => Math.abs(a.rating - rating) - Math.abs(b.rating - rating));
    const top = fresh.slice(0, Math.min(4, fresh.length));
    return top[Math.floor(Math.random() * top.length)];
  },
  async collect(theme, rating, width, excludeId) {
    const bit = theme === 'all' ? 0 : (1 << PUZZLE_THEMES.indexOf(theme));
    if (theme !== 'all' && bit <= 0) return [];
    const bands = this.index.bands.filter(b => b.max >= rating - width && b.min <= rating + width);
    const out = [];
    for (const b of bands) {
      let list;
      try { list = await this.ensureBand(b.id); }
      catch (e) { this.failed = true; throw e; }
      for (const p of list) {
        if (p.id === excludeId) continue;
        if (Math.abs(p.rating - rating) > width) continue;
        if (bit && !(p.mask & bit)) continue;
        out.push(p);
      }
    }
    return out;
  },
  async pick(theme, rating, excludeId) {
    const idx = await this.ensureIndex();
    if (!idx) return this.pickBuiltin(theme, rating, excludeId);
    let fresh = [];
    for (let width = 150; width <= 900; width += 150) {
      let pool;
      try { pool = await this.collect(theme, rating, width, excludeId); }
      catch (_) { return this.pickBuiltin(theme, rating, excludeId); }
      fresh = pool.filter(p => !this.isSolved(p));
      if (fresh.length) break;
    }
    let pool = fresh;
    if (!pool.length) {
      try {
        const all = await this.collect(theme, rating, 2400, excludeId);
        if (all.length) { pool = all; try { toast(t('pzDoneAll')); } catch (_) { } }
      } catch (_) { return this.pickBuiltin(theme, rating, excludeId); }
    }
    if (!pool.length) return this.pickBuiltin(theme, rating, excludeId);
    pool.sort((a, b) => Math.abs(a.rating - rating) - Math.abs(b.rating - rating) || (a.id < b.id ? -1 : 1));
    const top = pool.slice(0, Math.min(8, pool.length));
    return top[Math.floor(Math.random() * top.length)];
  },
  /** The 50 built-in puzzles. The full set is checked by scripts/verify-puzzles.mjs. */
  verifyAll() {
    const bad = [];
    for (const p of PUZZLES) {
      const c = new Chess(p.fen); let ok = true;
      for (const u of p.moves) { if (!c.move(Rules.parseUci(u))) { ok = false; break; } }
      if (ok && (p.theme === 'mate1' || p.theme === 'mate2') && !c.in_checkmate()) ok = false;
      if (!ok) bad.push(p.id);
    }
    return bad;
  }
};

/* ---- 09_app.js ---- */
/* ============================ 12. APP CONTROLLER ============================ */
const $ = id => { const el = document.getElementById(id); if (!el) throw new Error('Missing DOM element #' + id); return el; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const other = c => (c === 'w' ? 'b' : 'w');
function toast(msg, ms = 2200) { const box = document.getElementById('toasts'); if (!box) return; const d = document.createElement('div'); d.className = 'toast'; d.dir = 'auto'; d.textContent = msg; box.appendChild(d); setTimeout(() => d.remove(), ms); }
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
const botAvatar = b => `<svg viewBox="0 0 40 40"><rect width="40" height="40" fill="${b.col}"/><circle cx="20" cy="40" r="17" fill="rgba(0,0,0,.18)"/><text x="20" y="22" text-anchor="middle" dominant-baseline="central" font-size="24" fill="#fff" font-family="serif">${b.glyph}</text></svg>`;
const AVATARS = ['♞', '♔', '♕', '♖', '♗', '🦁', '🦅', '⚡'];

const App = {
  view: 'home', evalGen: 0, evalTimer: null, lastEval: null, reviewToken: null, reviewing: false,
  P: null, A: null, Z: null, board: null, clock: null, confirmCb: null,

  /* ---------- boot ---------- */
  init() {
    if (!Store.data) Store.load(null, null); this.syncAccountIntoStore(); LANG = Store.data.settings.lang === 'en' ? 'en' : 'fa';
    PieceArt.init(); Openings.init(); hydrateIcons(); applyI18n();
    this.P = { game: new GameState(), viewPly: 0, orientation: 'w', mode: 'ai', userColor: 'w', bot: BOTS[2], tc: [600, 0], rated: false, started: false, over: false, result: null, premove: null, botGen: 0, thinking: false, review: null, clocks: [], drawPly: -99, customFen: false, hintArrow: null };
    this.A = { game: new GameState(), viewPly: 0, orientation: 'w', review: null };
    this.Z = { puzzle: null, game: new GameState(), viewPly: 0, orientation: 'w', step: 0, state: 'idle', failed: false, hintUsed: false, rated: true, gen: 0, hintLevel: 0 };
    this.clock = new ChessClock({ onTick: () => this.renderClocks(), onFlag: c => this.onFlag(c), onLow: c => this.onLowTime(c) });
    this.board = new BoardView($('board'), {
      movableColor: () => this.movableColor(), premoveColor: () => this.premoveColor(), legalDests: sq => this.legalDests(sq),
      onMove: mv => this.onBoardMove(mv), onPremove: pm => this.onPremove(pm), beforeInteract: () => this.beforeInteract()
    });
    this.applyTheme(); this.bindUI(); this.bindAccountUI(); this.renderSetup(); this.renderSettings(); this.updateSoundUI(); this.renderAccountUI();
    window.addEventListener('resize', () => this.layout());
    if (window.ResizeObserver) new ResizeObserver(() => this.layout()).observe(document.body);
    const startView = (location.hash || '').replace('#', '');
    this.show(['play', 'puzzles', 'analysis', 'profile'].includes(startView) ? startView : 'home');
    this.setEngineTag();
    Engines.player.init().then(() => this.setEngineTag());
    Engines.analyst.init().then(() => { this.setEngineTag(); this.scheduleEval(); });
  },
  setEngineTag() {
    const k = Engines.analyst.kind === 'none' && !Engines.analyst.ready ? (Engines.analyst.readyPromise ? 'loading' : 'none') : Engines.analyst.kind;
    const el = $('eng-tag'); el.className = 'eng-tag ' + (k === 'stockfish' ? 'ok' : k === 'builtin' ? 'fb' : '');
    const build = (Engines.player && Engines.player.buildName) || (Engines.analyst && Engines.analyst.buildName) || '';
    $('eng-tag-txt').textContent = k === 'stockfish' ? (build || t('engineSF')) : k === 'builtin' ? t('engineFB') : k === 'loading' ? t('engineLoading') : t('engineNone');
  },
  onEngineKind() { this.setEngineTag(); },

  /* ---------- context helpers ---------- */
  ctx() { return this.view === 'analysis' ? this.A : this.view === 'puzzles' ? this.Z : this.view === 'daily' ? this.D : this.P; },
  displayFen() { const c = this.ctx(); return c.game.fenAt(c.viewPly); },
  movableColor() {
    if (this.view === 'analysis') return 'both';
    if (this.view === 'puzzles') { const z = this.Z; return z.state === 'solving' ? z.orientation : null; }
    if (this.view === 'daily') { const d = this.D; return d && d.state === 'solving' ? d.orientation : null; }
    if (this.view !== 'play') return null;
    const P = this.P; if (!P.started || P.over) return null;
    if (P.mode === 'local') return 'both';
    return P.game.turn === P.userColor ? P.userColor : null;
  },
  premoveColor() { const P = this.P; if (this.view !== 'play' || !P.started || P.over || P.mode !== 'ai') return null; return P.game.turn !== P.userColor ? P.userColor : null; },
  legalDests(sq) {
    const c = new Chess(this.displayFen());
    return c.moves({ square: sq, verbose: true }).map(m => ({ to: m.to, promotion: !!m.promotion, ep: m.flags.includes('e') }));
  },
  beforeInteract() {
    const c = this.ctx();
    if ((this.view === 'play' || this.view === 'puzzles' || this.view === 'daily') && c.viewPly !== c.game.length) { this.goToPly(c.game.length); }
    return true;
  },
  onBoardMove(mv) {
    if (this.view === 'play') return this.playMove(mv, false);
    if (this.view === 'analysis') return this.analysisMove(mv);
    if (this.view === 'puzzles') return this.puzzleMove(mv);
    if (this.view === 'daily') return this.dailyMove(mv);
  },
  onPremove(pm) {
    const P = this.P; P.premove = pm; this.board.setPremove(pm);
    if (pm) Sound.play('premove');
  },

  /* ---------- navigation ---------- */
  show(view) {
    const prev = this.view; this.view = view;
    if (prev === 'puzzles' && view !== 'puzzles') this.Z.gen++;
    if (prev === 'daily' && view !== 'daily' && this.D) this.D.gen++;
    document.querySelectorAll('[data-nav]').forEach(b => b.classList.toggle('active', b.dataset.nav === view));
    $('view-home').classList.toggle('hidden', view !== 'home');
    $('view-profile').classList.toggle('hidden', view !== 'profile');
    const lb = $('view-leaderboard'); if (lb) lb.classList.toggle('hidden', view !== 'leaderboard');
    $('view-board').classList.toggle('hidden', this.isPage());
    try { history.replaceState(null, '', view === 'home' ? location.pathname + location.search : '#' + view); } catch (_) { }
    if (view === 'home') { this.renderHome(); if (typeof Daily !== 'undefined') Daily.paintHome(); return; }
    if (view === 'profile') { this.renderProfile(); if (typeof Daily !== 'undefined') Daily.paintProfile(); return; }
    if (view === 'leaderboard') { this.renderLeaderboard(); return; }
    $('panel-setup').classList.toggle('hidden', !(view === 'play' && !this.P.started));
    $('panel-game').classList.toggle('hidden', !(view === 'analysis' || (view === 'play' && this.P.started)));
    $('panel-puzzles').classList.toggle('hidden', view !== 'puzzles');
    const pd = $('panel-daily'); if (pd) pd.classList.toggle('hidden', view !== 'daily');
    $('btn-back-game').classList.add('hidden');
    if (view === 'puzzles' && (!this.Z.puzzle || this.Z.state === 'idle')) this.nextPuzzle();
    if (view === 'daily') this.openDaily();
    this.board.clearDrawings(); this.board.setSysArrows([]); this.board.setBadge(null);
    this.board.setPremove(view === 'play' ? this.P.premove : null);
    this.layout(); this.refresh(false);
  },
  /** Full re-render of the board area for the active context. */
  /** Non-board pages (home dashboard, profile). */
  isPage() { return this.view === 'home' || this.view === 'profile' || this.view === 'leaderboard'; },
  refresh(animate, lastPlyObj) {
    if (this.isPage()) return;
    const c = this.ctx();
    this.board.setOrientation(c.orientation);
    const fen = c.game.fenAt(c.viewPly);
    const ply = c.viewPly > 0 ? c.game.plies[c.viewPly - 1] : null;
    const chk = new Chess(fen); let check = null;
    if (chk.in_check()) { const turn = chk.turn(); for (const sq of chk.SQUARES) { const p = chk.get(sq); if (p && p.type === 'k' && p.color === turn) { check = sq; break; } } }
    this.board.setPosition(fen, { lastMove: ply ? { from: ply.from, to: ply.to } : null, animate: animate && ply ? ply : (animate && lastPlyObj) || null, check });
    if (this.view === 'play') this.board.setPremove(this.P.premove);
    this.renderBars(); this.renderCaptured(); this.renderClocks();
    if (this.view === 'puzzles') this.renderPuzzlePanel();
    else if (this.view === 'daily') this.renderDailyPanel();
    else { this.renderMoveList(); this.renderOpening(); this.renderGamePanel(); this.applyReviewOverlay(); }
    this.scheduleEval();
  },
  goToPly(p) {
    const c = this.ctx(); p = Math.max(0, Math.min(c.game.length, p));
    const forward = p === c.viewPly + 1;
    c.viewPly = p; this.board.clearDrawings(); this.board.setSysArrows([]); if (this.P) this.P.hintArrow = null;
    if (forward && p > 0) { const ply = c.game.plies[p - 1]; Sound.forMove(ply, ply.check, false); }
    this.refresh(forward);
  },
  step(d) { if (this.view === 'puzzles' || this.view === 'daily') return; this.goToPly(this.ctx().viewPly + d); },
  flip() { const c = this.ctx(); c.orientation = other(c.orientation); this.refresh(false); },

  /* ---------- layout / responsive board size ---------- */
  layout() {
    const vw = window.innerWidth, vh = window.innerHeight;
    const showEval = this.view !== 'puzzles' && this.view !== 'daily' && (Store.data.settings.evalBar || this.view === 'analysis');
    const evalW = showEval ? 30 : 0;
    $('evalbar').classList.toggle('hidden', !showEval);
    let size;
    if (vw <= 700) { const W = vw - 10 - evalW; const H = vh - 48 - 62 - 2 * 46 - 18; size = Math.min(W, Math.max(H, 280)); }
    else if (vw <= 1000) { const W = vw - 64 - 24 - evalW; const H = vh - 2 * 50 - 34; size = Math.min(W, Math.max(H, 320)); }
    else { const panel = vw <= 1180 ? 340 : 400; const W = vw - 208 - panel - 20 - 40 - evalW; const H = vh - 2 * 50 - 34; size = Math.min(W, H, 900); }
    size = Math.max(200, Math.floor(size / 8) * 8);
    document.documentElement.style.setProperty('--board-size', size + 'px');
    document.documentElement.style.setProperty('--eval-w', evalW + 'px');
  },

  /* ---------- player bars, captured, clocks ---------- */
  playerFor(color) {
    const v = this.view, P = this.P;
    if (v === 'play' && P.mode === 'ai') return color === P.userColor ? this.me() : { name: P.bot.name, rating: P.bot.elo + (P.bot.plus ? '+' : ''), av: botAvatar(P.bot) };
    if (v === 'play') return { name: color === 'w' ? t('player1') : t('player2'), rating: '', av: color === 'w' ? '♔' : '♚' };
    if (v === 'puzzles') return color === this.Z.orientation ? this.me('puzzles') : { name: LANG === 'fa' ? 'پازل' : 'Puzzle', rating: '', av: '🧩' };
    if (v === 'daily') return color === this.D.orientation ? this.me('puzzles') : { name: t('dailyTitle'), rating: this.D.puzzle ? this.D.puzzle.rating : '', av: icon('calendar') };
    const h = this.A.game.headers || {};
    return { name: (color === 'w' ? h.White : h.Black) || (color === 'w' ? t('sideWhite') : t('sideBlack')), rating: (color === 'w' ? h.WhiteElo : h.BlackElo) || '', av: color === 'w' ? '♔' : '♚' };
  },
  me(cat) { const c = cat || TIME_CATS(this.P.tc[0]); const r = Store.data.ratings[c === 'unlimited' ? 'rapid' : c]; return { name: this.myName(), rating: r ? r.elo : '', av: AVATARS[Store.data.avatar % AVATARS.length] }; },
  renderBars() {
    const c = this.ctx(); const top = other(c.orientation), bot = c.orientation;
    for (const [pre, col] of [['top', top], ['bot', bot]]) {
      const p = this.playerFor(col);
      $(pre + '-name').textContent = p.name; $(pre + '-rating').textContent = p.rating ? `(${p.rating})` : '';
      $(pre + '-av').innerHTML = p.av;
    }
    const thinking = this.view === 'play' && this.P.thinking && !this.P.over;
    $('thinking').classList.toggle('hidden', !thinking);
    // place the thinking dots on the bot's bar
    if (thinking) { const botBar = this.P.userColor === c.orientation ? 'top' : 'bot'; $(botBar + '-name').parentElement.appendChild($('thinking')); }
  },
  renderCaptured() {
    const c = this.ctx(); const fen = c.game.fenAt(c.viewPly);
    const start = { p: 8, n: 2, b: 2, r: 2, q: 1 }; const cnt = { w: { p: 0, n: 0, b: 0, r: 0, q: 0 }, b: { p: 0, n: 0, b: 0, r: 0, q: 0 } };
    for (const ch of fen.split(' ')[0]) { const p = ch.toLowerCase(); if (cnt.w[p] === undefined) continue; cnt[ch === p ? 'b' : 'w'][p]++; }
    const diff = Rules.materialDiff(fen);
    const html = (capturer) => { // pieces of the opposite color that are missing
      const victim = other(capturer); let h = ''; let first = true;
      for (const p of ['p', 'n', 'b', 'r', 'q']) {
        const missing = Math.max(0, start[p] - cnt[victim][p]); if (!missing) continue;
        for (let i = 0; i < missing; i++) { h += `<span class="cp${i === 0 && !first ? ' gap' : ''}" style="background-image:${PieceArt.url(victim + p.toUpperCase())}"></span>`; }
        first = false;
      }
      const adv = capturer === 'w' ? diff : -diff; if (adv > 0) h += `<span class="adv mono">+${adv}</span>`;
      return h;
    };
    $('top-cap').innerHTML = html(other(c.orientation)); $('bot-cap').innerHTML = html(c.orientation);
  },
  renderClocks() {
    const show = this.view === 'play' && this.P.started;
    const c = this.ctx(); const topC = other(c.orientation), botC = c.orientation;
    for (const [id, col] of [['top-clock', topC], ['bot-clock', botC]]) {
      const el = document.getElementById(id); if (!el) continue;
      const unl = this.clock.unlimited;
      el.classList.toggle('unlimited', !show || unl);
      if (!show) continue;
      const ms = this.clock.remaining(col);
      el.querySelector('span').textContent = ChessClock.fmt(ms, unl);
      el.classList.toggle('dark', col === 'b');
      const active = this.clock.running === col; el.classList.toggle('active', active);
      el.classList.toggle('low', !unl && ms < this.clock.lowThreshold() && this.clock.base >= 60 || (!unl && ms <= 0));
    }
  },

  /* ---------- eval bar + live engine ---------- */
  setEvalBar(score, label) {
    const fill = $('eval-fill'), bar = $('evalbar');
    bar.classList.toggle('flip', this.ctx().orientation === 'b');
    const pct = score === null ? 50 : Review.winPct(score);
    fill.style.height = Math.max(0, Math.min(100, pct)) + '%';
    const txt = label || (score ? fmtScore(score).replace('+', '') : '0.0');
    const whiteAhead = !score || scoreToCp(score) >= 0;
    // label sits at the advantaged side's end of the bar
    const whiteEnd = this.ctx().orientation === 'w' ? 'eval-bot' : 'eval-top';
    const blackEnd = whiteEnd === 'eval-bot' ? 'eval-top' : 'eval-bot';
    $(whiteEnd).textContent = whiteAhead ? txt.replace('-', '') : ''; $(blackEnd).textContent = whiteAhead ? '' : txt.replace('-', '');
    bar.dataset.score = score ? JSON.stringify(score) : '';
  },
  scheduleEval() {
    clearTimeout(this.evalTimer);
    this.evalTimer = setTimeout(() => this.runEval(), 40);
  },
  runEval() {
    if (this.isPage() || this.view === 'puzzles') return;
    const c = this.ctx(); const fen = c.game.fenAt(c.viewPly); const chess = new Chess(fen);
    const gen = ++this.evalGen;
    if (chess.in_checkmate()) { this.setEvalBar({ type: 'mate', value: chess.turn() === 'w' ? -1 : 1 }, chess.turn() === 'w' ? '0-1' : '1-0'); this.renderEngineLines(null, fen); return; }
    if (chess.in_draw() || chess.in_stalemate()) { this.setEvalBar({ type: 'cp', value: 0 }, '½'); this.renderEngineLines(null, fen); return; }
    if (c.review && c.review.evals[c.viewPly]) { const e = c.review.evals[c.viewPly]; this.setEvalBar(e.score); }
    if (this.reviewing) return;
    if (!Store.data.settings.evalBar && this.view !== 'analysis') return;
    if (!Engines.analyst.ready) return;
    const turn = chess.turn();
    if (this.lastEval && this.lastEval.fen === fen && this.lastEval.done) { this.setEvalBar(this.lastEval.score); this.renderEngineLines(this.lastEval.lines, fen); return; }
    Engines.analyst.search({ fen, depth: CFG.ANALYSIS_DEPTH, movetime: CFG.ANALYSIS_MOVETIME, multipv: this.view === 'analysis' ? 2 : 1, exclusive: true }, (entry, lines) => {
      if (gen !== this.evalGen) return;
      if (entry.multipv === 1) { const s = whitePOV(entry.score, turn); this.lastEval = { fen, score: s, depth: entry.depth, best: entry.pv[0], lines: lines.slice(), done: false }; if (!(c.review && c.review.evals[c.viewPly])) this.setEvalBar(s); }
      this.renderEngineLines(lines, fen);
    }).then(r => {
      if (gen !== this.evalGen || r.cancelled) return;
      if (r.lines && r.lines[0]) { this.lastEval = { fen, score: whitePOV(r.lines[0].score, turn), depth: r.lines[0].depth, best: r.bestmove, lines: r.lines, done: true }; this.renderEngineLines(r.lines, fen); }
    });
  },
  renderEngineLines(lines, fen) {
    const wrap = $('engine-lines-wrap'); wrap.classList.toggle('hidden', this.view !== 'analysis');
    if (this.view !== 'analysis') return;
    const el = $('engine-lines'); const turn = fen.split(' ')[1];
    if (!lines || !lines.length) { el.innerHTML = `<div class="eline" style="color:var(--dim)">${Engines.analyst.ready ? '—' : esc(t('engineLoading'))}</div>`; this.board.setSysArrows(this.reviewArrow()); return; }
    el.innerHTML = lines.filter(Boolean).slice(0, 2).map(l => {
      const s = whitePOV(l.score, turn); const pos = scoreToCp(s) >= 0;
      const c = new Chess(fen); const sans = [];
      for (const u of l.pv.slice(0, 10)) { const m = c.move(Rules.parseUci(u)); if (!m) break; sans.push(m.san); }
      return `<div class="eline"><span class="es mono ${pos ? 'pos' : 'neg'}">${fmtScore(s)}</span><span class="ep mono">${esc(sans.join(' '))}</span><span style="color:var(--dim);font-size:.7rem">d${l.depth}</span></div>`;
    }).join('');
    const arrows = this.reviewArrow();
    if ($('chk-bestarrow').checked && lines[0] && lines[0].pv[0]) { const u = lines[0].pv[0]; arrows.push({ from: u.slice(0, 2), to: u.slice(2, 4), color: '#4f8fd6', opacity: 0.75 }); }
    this.board.setSysArrows(arrows);
  },

  /* ---------- move list / opening / panel ---------- */
  renderMoveList() {
    const c = this.ctx(), g = c.game, el = $('movelist');
    if (!g.length) { el.innerHTML = `<div class="ml-empty">${esc(t('noMoves'))}</div>`; return; }
    const startTurn = g.startFen.split(' ')[1]; const startNo = +g.startFen.split(' ')[5] || 1;
    const cell = i => { // i = ply index (0-based)
      const p = g.plies[i]; if (!p) return '<span></span>';
      const cls = c.review && c.review.moves[i] ? c.review.moves[i].cls : null;
      const badge = cls && cls !== 'good' && cls !== 'book' && cls !== 'forced' ? badgeSVG(cls) : (cls === 'book' ? badgeSVG('book') : '');
      return `<span class="mv mono${c.viewPly === i + 1 ? ' cur' : ''}" data-ply="${i + 1}">${badge}${esc(p.san)}</span>`;
    };
    let h = '', i = 0, no = startNo;
    if (startTurn === 'b') { h += `<div class="mrow"><span class="mnum mono">${no}.</span><span class="mv mono" style="color:var(--dim)">…</span>${cell(0)}</div>`; i = 1; no++; }
    for (; i < g.length; i += 2, no++) h += `<div class="mrow"><span class="mnum mono">${no}.</span>${cell(i)}${cell(i + 1)}</div>`;
    el.innerHTML = h;
    const cur = el.querySelector('.mv.cur');
    if (cur) { const top = cur.offsetTop - el.offsetTop, bottom = top + cur.offsetHeight; if (top < el.scrollTop || bottom > el.scrollTop + el.clientHeight) el.scrollTop = top - el.clientHeight / 2; }
    else if (c.viewPly === g.length) el.scrollTop = el.scrollHeight;
  },
  renderOpening() {
    const c = this.ctx(); const o = Openings.forGame(c.game, c.viewPly);
    $('op-eco').textContent = o ? o.eco : '—'; $('op-name').textContent = o ? o.name : t('startPos');
    $('op-name').title = o ? o.name : '';
  },
  renderGamePanel() {
    const isPlay = this.view === 'play', P = this.P, c = this.ctx();
    $('play-actions').classList.toggle('hidden', !isPlay); $('an-actions').classList.toggle('hidden', isPlay); $('an-openings').classList.toggle('hidden', isPlay);
    $('chat').classList.toggle('hidden', !(isPlay && P.mode === 'ai'));
    let title;
    if (isPlay) {
      const tc = P.tc[0] ? `${P.tc[0] / 60 >= 1 ? P.tc[0] / 60 : P.tc[0] + 's'} | ${P.tc[1]}` : '∞';
      title = (P.mode === 'ai' ? `${t('vsAI')} · ${P.bot.name}` : t('passPlay')) + ` · ${tc}`;
      if (P.over && P.result) title += ` · ${P.result.result.replace('1/2-1/2', '½-½')}`;
    } else title = t('analysis');
    $('game-title').textContent = title;
    const live = isPlay && P.started && !P.over;
    $('act-takeback').disabled = !live || !P.game.length; $('act-hint').disabled = !live; $('act-draw').disabled = !live; $('act-resign').disabled = !live;
    $('act-review').disabled = this.reviewing || !c.game.length || (isPlay && !P.over);
    $('nav-first').disabled = $('nav-prev').disabled = c.viewPly === 0; $('nav-next').disabled = $('nav-last').disabled = c.viewPly === c.game.length;
    $('an-undo').disabled = isPlay || !c.game.length;
    this.renderReviewBox();
  },

  /* ---------- PLAY: setup ---------- */
  renderSetup() {
    const s = Store.data.setup;
    $('bot-grid').innerHTML = BOTS.map(b => `<button class="opt bot-card${s.bot === b.id ? ' sel' : ''}" data-bot="${b.id}"><span class="avatar">${botAvatar(b)}</span><span><span class="bn" style="display:block">${b.name}</span><span class="be mono">${b.elo}${b.plus ? '+' : ''}</span></span></button>`).join('');
    document.querySelectorAll('#mode-seg button').forEach(b => b.classList.toggle('active', b.dataset.mode === s.mode));
    $('ai-opts').classList.toggle('hidden', s.mode !== 'ai'); $('local-opts').classList.toggle('hidden', s.mode !== 'local'); $('rated-row').classList.toggle('hidden', s.mode !== 'ai');
    document.querySelectorAll('#color-grid .opt').forEach(b => b.classList.toggle('sel', b.dataset.color === s.color));
    document.querySelectorAll('[data-tc]').forEach(b => b.classList.toggle('sel', b.dataset.tc === s.tc));
    $('chk-rated').checked = s.rated; $('chk-autoflip').checked = s.autoFlip;
    $('chk-rated').disabled = s.tc === '0,0'; if (s.tc === '0,0') $('chk-rated').checked = false;
  },
  showSetup() {
    this.show('play');
    $('panel-setup').classList.remove('hidden'); $('panel-game').classList.add('hidden');
    $('btn-back-game').classList.toggle('hidden', !this.P.started);
  },
  startGame({ fen = null, quick = null } = {}) {
    const s = Store.data.setup, P = this.P;
    if (quick) { s.mode = 'ai'; s.tc = quick; Store.save(); }
    P.botGen++; Engines.player.cancelAll(); this.clock.stop(); this.cancelReview();
    let game; try { game = new GameState(fen || CFG.START_FEN); } catch (e) { toast(t('invalidFen')); return false; }
    const [base, inc] = s.tc.split(',').map(Number);
    Object.assign(P, { game, viewPly: game.length, mode: s.mode, bot: BOTS.find(b => b.id === s.bot) || BOTS[2], tc: [base, inc], started: true, over: false, result: null, premove: null, thinking: false, review: null, drawPly: -99, customFen: !!fen, hintArrow: null, autoFlip: s.autoFlip });
    P.userColor = s.mode === 'ai' ? (s.color === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : s.color) : 'w';
    P.orientation = s.mode === 'ai' ? P.userColor : (s.autoFlip ? game.turn : 'w');
    P.rated = s.mode === 'ai' && s.rated && base > 0 && !fen;
    this.clock.setup(base, inc); P.clocks = [this.clock.snapshot()];
    this.lastEval = null;
    $('chat').innerHTML = `<span class="avatar" style="width:26px;height:26px">${botAvatar(P.bot)}</span><span><b>${esc(P.bot.name)}:</b> ${esc(t('welcomeChat'))}</span>`;
    this.show('play');
    $('panel-setup').classList.add('hidden'); $('panel-game').classList.remove('hidden');
    this.closeModal('modal-gameover');
    Sound.play('start');
    if (P.mode === 'ai' && game.turn !== P.userColor) this.botMove();
    return true;
  },

  /* ---------- PLAY: moves ---------- */
  playMove(mv, byBot) {
    const P = this.P; if (!P.started || P.over) return false;
    if (!byBot && P.mode === 'ai' && P.game.turn !== P.userColor) return false;
    const ply = P.game.move(mv);
    if (!ply) { Sound.play('illegal'); this.refresh(false); return false; }
    if (P.game.length >= 1) this.clock.punch(ply.color, true);
    P.clocks.push(this.clock.snapshot());
    P.viewPly = P.game.length; P.review = null; P.hintArrow = null;
    const st = P.game.status();
    if (P.mode === 'local' && P.autoFlip && !st.over) P.orientation = P.game.turn;
    this.board.clearDrawings(); this.board.setSysArrows([]);
    this.refresh(true);
    Sound.forMove(ply, ply.check, st.over);
    if (st.over) { this.endGame(st); return true; }
    if (P.mode === 'ai') {
      if (P.game.turn !== P.userColor) this.botMove();
      else if (P.premove) this.executePremove();
    }
    return true;
  },
  executePremove() {
    const P = this.P, pm = P.premove; P.premove = null; this.board.setPremove(null);
    if (!pm || P.over || P.game.turn !== P.userColor) return;
    const legal = P.game.legalFrom(pm.from).filter(m => m.to === pm.to);
    if (!legal.length) { this.board.deselect(); return; }
    const gen = P.botGen;
    setTimeout(() => { if (gen === P.botGen && !P.over && P.game.turn === P.userColor) this.playMove({ from: pm.from, to: pm.to, promotion: legal[0].promotion ? (pm.promotion || 'q') : undefined }, false); }, 30);
  },
  async botMove() {
    const P = this.P; const gen = ++P.botGen; const fen = P.game.fen; const bot = P.bot; const botColor = P.game.turn;
    P.thinking = true; this.renderBars();
    const t0 = performance.now();
    await Engines.player.init();
    if (gen !== P.botGen || P.over || P.game.fen !== fen) return;
    const legal = P.game.allLegal(); if (!legal.length) return;
    const remaining = this.clock.unlimited ? Infinity : this.clock.remaining(botColor);
    let uci = null;
    if (bot.rnd > 0 && Math.random() < bot.rnd) {
      // weak personas: occasionally play a "human" random move, preferring captures and checks
      const juicy = legal.filter(m => m.captured || m.san.includes('+'));
      const pool = juicy.length && Math.random() < 0.5 ? juicy : legal;
      const m = pool[Math.floor(Math.random() * pool.length)]; uci = Rules.uci(m);
    } else {
      const movetime = Math.max(40, Math.min(bot.movetime, remaining === Infinity ? bot.movetime : remaining / 35));
      const r = await Engines.player.search({ fen, depth: bot.depth || undefined, movetime: Math.round(movetime), skill: bot.skill, elo: bot.elo >= 1400 && !bot.plus ? bot.elo : null, newGame: P.game.length < 2 });
      if (gen !== P.botGen || P.over || P.game.fen !== fen) return;
      uci = r.bestmove;
      if (!uci || !legal.some(m => Rules.uci(m) === uci || Rules.uci(m) === uci.slice(0, 4) + (uci[4] || ''))) { const m = legal[Math.floor(Math.random() * legal.length)]; uci = Rules.uci(m); }
    }
    // realistic thinking delay scaled to the clock
    let target;
    if (remaining === Infinity) target = 350 + Math.random() * 900;
    else target = Math.min(2600, Math.max(120, remaining / 45)) * (0.55 + Math.random() * 0.8);
    if (P.game.length < 4) target = Math.min(target, 500);
    const wait = target - (performance.now() - t0);
    if (wait > 0) await sleep(wait);
    if (gen !== P.botGen || P.over || P.game.fen !== fen) return;
    P.thinking = false;
    this.playMove(Rules.parseUci(uci), true);
    if (Math.random() < 0.12 && !P.over) this.botChat();
  },
  botChat() {
    const fa = ['حرکت جالبی بود!', 'بذار فکر کنم…', 'مراقب شاهت باش!', 'هوم، موقعیت پیچیده شد.', 'مرکز صفحه مهمه!'];
    const en = ['Interesting move!', 'Let me think…', 'Watch your king!', 'Hmm, it is getting sharp.', 'The center matters!'];
    const arr = LANG === 'fa' ? fa : en; const P = this.P;
    $('chat').innerHTML = `<span class="avatar" style="width:26px;height:26px">${botAvatar(P.bot)}</span><span><b>${esc(P.bot.name)}:</b> ${esc(arr[Math.floor(Math.random() * arr.length)])}</span>`;
  },
  takeback() {
    const P = this.P; if (!P.started || P.over || !P.game.length) { toast(t('takebackOnlyYours')); return; }
    let steps = 1;
    if (P.mode === 'ai') {
      if (P.game.turn === P.userColor) { if (P.game.length < 2) { toast(t('takebackOnlyYours')); return; } steps = 2; }
      else steps = 1;
    }
    P.botGen++; Engines.player.cancelAll(); P.thinking = false; P.premove = null; this.board.setPremove(null);
    for (let i = 0; i < steps; i++) P.game.undo();
    P.clocks.length = P.game.length + 1;
    this.clock.pause(); this.clock.restore(P.clocks[P.clocks.length - 1]);
    if (P.game.length >= 1) this.clock.start(P.game.turn);
    if (P.rated) { P.rated = false; toast(t('unrated')); }
    P.viewPly = P.game.length; P.review = null; this.lastEval = null;
    if (P.mode === 'local' && P.autoFlip) P.orientation = P.game.turn;
    this.refresh(false);
    if (P.mode === 'ai' && P.game.turn !== P.userColor) this.botMove();
  },
  async hint() {
    const P = this.P; if (!P.started || P.over) return;
    if (P.mode === 'ai' && P.game.turn !== P.userColor) { toast(t('hintNotYourTurn')); return; }
    if (P.viewPly !== P.game.length) this.goToPly(P.game.length);
    const fen = P.game.fen; let best = null;
    if (this.lastEval && this.lastEval.fen === fen && this.lastEval.depth >= 10 && this.lastEval.best) best = this.lastEval.best;
    else {
      await Engines.analyst.init();
      const r = await Engines.analyst.search({ fen, depth: 14, movetime: 1200, exclusive: true });
      if (P.game.fen !== fen || P.over) return;
      best = r.bestmove || (r.lines[0] && r.lines[0].pv[0]);
      this.scheduleEval();
    }
    if (!best) return;
    if (P.rated && P.mode === 'ai') { P.rated = false; toast(t('unrated')); }
    P.hintArrow = { from: best.slice(0, 2), to: best.slice(2, 4), color: '#5fae3c' };
    this.board.setSysArrows([P.hintArrow]);
  },
  offerDraw() {
    const P = this.P; if (!P.started || P.over) return;
    if (P.game.length - P.drawPly < 6) { toast(t('drawTooSoon')); return; }
    P.drawPly = P.game.length;
    if (P.mode === 'local') {
      const side = P.game.turn === 'w' ? t('sideWhite') : t('sideBlack');
      this.confirm(t('drawQ'), t('drawMsgLocal', { side }), t('accept'), t('decline'), () => this.endGame({ over: true, winner: null, result: '1/2-1/2', reason: 'agreement' }));
      return;
    }
    // AI decides from the engine's evaluation (from the bot's point of view)
    const botColor = other(P.userColor);
    const ev = this.lastEval && this.lastEval.fen === P.game.fen ? scoreToCp(this.lastEval.score) : 0;
    const botEval = botColor === 'w' ? ev : -ev;
    const accept = botEval <= -120 || (Math.abs(botEval) <= 25 && P.game.length >= 40) || (!Rules.canMate(P.game.fen, botColor) && botEval <= 50);
    if (accept) { toast(t('drawAccepted')); this.endGame({ over: true, winner: null, result: '1/2-1/2', reason: 'agreement' }); }
    else toast(t('drawDeclined', { bot: P.bot.name }));
  },
  resign() {
    const P = this.P; if (!P.started || P.over) return;
    this.confirm(t('resignQ'), t('resignMsg'), t('resign'), t('cancel'), () => {
      if (P.over) return;
      const loser = P.mode === 'ai' ? P.userColor : P.game.turn; const w = other(loser);
      this.endGame({ over: true, winner: w, result: w === 'w' ? '1-0' : '0-1', reason: 'resign' });
    });
  },
  onFlag(color) {
    const P = this.P; if (!P.started || P.over) return;
    const opp = other(color);
    if (!Rules.canMate(P.game.fen, opp)) this.endGame({ over: true, winner: null, result: '1/2-1/2', reason: 'timeoutvsinsufficient' });
    else this.endGame({ over: true, winner: opp, result: opp === 'w' ? '1-0' : '0-1', reason: 'timeout' });
    Sound.play('end');
  },
  onLowTime(color) { const P = this.P; if (P.mode === 'local' || color === P.userColor) { Sound.play('lowtime'); } },
  endGame(st) {
    const P = this.P; if (P.over) return;
    P.over = true; P.result = st; P.thinking = false; P.premove = null; this.board.setPremove(null);
    P.botGen++; Engines.player.cancelAll(); this.clock.stop();
    let elo = null; const cat = TIME_CATS(P.tc[0]);
    const userRes = st.winner === null ? 'D' : P.mode === 'ai' ? (st.winner === P.userColor ? 'W' : 'L') : (st.winner === 'w' ? 'W' : 'L');
    if (P.mode === 'ai' && P.rated && cat !== 'unlimited') elo = eloUpdate(cat, P.bot.elo, userRes === 'W' ? 1 : userRes === 'L' ? 0 : 0.5);
    const hdr = this.pgnHeaders(P, st.result);
    const rec = { id: 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), opp: P.mode === 'ai' ? `${P.bot.name} (${P.bot.elo}${P.bot.plus ? '+' : ''})` : t('passPlay'), res: P.mode === 'ai' ? userRes : (st.winner === null ? 'D' : st.winner === 'w' ? 'W' : 'L'), side: P.mode === 'ai' ? P.userColor : 'w', tc: P.tc[0] ? `${P.tc[0] / 60}+${P.tc[1]}` : '∞', cat, delta: elo ? elo.delta : null, date: new Date().toISOString().slice(0, 10), moves: Math.ceil(P.game.length / 2), pgn: P.game.pgn(hdr, st.result) };
    Store.data.recent.unshift(rec); if (Store.data.recent.length > 30) Store.data.recent.length = 30;
    Store.save();
    try { const sg = Backend.saveGame(Store.owner, rec); if (sg && sg.catch) sg.catch(e => console.info('[backend] saveGame deferred:', e && e.message)); } catch (_) { }
    // modal
    const titleKey = st.winner === null ? 'drawn' : P.mode === 'ai' ? (st.winner === P.userColor ? 'youWon' : 'youLost') : (st.winner === 'w' ? 'whiteWins' : 'blackWins');
    $('go-ico').textContent = st.winner === null ? '🤝' : (P.mode === 'ai' && st.winner !== P.userColor ? '🏳️' : '🏆');
    $('go-title').textContent = t(titleKey);
    $('go-reason').textContent = (st.winner === null ? '' : (st.winner === 'w' ? t('whiteWins') : t('blackWins')) + ' ') + t('r_' + st.reason);
    const eb = $('go-elo'); eb.classList.toggle('hidden', !elo);
    if (elo) eb.innerHTML = `${t(cat)}: ${elo.old} → <span class="${elo.delta >= 0 ? 'dpos' : 'dneg'}">${elo.now} (${elo.delta >= 0 ? '+' : ''}${elo.delta})</span>`;
    this.refresh(false);
    setTimeout(() => { if (P.over && P.result === st) this.openModal('modal-gameover'); }, 450);
  },
  pgnHeaders(P, result) {
    const me = this.myName(), botName = `${P.bot.name} (ChessMaster AI ${P.bot.elo}${P.bot.plus ? '+' : ''})`;
    const W = P.mode === 'ai' ? (P.userColor === 'w' ? me : botName) : t('player1');
    const B = P.mode === 'ai' ? (P.userColor === 'b' ? me : botName) : t('player2');
    const h = { White: W, Black: B, Result: result, TimeControl: P.tc[0] ? `${P.tc[0]}+${P.tc[1]}` : '-' };
    const o = Openings.forGame(P.game, P.game.length); if (o) { h.ECO = o.eco; h.Opening = o.name; }
    if (P.result) h.Termination = t('r_' + P.result.reason);
    return h;
  },

/* ---- 10_app2.js ---- */
  /* ---------- GAME REVIEW UI ---------- */
  cancelReview() { if (this.reviewToken) this.reviewToken.cancelled = true; this.reviewToken = null; if (this.reviewing) { this.reviewing = false; Engines.analyst.cancelAll(); } },
  async startReview() {
    const c = this.ctx();
    if (this.view === 'play' && !this.P.over) { toast(t('reviewOnlyOver')); return; }
    if (!c.game.length) { toast(t('reviewNeedMoves')); return; }
    if (this.reviewing) { toast(t('reviewBusy')); return; }
    const speed = (Store.data.settings && Store.data.settings.reviewSpeed) === 'deep' ? 'deep' : 'fast';
    const key = Review.cacheKey(c.game, speed);
    const cached = Review.cacheGet(key);
    if (cached) { c.review = cached; c.reviewProgress = 1; toast(t('reviewDone')); if (this.ctx() === c) this.refresh(false); return cached; }
    if (c.review && c.review.fenKey === key.split('|').slice(1).join('|') && c.review.speed === speed) { this.refresh(false); return c.review; }
    const token = { cancelled: false }; this.reviewToken = token; this.reviewing = true; c.review = null; c.reviewProgress = 0;
    ++this.evalGen;
    this.renderGamePanel();
    const game = c.game.clone();
    const res = await Review.run(game, { token, speed, onProgress: (f, i, ev) => { if (token.cancelled) return; c.reviewProgress = f; const bar = document.getElementById('rv-progress'); if (bar) bar.style.width = Math.round(f * 100) + '%'; if (this.ctx() === c && c.viewPly === i) this.setEvalBar(ev.score); } });
    if (token.cancelled || this.reviewToken !== token) return null;
    this.reviewing = false; this.reviewToken = null;
    if (!res) { this.renderGamePanel(); return null; }
    const nowKey = Review.cacheKey(c.game, speed);
    if (nowKey !== speed + '|' + res.fenKey) { this.renderGamePanel(); return null; }
    c.review = res; Review.cacheSet(nowKey, res); toast(t('reviewDone'));
    if (this.ctx() === c) { c.viewPly = Math.min(c.viewPly, c.game.length); this.refresh(false); }
    return res;
  },
  retryReviewedMove() {
    const c = this.ctx();
    if (!c || !c.game || c.viewPly < 1) return;
    const back = c.viewPly - 1;
    if (this.view === 'analysis') { this.goToPly(back); return; }
    const g = c.game.clone(); g.truncate(back);
    this.loadIntoAnalysis(g, t('retryMove'));
    this.refresh(false);
  },
  reviewArrow() {
    if (this._showBest === false) return [];
    const c = this.ctx(); if (!c.review || this.view === 'puzzles') return [];
    const ev = c.review.evals[c.viewPly];
    const uci = ev && ev.best;
    if (!uci || uci.length < 4) return [];
    return [{ from: uci.slice(0, 2), to: uci.slice(2, 4), color: '#5fae3c' }];
  },
  applyReviewOverlay() {
    const c = this.ctx();
    if (!c.review || c.viewPly < 1 || !c.review.moves[c.viewPly - 1]) { this.board.setBadge(null); if (this.view === 'play' && this.P.hintArrow) this.board.setSysArrows([this.P.hintArrow]); return; }
    const ply = c.game.plies[c.viewPly - 1], m = c.review.moves[c.viewPly - 1];
    this.board.setBadge({ sq: ply.to, cls: m.cls });
    this.board.setSysArrows(this.reviewArrow());
  },
  renderReviewBox() {
    const c = this.ctx(), wrap = $('review-wrap');
    if (this.view === 'puzzles') { wrap.classList.add('hidden'); return; }
    if (this.reviewing && this.reviewToken && this.ctx() === c && c.reviewProgress !== undefined && !c.review) {
      wrap.classList.remove('hidden');
      wrap.innerHTML = `<div class="review-box"><div style="font-weight:800;display:flex;gap:8px;align-items:center;justify-content:space-between"><span style="display:flex;gap:8px;align-items:center"><span class="spinner" style="width:18px;height:18px;border-width:3px"></span>${esc(t('reviewing'))}</span><button type="button" class="btn btn-sec btn-sm" id="rv-cancel">${esc(t('cancelReview'))}</button></div><div class="progress"><div id="rv-progress" style="width:${Math.round((c.reviewProgress || 0) * 100)}%"></div></div></div>`;
      const cancel = document.getElementById('rv-cancel'); if (cancel) cancel.addEventListener('click', () => this.cancelReview());
      return;
    }
    if (!c.review) { wrap.classList.add('hidden'); wrap.innerHTML = ''; return; }
    const R = c.review; wrap.classList.remove('hidden');
    const order = ['brilliant', 'great', 'best', 'excellent', 'good', 'book', 'inaccuracy', 'mistake', 'blunder'];
    const rows = order.map(k => `<tr><td class="mono">${R.counts.w[k] || 0}</td><td><span class="cn">${badgeSVG(k)}${esc(t('c_' + k))}</span></td><td class="mono">${R.counts.b[k] || 0}</td></tr>`).join('');
    // eval graph
    const n = R.evals.length; const W = 300, H = 70;
    const pts = R.evals.map((e, i) => `${(i / Math.max(1, n - 1) * W).toFixed(1)},${(H - Review.winPct(e.score) / 100 * H).toFixed(1)}`);
    const area = `M0,${H} L${pts.join(' L')} L${W},${H} Z`;
    const mx = (c.viewPly / Math.max(1, n - 1)) * W;
    const dots = R.moves.map((m, i) => ['mistake', 'blunder', 'brilliant', 'great'].includes(m.cls) ? `<circle cx="${((i + 1) / Math.max(1, n - 1) * W).toFixed(1)}" cy="${(H - Review.winPct(R.evals[i + 1].score) / 100 * H).toFixed(1)}" r="2.6" fill="${CLASS_META[m.cls].color}"/>` : '').join('');
    let note = '';
    if (c.viewPly > 0 && R.moves[c.viewPly - 1]) {
      const m = R.moves[c.viewPly - 1], p = c.game.plies[c.viewPly - 1];
      const bad = ['inaccuracy', 'mistake', 'blunder'].includes(m.cls);
      const pv = ((R.evals[c.viewPly - 1] && R.evals[c.viewPly - 1].pv) || []).slice(0, 6).join(' ');
      note = `<div class="review-note">${badgeSVG(m.cls)}<span><b>${esc(p.san)}</b> ${esc(t('c_' + m.cls))}${bad && m.bestSan ? ` — ${esc(t('bestWas'))} <b style="color:var(--green)">${esc(m.bestSan)}</b>` : ''}${pv ? `<div class="engine-line">${esc(t('engineLine'))}: <span class="mono ltr">${esc(pv)}</span></div>` : ''}</span></div><button type="button" class="btn btn-sec btn-sm" id="rv-retry">${esc(t('retryMove'))}</button>`;
    }
    const showBest = this._showBest !== false;
    wrap.innerHTML = `<div class="review-box">
      <div class="acc-row"><div class="acc w"><div class="v mono">${R.accuracy.w ?? '—'}</div><div class="n">${esc(t('accuracy'))} · ${esc(t('whiteAcc'))}</div></div><div class="acc b"><div class="v mono">${R.accuracy.b ?? '—'}</div><div class="n">${esc(t('accuracy'))} · ${esc(t('blackAcc'))}</div></div></div>
      <svg class="graph" id="rv-graph" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><path d="${area}" fill="#fff"/><line x1="0" y1="${H / 2}" x2="${W}" y2="${H / 2}" stroke="#888" stroke-width=".6" stroke-dasharray="3 3"/>${dots}<line x1="${mx}" y1="0" x2="${mx}" y2="${H}" stroke="#81b64c" stroke-width="1.6"/></svg>
      <label class="toggle" style="padding:0;font-size:.82rem"><span>${esc(t('showBest'))}</span><input type="checkbox" id="chk-review-arrow"${showBest ? ' checked' : ''}></label>
      ${note}
      <details open><summary style="cursor:pointer;font-size:.82rem;color:var(--muted);font-weight:700">${esc(t('gameReview'))}</summary><table class="cls-table">${rows}</table></details></div>`;
    $('rv-graph').addEventListener('click', e => { const r = e.currentTarget.getBoundingClientRect(); this.goToPly(Math.round((e.clientX - r.left) / r.width * (n - 1))); });
    const retry = document.getElementById('rv-retry'); if (retry) retry.addEventListener('click', () => this.retryReviewedMove());
    const arrow = document.getElementById('chk-review-arrow'); if (arrow) arrow.addEventListener('change', () => { this._showBest = arrow.checked; this.applyReviewOverlay(); });
  },

  /* ---------- ANALYSIS ---------- */
  analysisMove(mv) {
    const A = this.A;
    if (A.viewPly < A.game.length) A.game.truncate(A.viewPly);
    const ply = A.game.move(mv); if (!ply) { Sound.play('illegal'); this.refresh(false); return false; }
    A.viewPly = A.game.length; A.review = null;
    const st = A.game.status();
    this.refresh(true); Sound.forMove(ply, ply.check, st.over);
    return true;
  },
  loadIntoAnalysis(game, title) {
    this.cancelReview();
    this.A = { game, viewPly: game.length, orientation: 'w', review: null, title };
    this.lastEval = null; this.show('analysis');
  },

  /* ---------- PUZZLES ---------- */
  async nextPuzzle() {
    const theme = $('pz-filter').value; const cur = this.Z.puzzle ? this.Z.puzzle.id : null;
    if (!this.Z.puzzle && $('pz-title')) $('pz-title').textContent = t('pzLoading');
    const p = await Puzzles.pick(theme, Store.data.ratings.puzzles.elo, cur);
    if (p) this.loadPuzzle(p);
  },
  loadPuzzle(p, retry = false) {
    if (!p) return;
    const Z = this.Z; Z.gen++; const gen = Z.gen;
    Object.assign(Z, { puzzle: p, game: new GameState(p.fen), viewPly: 0, step: 0, state: 'opp', failed: false, hintUsed: false, hintLevel: 0, rated: !retry && !Puzzles.isSolved(p) });
    Z.orientation = other(Z.game.turn);
    this.board.clearDrawings(); this.board.setSysArrows([]);
    if (this.view === 'puzzles') this.refresh(false);
    setTimeout(() => { if (gen !== Z.gen) return; this.puzzleAuto(gen); }, 650);
  },
  puzzleAuto(gen) {
    const Z = this.Z; if (gen !== Z.gen) return;
    const u = Z.puzzle.moves[Z.step]; const ply = Z.game.move(Rules.parseUci(u));
    if (!ply) return;
    Z.step++; Z.viewPly = Z.game.length;
    if (this.view === 'puzzles') { this.refresh(true); Sound.forMove(ply, ply.check, false); }
    Z.state = Z.step >= Z.puzzle.moves.length ? 'solved' : 'solving';
    this.renderPuzzlePanel(); this.board.renderOverlays();
  },
  puzzleMove(mv) {
    const Z = this.Z; if (Z.state !== 'solving') return false;
    const expected = Z.puzzle.moves[Z.step];
    const ply = Z.game.move(mv); if (!ply) { this.refresh(false); return false; }
    const isLast = Z.step === Z.puzzle.moves.length - 1;
    const correct = ply.uci === expected || (isLast && Z.game.chess.in_checkmate());
    Z.viewPly = Z.game.length; this.refresh(true); Sound.forMove(ply, ply.check, false);
    const gen = Z.gen;
    if (!correct) {
      Z.state = 'wrong';
      if (!Z.failed) { Z.failed = true; this.puzzleResult(0); }
      Sound.play('wrong'); this.renderPuzzlePanel();
      setTimeout(() => { if (gen !== Z.gen) return; Z.game.undo(); Z.viewPly = Z.game.length; Z.state = 'solving'; this.refresh(false); this.renderPuzzlePanel(true); }, 700);
      return true;
    }
    Z.step++;
    if (Z.step >= Z.puzzle.moves.length) {
      Z.state = 'solved';
      if (!Z.failed) this.puzzleResult(1);
      Puzzles.markSolved(Z.puzzle);
      Store.save(); setTimeout(() => Sound.play('correct'), 120); this.renderPuzzlePanel(); return true;
    }
    Z.state = 'opp'; this.renderPuzzlePanel();
    setTimeout(() => this.puzzleAuto(gen), 450);
    return true;
  },
  puzzleResult(score) {
    const Z = this.Z, pz = Store.data.puzzle;
    if (score === 1) { pz.streak++; pz.bestStreak = Math.max(pz.bestStreak, pz.streak); } else pz.streak = 0;
    pz.attempts++;
    if (Z.rated) { Z.eloRes = eloUpdate('puzzles', Z.puzzle.rating, score); Z.rated = false; } else Z.eloRes = null;
    Store.save();
  },
  puzzleHint() {
    const Z = this.Z; if (Z.state !== 'solving') return;
    const u = Z.puzzle.moves[Z.step];
    if (!Z.hintUsed) { Z.hintUsed = true; if (!Z.failed) { Z.failed = true; this.puzzleResult(0); } toast(t('pzHintUsed')); }
    Z.hintLevel++;
    if (Z.hintLevel === 1) { this.board.marks = { [u.slice(0, 2)]: 'rgba(247,198,49,.75)' }; this.board.renderOverlays(); }
    else this.board.setSysArrows([{ from: u.slice(0, 2), to: u.slice(2, 4), color: '#5fae3c' }]);
    this.renderPuzzlePanel();
  },
  async puzzleSolution() {
    const Z = this.Z; if (Z.state === 'solved' || Z.state === 'opp') return;
    if (!Z.failed) { Z.failed = true; this.puzzleResult(0); }
    const gen = Z.gen; Z.state = 'showing'; this.renderPuzzlePanel();
    while (Z.step < Z.puzzle.moves.length) {
      await sleep(550); if (gen !== Z.gen) return;
      const ply = Z.game.move(Rules.parseUci(Z.puzzle.moves[Z.step])); Z.step++; Z.viewPly = Z.game.length;
      if (this.view === 'puzzles') { this.refresh(true); if (ply) Sound.forMove(ply, ply.check, false); }
    }
    Z.state = 'solved'; this.renderPuzzlePanel();
  },
  renderPuzzlePanel(fromRetry) {
    const Z = this.Z, p = Z.puzzle; if (!p) return;
    const pz = Store.data.puzzle;
    $('pz-rating').textContent = Store.data.ratings.puzzles.elo; $('pz-streak').textContent = pz.streak; $('pz-solved').textContent = Puzzles.label();
    $('pz-theme').textContent = t('th_' + p.theme); $('pz-info').textContent = `#${p.id} · ${p.rating}`;
    const st = $('pz-status'), ico = $('pz-ico'); st.className = 'puz-status'; ico.className = 'ps-ico' + (Z.orientation === 'b' ? ' b' : ''); ico.textContent = '';
    const side = Z.orientation === 'w' ? t('sideWhite') : t('sideBlack');
    let title = t('pzYourTurn', { side }), sub = t('pzFind');
    if (Z.state === 'solved') { st.classList.add('ok'); ico.className = 'ps-ico ok'; ico.textContent = '✓'; title = t('pzSolved'); sub = Z.eloRes ? `${t('puzzleRating')}: ${Z.eloRes.now} (${Z.eloRes.delta >= 0 ? '+' : ''}${Z.eloRes.delta})` : (Z.failed ? t('pzTryAgain').split('.')[0] : ''); }
    else if (Z.state === 'wrong' || (fromRetry && Z.failed)) { st.classList.add('bad'); ico.className = 'ps-ico bad'; ico.textContent = '✕'; title = t('pzWrong'); sub = Z.eloRes ? `${t('puzzleRating')}: ${Z.eloRes.now} (${Z.eloRes.delta})` : t('pzTryAgain'); }
    else if (Z.state === 'opp' && Z.step > 1) { st.classList.add('ok'); title = t('pzCorrect'); sub = t('pzKeep'); }
    else if (Z.state === 'showing') { title = t('solution'); sub = t('pzWatch'); }
    $('pz-title').textContent = title; $('pz-sub').textContent = sub;
    $('pz-hint').disabled = Z.state !== 'solving'; $('pz-solution').disabled = Z.state === 'solved' || Z.state === 'showing';
  },

  /* ---------- PGN / FEN modal ---------- */
  openIO(tab = 'export') {
    const c = this.view === 'analysis' ? this.A : this.P;
    $('io-fen').value = c.game.fenAt(c.viewPly);
    const res = c === this.P ? (this.P.result ? this.P.result.result : '*') : (this.A.game.importedResult || '*');
    $('io-pgn').value = c === this.P ? c.game.pgn(this.pgnHeaders(this.P, res), res) : c.game.pgn({}, res);
    $('io-err').textContent = ''; this.setIOTab(tab); this.openModal('modal-io');
  },
  setIOTab(tab) { document.querySelectorAll('#io-seg button').forEach(b => b.classList.toggle('active', b.dataset.io === tab)); $('io-export').classList.toggle('hidden', tab !== 'export'); $('io-import').classList.toggle('hidden', tab !== 'import'); },
  parseImport(text) {
    text = (text || '').trim(); if (!text) return { error: t('nothingToImport') };
    const looksFen = /^[rnbqkpRNBQKP1-8]+(\/[rnbqkpRNBQKP1-8]+){7}(\s+[wb](\s+(-|[KQkq]{1,4})(\s+(-|[a-h][36])(\s+\d+(\s+\d+)?)?)?)?)?$/.test(text);
    if (looksFen) { const v = Rules.validateFen(text.split(' ').length === 1 ? text + ' w - - 0 1' : text); if (!v.ok) return { error: `${t('invalidFen')}: ${v.error}` }; return { fen: v.fen, game: new GameState(v.fen) }; }
    const g = new GameState(); if (!g.loadPgn(text)) return { error: t('invalidPgn') };
    return { game: g };
  },
  doImport(toPlay) {
    const r = this.parseImport($('io-input').value);
    if (r.error) { $('io-err').textContent = r.error; return false; }
    this.closeModal('modal-io');
    if (toPlay) { const fen = r.game.fen; Store.data.setup.mode = 'ai'; this.startGame({ fen }); toast(t('fenPlay')); }
    else { this.loadIntoAnalysis(r.game); toast(t('loaded')); }
    return true;
  },
  copyText(text) {
    const done = () => toast(t('copied'));
    try {
      if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) { navigator.clipboard.writeText(text).then(done, () => this.copyFallback(text, done)); return; }
    } catch (_) { /* clipboard API blocked by the host */ }
    this.copyFallback(text, done);
  },
  copyFallback(text, done) { const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); let ok = false; try { ta.select(); ok = document.execCommand('copy'); } catch (_) { ok = false; } ta.remove(); if (ok) done(); else toast(t('copyManual')); },

  /* ---------- settings ---------- */
  applyTheme() {
    const s = Store.data.settings; const th = THEMES.find(x => x.id === s.theme) || THEMES[0];
    const R = document.documentElement.style;
    R.setProperty('--sq-light', th.l); R.setProperty('--sq-dark', th.d); R.setProperty('--coord-light', th.d); R.setProperty('--coord-dark', th.l);
  },
  renderSettings() {
    const s = Store.data.settings;
    $('set-name').value = Store.data.name || ''; $('set-name').placeholder = this.myName();
    $('theme-grid').innerHTML = THEMES.map(th => `<button class="opt theme-swatch${s.theme === th.id ? ' sel' : ''}" data-theme="${th.id}"><span class="sw"><span style="background:${th.l}"></span><span style="background:${th.d}"></span><span style="background:${th.d}"></span><span style="background:${th.l}"></span></span><span>${esc(LANG === 'fa' ? th.fa : th.en)}</span></button>`).join('');
    $('pieceset-grid').innerHTML = PIECE_SETS.map(ps => `<button class="opt${s.pieces === ps.id ? ' sel' : ''}" data-pieces="${ps.id}"><div class="piece-prev">${['wK', 'wQ', 'bN', 'bP'].map(k => `<span style="background-image:${PieceArt.url(k, ps.id)}"></span>`).join('')}</div>${esc(LANG === 'fa' ? ps.fa : ps.en)}</button>`).join('');
    $('opt-coords').checked = s.coords; $('opt-legal').checked = s.legal; $('opt-eval').checked = s.evalBar; $('opt-anim').checked = s.anim; $('opt-premove').checked = s.premove; $('opt-autoq').checked = s.autoQueen; $('opt-sound').checked = s.sound;
    const pa = $('an-openings'); pa.innerHTML = `<option value="">${LANG === 'fa' ? 'گشایش‌های محبوب…' : 'Popular openings…'}</option>` + Openings.POPULAR.map((o, i) => `<option value="${i}">${esc(o[0])}</option>`).join('');
  },
  setTheme(id) { Store.data.settings.theme = id; Store.save(); this.applyTheme(); this.renderSettings(); },
  setPieces(id) { Store.data.settings.pieces = id; Store.save(); this.renderSettings(); if (!this.isPage()) this.refresh(false); },
  toggleSound() { Store.data.settings.sound = !Store.data.settings.sound; Store.save(); this.updateSoundUI(); this.renderSettings(); if (Store.data.settings.sound) { Sound.unlock(); Sound.play('move'); } },
  updateSoundUI() {
    const on = Store.data.settings.sound;
    for (const id of ['nav-sound-ico', 'tb-sound-ico']) { const el = document.getElementById(id); if (el) el.outerHTML = icon(on ? 'sound' : 'mute').replace('<svg', `<svg id="${id}"`); }
    $('nav-sound-txt').textContent = on ? t('soundOn') : t('soundOff');
  },
  toggleLang() {
    LANG = LANG === 'fa' ? 'en' : 'fa'; Store.data.settings.lang = LANG; Store.save();
    applyI18n(); this.renderSetup(); this.renderSettings(); this.updateSoundUI(); this.setEngineTag(); this.renderAccountUI();
    if (this.view === 'home') this.renderHome(); else if (this.view === 'profile') this.renderProfile(); else this.refresh(false);
  },

  /* ---------- modals ---------- */
  openModal(id) { $(id).classList.remove('hidden'); },
  closeModal(id) { $(id).classList.add('hidden'); },
  anyModalOpen() { return !!document.querySelector('.modal-bg:not(.hidden)'); },
  confirm(title, msg, yes, no, onYes) {
    $('cf-title').textContent = title; $('cf-msg').textContent = msg; $('cf-yes').textContent = yes; $('cf-no').textContent = no;
    this.confirmCb = onYes; this.openModal('modal-confirm');
  },

  /* ---------- home ---------- */
  renderHome() {
    const d = Store.data, R = d.ratings;
    $('home-avatar').textContent = AVATARS[d.avatar % AVATARS.length]; $('home-name').textContent = this.myName();
    const hu = $('home-user'); hu.textContent = Backend.currentUser() ? '@' + Backend.currentUser().username : t('guestBadge'); hu.classList.toggle('guest', !Backend.currentUser());
    const lg = leagueOf(Math.max(R.bullet.peak, R.blitz.peak, R.rapid.peak)); const le = $('home-league'); le.textContent = lg.label; le.style.color = lg.col;
    const games = R.bullet.games + R.blitz.games + R.rapid.games, wins = R.bullet.wins + R.blitz.wins + R.rapid.wins;
    $('hs-games').textContent = games; $('hs-win').textContent = (games ? Math.round(wins / games * 100) : 0) + '%';
    $('hs-puz').textContent = Puzzles.progress().solved; $('hs-streak').textContent = d.puzzle.bestStreak;
    $('home-ratings').innerHTML = ['bullet', 'blitz', 'rapid', 'puzzles'].map(k => {
      const r = R[k]; const dl = r.delta > 0 ? `<span class="dpos">+${r.delta}</span>` : r.delta < 0 ? `<span class="dneg">${r.delta}</span>` : '—';
      return `<div class="rc" data-rc="${k}"><div class="top"><span style="display:flex;gap:6px;align-items:center">${icon(k === 'puzzles' ? 'puzzle' : k).replace('<svg', '<svg style="width:18px;height:18px;fill:var(--green)"')}${esc(t(k))}</span><span class="mono">${dl}</span></div><div class="elo mono">${r.elo}</div><div class="meta"><span class="mono">${esc(t('peak'))} ${r.peak}</span><span class="mono">${k === 'puzzles' ? Puzzles.label() : r.games + ' ' + esc(t('games'))}</span></div></div>`;
    }).join('');
    this.renderChart();
    const tb = $('recent-body');
    tb.innerHTML = d.recent.length ? d.recent.map((g, i) => `<tr><td style="font-weight:700">${esc(g.opp)}</td><td><span class="res ${g.res}">${esc(t(g.res === 'W' ? 'win' : g.res === 'L' ? 'loss' : 'draw'))}</span></td><td class="mono hide-m">${esc(g.tc)}</td><td class="mono">${g.delta === null || g.delta === undefined ? '—' : g.delta >= 0 ? `<span class="dpos">+${g.delta}</span>` : `<span class="dneg">${g.delta}</span>`}</td><td class="mono hide-m" style="color:var(--dim)">${esc(g.date)}</td><td><button class="btn btn-sec btn-sm" data-recent="${i}">${esc(t('analyzeGame'))}</button></td></tr>`).join('')
      : `<tr><td colspan="6" style="text-align:center;color:var(--dim);padding:20px">${esc(t('noGames'))}</td></tr>`;
    if (typeof Daily !== 'undefined') Daily.paintHome();
  },
  chartCat: 'rapid',
  renderChart() {
    document.querySelectorAll('#chart-tabs button').forEach(b => b.classList.toggle('active', b.dataset.ct === this.chartCat));
    const h = Store.data.ratings[this.chartCat].history; const data = h.length === 1 ? [h[0], h[0]] : h;
    const mn = Math.min(...data) - 20, mx = Math.max(...data) + 20, span = Math.max(40, mx - mn);
    const pts = data.map((v, i) => `${(40 + i / (data.length - 1) * 370).toFixed(1)},${(135 - (v - mn) / span * 115).toFixed(1)}`).join(' ');
    $('elo-chart').innerHTML = `<line x1="40" y1="20" x2="410" y2="20" stroke="#3a3734" stroke-dasharray="3 3"/><line x1="40" y1="78" x2="410" y2="78" stroke="#3a3734" stroke-dasharray="3 3"/><line x1="40" y1="135" x2="410" y2="135" stroke="#3a3734"/>
      <text x="4" y="24" fill="#8b8987" font-size="10">${Math.round(mx)}</text><text x="4" y="139" fill="#8b8987" font-size="10">${Math.round(mn)}</text>
      <polyline points="${pts}" fill="none" stroke="#81b64c" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>`;
  },

  /* ---------- event binding ---------- */
  bindUI() {
    document.addEventListener('click', e => {
      const nav = e.target.closest('[data-nav]'); if (nav) { this.show(nav.dataset.nav); return; }
      const cl = e.target.closest('[data-close]'); if (cl) { this.closeModal(cl.dataset.close); return; }
      const q = e.target.closest('[data-quick]'); if (q) { this.startGame({ quick: q.dataset.quick }); return; }
      const mv = e.target.closest('#movelist [data-ply]'); if (mv) { this.goToPly(+mv.dataset.ply); return; }
      const bt = e.target.closest('[data-bot]'); if (bt) { Store.data.setup.bot = bt.dataset.bot; Store.save(); this.renderSetup(); return; }
      const md = e.target.closest('#mode-seg [data-mode]'); if (md) { Store.data.setup.mode = md.dataset.mode; Store.save(); this.renderSetup(); return; }
      const co = e.target.closest('#color-grid [data-color]'); if (co) { Store.data.setup.color = co.dataset.color; Store.save(); this.renderSetup(); return; }
      const tc = e.target.closest('#panel-setup [data-tc]'); if (tc) { Store.data.setup.tc = tc.dataset.tc; Store.save(); this.renderSetup(); return; }
      const th = e.target.closest('[data-theme]'); if (th) { this.setTheme(th.dataset.theme); return; }
      const ps = e.target.closest('[data-pieces]'); if (ps) { this.setPieces(ps.dataset.pieces); return; }
      const rc = e.target.closest('[data-recent]'); if (rc) { const g = Store.data.recent[+rc.dataset.recent]; const gs = new GameState(); if (g && gs.loadPgn(g.pgn)) { this.loadIntoAnalysis(gs, g.opp || t('analyzeGame')); this.A.viewPly = gs.length; this.refresh(false); this.startReview(); } else toast(t('invalidPgn')); return; }
      const ct = e.target.closest('#chart-tabs [data-ct]'); if (ct) { this.chartCat = ct.dataset.ct; this.renderChart(); return; }
      const io = e.target.closest('#io-seg [data-io]'); if (io) { this.setIOTab(io.dataset.io); return; }
      const rcard = e.target.closest('[data-rc]'); if (rcard) { if (rcard.dataset.rc === 'puzzles') this.show('puzzles'); else { const map = { bullet: '60,0', blitz: '180,2', rapid: '600,0' }; Store.data.setup.tc = map[rcard.dataset.rc]; Store.save(); this.renderSetup(); this.showSetup(); } return; }
    });
    document.querySelectorAll('.modal-bg').forEach(bg => bg.addEventListener('pointerdown', e => { if (e.target === bg && bg.id !== 'modal-confirm') this.closeModal(bg.id); }));
    const on = (id, fn) => $(id).addEventListener('click', fn);
    on('chk-rated', () => { Store.data.setup.rated = $('chk-rated').checked; Store.save(); });
    on('chk-autoflip', () => { Store.data.setup.autoFlip = $('chk-autoflip').checked; Store.save(); });
    on('btn-start', () => this.startGame());
    on('btn-back-game', () => { $('panel-setup').classList.add('hidden'); $('panel-game').classList.remove('hidden'); $('btn-back-game').classList.add('hidden'); });
    on('home-local', () => { Store.data.setup.mode = 'local'; Store.save(); this.renderSetup(); this.showSetup(); });
    on('btn-flip', () => this.flip()); on('pz-flip', () => this.flip());
    on('btn-io', () => this.openIO('export'));
    on('nav-first', () => this.goToPly(0)); on('nav-prev', () => this.step(-1)); on('nav-next', () => this.step(1)); on('nav-last', () => this.goToPly(this.ctx().game.length));
    on('act-takeback', () => this.takeback()); on('act-hint', () => this.hint()); on('act-draw', () => this.offerDraw()); on('act-resign', () => this.resign());
    on('act-review', () => this.startReview());
    const rsp = document.getElementById('review-speed');
    if (rsp) {
      rsp.value = Store.data.settings.reviewSpeed === 'deep' ? 'deep' : 'fast';
      rsp.addEventListener('change', () => { Store.data.settings.reviewSpeed = rsp.value === 'deep' ? 'deep' : 'fast'; Store.save(); });
    }
    on('act-new', () => { if (this.view === 'analysis') { this.loadIntoAnalysis(new GameState()); } else this.showSetup(); });
    on('an-import', () => this.openIO('import'));
    on('an-hint', () => { $('chk-bestarrow').checked = true; this.lastEval = null; this.scheduleEval(); });
    on('chk-bestarrow', () => this.scheduleEval());
    on('an-undo', () => { const A = this.A; if (!A.game.length) return; A.game.truncate(Math.max(0, Math.min(A.viewPly, A.game.length) - 1)); A.viewPly = A.game.length; A.review = null; this.refresh(false); });
    on('an-reset', () => this.loadIntoAnalysis(new GameState()));
    $('an-openings').addEventListener('change', e => { const o = Openings.POPULAR[+e.target.value]; if (!o) return; const g = new GameState(); for (const san of o[1].split(' ')) g.move(san); this.loadIntoAnalysis(g); e.target.value = ''; });
    on('go-review', () => { this.closeModal('modal-gameover'); this.startReview(); });
    on('go-rematch', () => { this.closeModal('modal-gameover'); if (this.P.mode === 'ai' && Store.data.setup.color !== 'r') Store.data.setup.color = other(this.P.userColor); this.startGame(); });
    on('go-new', () => { this.closeModal('modal-gameover'); this.showSetup(); });
    on('cf-yes', () => { this.closeModal('modal-confirm'); const cb = this.confirmCb; this.confirmCb = null; cb && cb(); });
    on('cf-no', () => { this.closeModal('modal-confirm'); this.confirmCb = null; });
    on('io-copy-fen', () => this.copyText($('io-fen').value)); on('io-copy-pgn', () => this.copyText($('io-pgn').value));
    on('io-dl-pgn', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([$('io-pgn').value], { type: 'application/x-chess-pgn' })); a.download = `chessmaster-${Date.now()}.pgn`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); });
    on('io-load', () => this.doImport(false)); on('io-load-play', () => this.doImport(true));
    on('pz-next', () => this.nextPuzzle()); on('pz-retry', () => this.Z.puzzle && this.loadPuzzle(this.Z.puzzle, true)); on('pz-hint', () => this.puzzleHint()); on('pz-solution', () => this.puzzleSolution());
    $('pz-filter').addEventListener('change', () => this.nextPuzzle());
    for (const id of ['nav-settings', 'tb-settings']) on(id, () => { this.renderSettings(); this.openModal('modal-settings'); });
    for (const id of ['nav-sound', 'tb-sound']) on(id, () => this.toggleSound());
    for (const id of ['nav-lang', 'tb-lang']) on(id, () => this.toggleLang());
    on('home-avatar', () => this.setAvatar((Store.data.avatar + 1) % AVATARS.length));
    on('set-name-save', () => { const v = $('set-name').value.trim(); if (v) { this.setDisplayName(v); toast(t('saved')); if (this.view === 'home') this.renderHome(); else this.renderBars(); } });
    const optMap = { 'opt-coords': 'coords', 'opt-legal': 'legal', 'opt-eval': 'evalBar', 'opt-anim': 'anim', 'opt-premove': 'premove', 'opt-autoq': 'autoQueen', 'opt-sound': 'sound' };
    for (const id in optMap) $(id).addEventListener('change', e => {
      Store.data.settings[optMap[id]] = e.target.checked; Store.save();
      if (id === 'opt-sound') this.updateSoundUI();
      if (id === 'opt-coords') this.board.renderSquares();
      if (id === 'opt-premove' && !e.target.checked) this.onPremove(null);
      this.layout(); if (!this.isPage()) this.refresh(false);
    });
    on('set-reset', () => this.confirm(t('resetTitle'), t('resetMsg'), t('yes'), t('cancel'), () => { Store.reset(); this.renderSettings(); this.renderSetup(); this.renderAccountUI(); if (this.view === 'profile') this.renderProfile(); else this.renderHome(); this.closeModal('modal-settings'); }));
    window.addEventListener('keydown', e => {
      const tag = (e.target.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape') { document.querySelectorAll('.modal-bg:not(.hidden)').forEach(m => m.id !== 'modal-confirm' && this.closeModal(m.id)); this.board.cancelPromotion(false); return; }
      if (this.anyModalOpen() || this.isPage()) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); this.step(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); this.step(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (this.view !== 'puzzles') this.goToPly(0); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); if (this.view !== 'puzzles') this.goToPly(this.ctx().game.length); }
      else if (e.key === 'f' || e.key === 'F') this.flip();
    });
    document.addEventListener('visibilitychange', () => this.renderClocks());
  }
};

/* ---- 10b_accounts_ui.js ---- */
/* ============================ 12b. ACCOUNTS UI (switcher, log in / sign up / import, profile page) ============================ */
Object.assign(App, {
  authBusy: false, suAvatar: 0,
  myName() { return Store.data.name || (Backend.currentUser() ? Backend.currentUser().displayName : t('guestName')); },
  /** Keep the per-account data's display name/avatar in sync with the account record. */
  syncAccountIntoStore() { const u = Backend.currentUser(); if (!u) return; let ch = false; if (Store.data.name !== u.displayName) { Store.data.name = u.displayName; ch = true; } if (Store.data.avatar !== u.avatar) { Store.data.avatar = u.avatar; ch = true; } if (ch) Store.save(); },
  setAvatar(i) {
    Store.data.avatar = i; Store.save(); if (Backend.currentUser()) Backend.updateProfile(Backend.currentUser().id, { avatar: i }).then(() => this.renderAccountUI());
    this.renderAccountUI(); if (this.view === 'home') this.renderHome(); else if (this.view === 'profile') this.renderProfile(); else this.renderBars();
  },
  setDisplayName(v) {
    v = String(v).trim().slice(0, 24); if (!v) return;
    Store.data.name = v; Store.save(); if (Backend.currentUser()) Backend.updateProfile(Backend.currentUser().id, { displayName: v }).then(() => this.renderAccountUI());
    this.renderAccountUI();
  },
  avatarGlyph(i) { return AVATARS[(Math.abs(+i) || 0) % AVATARS.length]; },
  renderAccountUI() {
    const u = Backend.currentUser();
    $('acct-av').textContent = this.avatarGlyph(Store.data.avatar);
    $('acct-name').textContent = this.myName();
    $('acct-sub').textContent = u ? '@' + u.username : t('guestBadge');
    $('tb-acct-av').textContent = this.avatarGlyph(Store.data.avatar);
    $('acct-chip').classList.toggle('guest', !u);
    try { applyStorageWarning(); } catch (_) { }
  },
  renderAvatarGrid(el, sel) { el.innerHTML = AVATARS.map((a, i) => `<button type="button" class="av-opt${i === sel ? ' sel' : ''}" data-av="${i}" aria-label="avatar ${i + 1}">${a}</button>`).join(''); },

  /* ---------- switcher ---------- */
  async openAccounts() {
    const cur = Backend.currentUser(); let users = []; try { users = await Backend.listAccounts(); } catch (_) { users = cur ? [cur] : []; }
    const row = (u) => {
      const isCur = u ? cur && cur.id === u.id : !cur;
      const name = u ? u.displayName : t('guestName'), sub = u ? '@' + u.username : t('guestRowSub');
      return `<button class="acct-row${isCur ? ' current' : ''}" data-acct="${u ? esc(u.id) : 'guest'}"><span class="avatar">${esc(this.avatarGlyph(u ? u.avatar : guestAv))}</span><span class="acct-txt"><span class="acct-name">${esc(name)}</span><span class="acct-sub mono">${esc(sub)}</span></span>${isCur ? `<span class="cur-tag">${esc(t('currentAcct'))}</span>` : `<span class="go-tag">${esc(u ? t('switchTo') : t('useGuest'))}</span>`}</button>`;
    };
    let guestAv = 0; try { guestAv = cur ? (await Backend.getUserData(null)).avatar : Store.data.avatar; } catch (_) { guestAv = 0; }
    this.accountRows = users;
    $('acct-list').innerHTML = users.map(row).join('') + row(null);
    $('ac-logout').classList.toggle('hidden', !cur);
    this.renderAccountUI(); this.openModal('modal-accounts');
  },
  onAccountRow(id) {
    const cur = Backend.currentUser();
    if (id === 'guest') { if (!cur) { this.closeModal('modal-accounts'); return; } this.guardSwitch(async () => { await Backend.logOut(); await this.applyAccount(); this.closeModal('modal-accounts'); toast(t('nowGuest')); }); return; }
    if (cur && cur.id === id) { this.closeModal('modal-accounts'); this.show('profile'); return; }
    const u = (this.accountRows || []).find(x => x.id === id); this.closeModal('modal-accounts'); this.openAuth('login', u ? u.username : '');
  },
  /** Switching accounts mid-game: confirm, then abandon the game cleanly (no rating change). */
  guardSwitch(fn) {
    const P = this.P;
    if (P.started && !P.over && P.game.length > 0) { this.confirm(t('abandonTitle'), t('abandonMsg'), t('abandonYes'), t('cancel'), () => fn()); return; }
    fn();
  },
  abandonAll() {
    const P = this.P;
    P.botGen++; P.thinking = false; P.premove = null; P.hintArrow = null;
    try { this.clock.stop(); } catch (_) { }
    Engines.player.cancelAll(); Engines.analyst.cancelAll(); this.evalGen++; this.cancelReview();
    P.started = false; P.over = false; P.result = null; P.review = null; P.game = new GameState(); P.viewPly = 0; P.clocks = [];
    this.Z.gen++; this.Z.puzzle = null; this.Z.state = 'idle'; this.Z.game = new GameState(); this.Z.viewPly = 0;
    this.A.game = new GameState(); this.A.viewPly = 0; this.A.review = null;
    try { this.board.setPremove(null); this.board.cancelPromotion(false); this.board.clearDrawings(); this.board.setSysArrows([]); this.board.setBadge(null); } catch (_) { }
    const th = document.getElementById('thinking'); if (th) th.classList.add('hidden');
    for (const id of ['modal-gameover', 'modal-io', 'modal-settings', 'modal-confirm']) this.closeModal(id);
  },
  /** Load the active account's (or guest's) data and re-apply every per-user setting. */
  async applyAccount(view = 'home') {
    this.abandonAll();
    const u = Backend.currentUser(); let data = null;
    try { data = await Backend.getUserData(u && u.id); } catch (e) { console.info('[accounts] could not load user data:', e && e.message); data = null; }
    Store.load(data, u && u.id); this.syncAccountIntoStore();
    LANG = Store.data.settings.lang === 'en' ? 'en' : 'fa';
    applyI18n(); this.applyTheme(); this.renderSetup(); this.renderSettings(); this.updateSoundUI(); this.renderAccountUI(); this.setEngineTag();
    try { this.board.renderSquares(); } catch (_) { }
    this.layout(); this.show(view);
  },

  /* ---------- log in / sign up / import ---------- */
  async openAuth(tab = 'login', username = '') {
    for (const id of ['li-err', 'su-err', 'im-err']) $(id).textContent = '';
    $('li-pass').value = ''; $('su-user').value = ''; $('su-name').value = ''; $('su-pass').value = ''; $('su-pass2').value = ''; $('im-pass').value = ''; $('im-text').value = ''; $('im-file').value = '';
    if (username) $('li-user').value = username;
    let first = true, gp = false; try { first = (await Backend.listAccounts()).length === 0; gp = await Backend.guestHasProgress(); } catch (_) { }
    $('su-adopt-row').classList.toggle('hidden', !gp); $('su-adopt').checked = gp && first;
    this.suAvatar = Backend.currentUser() ? 0 : (Store.data.avatar || 0); this.renderAvatarGrid($('su-av-grid'), this.suAvatar);
    this.setAuthTab(tab); this.renderAccountUI(); this.openModal('modal-auth');
    setTimeout(() => { try { (tab === 'login' ? (username ? $('li-pass') : $('li-user')) : tab === 'signup' ? $('su-user') : $('im-file')).focus({ preventScroll: true }); } catch (_) { } }, 30);
  },
  setAuthTab(tab) {
    document.querySelectorAll('#au-seg [data-au]').forEach(b => b.classList.toggle('active', b.dataset.au === tab));
    $('au-login').classList.toggle('hidden', tab !== 'login'); $('au-signup').classList.toggle('hidden', tab !== 'signup'); $('au-import').classList.toggle('hidden', tab !== 'import');
    $('au-title').textContent = t(tab === 'login' ? 'logInTitle' : tab === 'signup' ? 'signUpTitle' : 'importTitle');
  },
  setBusy(btnId, busy) { const b = $(btnId); b.disabled = busy; b.classList.toggle('busy', busy); this.authBusy = busy; },
  errText(code, extra) { return t(code, extra); },
  async doLogin() {
    if (this.authBusy) return;
    const user = $('li-user').value.trim(), pass = $('li-pass').value, remember = $('li-remember').checked;
    if (!user || !pass) { $('li-err').textContent = t('errFillAll'); return; }
    this.setBusy('li-btn', true); $('li-err').textContent = t('checking');
    let r; try { r = await Backend.logIn(user, pass, remember); } catch (e) { r = { ok: false, error: 'errGeneric' }; }
    this.setBusy('li-btn', false);
    if (!r.ok) { $('li-err').textContent = r.error === 'errLocked' ? t('errLocked', { s: r.wait }) : t(r.error) + (r.wait ? ' ' + t('errLocked', { s: r.wait }) : ''); $('li-pass').value = ''; return; }
    // the login already switched Backend.currentUser(); apply it (abandoning any running game was confirmed before opening)
    this.closeModal('modal-auth'); await this.applyAccount('home'); toast(t('welcomeUser', { name: this.myName() }));
  },
  async doSignup() {
    if (this.authBusy) return;
    const args = { username: $('su-user').value.trim(), displayName: $('su-name').value.trim(), password: $('su-pass').value, confirm: $('su-pass2').value, avatar: this.suAvatar, remember: $('su-remember').checked, adoptGuest: !$('su-adopt-row').classList.contains('hidden') && $('su-adopt').checked, lang: LANG };
    const pre = Backend.validateUsername(args.username) || Backend.validatePassword(args.password, args.confirm);
    if (pre) { $('su-err').textContent = t(pre); return; }
    this.setBusy('su-btn', true); $('su-err').textContent = t('checking');
    let r; try { r = await Backend.signUp(args); } catch (e) { r = { ok: false, error: 'errGeneric' }; }
    this.setBusy('su-btn', false);
    if (!r.ok) { $('su-err').textContent = t(r.error); return; }
    this.closeModal('modal-auth'); await this.applyAccount('home'); toast(t('accountCreated', { name: this.myName() }));
  },
  async readImportText() {
    const f = $('im-file').files && $('im-file').files[0];
    if (f) { try { return await f.text(); } catch (_) { return await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(String(fr.result || '')); fr.onerror = () => res(''); fr.readAsText(f); }); } }
    return $('im-text').value.trim();
  },
  async doImportAccount(replace = false) {
    if (this.authBusy) return;
    const text = await this.readImportText(); if (!text) { $('im-err').textContent = t('errImportEmpty'); return; }
    const p = Backend.parseExport(text); if (!p.ok) { $('im-err').textContent = t(p.error); return; }
    if (p.file.kind === 'guest') {
      this.confirm(t('importGuestTitle'), t('importGuestMsg'), t('importData'), t('cancel'), async () => { await Backend.importGuest(p.file); await Backend.logOut(); this.closeModal('modal-auth'); await this.applyAccount('profile'); toast(t('importDone')); });
      return;
    }
    const pass = $('im-pass').value; if (!pass) { $('im-err').textContent = t('errFillAll'); return; }
    this.setBusy('im-btn', true); $('im-err').textContent = t('checking');
    let r; try { r = await Backend.importAccount(p.file, pass, { replace, remember: true }); } catch (e) { r = { ok: false, error: 'errGeneric' }; }
    this.setBusy('im-btn', false);
    if (!r.ok && r.error === 'needReplace') { $('im-err').textContent = ''; this.confirm(t('importReplaceTitle'), t('importReplaceMsg', { u: p.file.account.username }), t('importReplaceYes'), t('cancel'), () => this.doImportAccount(true)); return; }
    if (!r.ok) { $('im-err').textContent = t(r.error); return; }
    this.closeModal('modal-auth'); await this.applyAccount('profile'); toast(t('importDone'));
  },

  /* ---------- profile page ---------- */
  renderProfile() {
    const u = Backend.currentUser(), d = Store.data, R = d.ratings;
    $('pf-avatar').textContent = this.avatarGlyph(d.avatar); $('pf-name').textContent = this.myName();
    const ut = $('pf-user'); ut.textContent = u ? '@' + u.username : t('guestBadge'); ut.classList.toggle('guest', !u);
    let since = ''; if (u && u.created) { try { since = t('memberSince', { d: new Date(u.created).toLocaleDateString(LANG === 'fa' ? 'fa-IR' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric' }) }); } catch (_) { since = ''; } }
    $('pf-since').textContent = since;
    const games = R.bullet.games + R.blitz.games + R.rapid.games, wins = R.bullet.wins + R.blitz.wins + R.rapid.wins;
    $('pf-hero-stats').innerHTML = [[games, t('totalGames'), ''], [(games ? Math.round(wins / games * 100) : 0) + '%', t('winRate'), 'var(--green)'], [R.puzzles.elo, t('puzzleRating'), '#f7a531'], [d.puzzle.bestStreak, t('bestStreak'), '#5d9be0']]
      .map(([v, l, c]) => `<div class="hs"><div class="v mono"${c ? ` style="color:${c}"` : ''}>${esc(v)}</div><div class="l">${esc(l)}</div></div>`).join('');
    const rows = ['bullet', 'blitz', 'rapid'].map(k => { const r = R[k]; return `<tr><td style="font-weight:700">${esc(t(k))}</td><td class="mono">${r.elo}</td><td class="mono">${r.peak}</td><td class="mono">${r.games}</td><td class="mono">${r.games ? Math.round(r.wins / r.games * 100) : 0}%</td></tr>`; }).join('')
      + `<tr><td style="font-weight:700">${esc(t('puzzles'))}</td><td class="mono">${R.puzzles.elo}</td><td class="mono">${R.puzzles.peak}</td><td class="mono">${Puzzles.label()}</td><td class="mono">${esc(t('streak'))} ${d.puzzle.streak}</td></tr>`;
    $('pf-stats').innerHTML = `<thead><tr><th></th><th>${esc(t('rating'))}</th><th>${esc(t('peak'))}</th><th>${esc(t('totalGames'))}</th><th>${esc(t('winRate'))}</th></tr></thead><tbody>${rows}</tbody>`;
    this.paintProfileChart(this._pfCat || 'rapid');
    this.paintProfileGames();
    $('pf-dname').value = d.name || ''; $('pf-dname').placeholder = this.myName();
    this.renderAvatarGrid($('pf-av-grid'), d.avatar % AVATARS.length);
    $('pf-guest').classList.toggle('hidden', !!u); $('pf-pw-form').classList.toggle('hidden', !u); $('pf-acct-actions').classList.toggle('hidden', !u);
    $('pf-pw-user').value = u ? u.username : ''; $('pf-pw-err').textContent = '';
    this.renderAccountUI();
    this.loadCloudRatings();
    if (typeof Daily !== 'undefined') Daily.paintProfile();
  },
  paintProfileChart(cat) {
    this._pfCat = cat;
    document.querySelectorAll('#pf-chart-tabs button').forEach(b => b.classList.toggle('active', b.dataset.pfCat === cat));
    const hist = (Store.data.ratings[cat] && Store.data.ratings[cat].history) || [cat === 'puzzles' ? 1200 : 1500];
    const data = hist.length === 1 ? [hist[0], hist[0]] : hist;
    const mn = Math.min(...data) - 20, mx = Math.max(...data) + 20, span = Math.max(40, mx - mn);
    const pts = data.map((v, i) => `${(40 + i / (data.length - 1) * 370).toFixed(1)},${(135 - (v - mn) / span * 115).toFixed(1)}`).join(' ');
    const svg = document.getElementById('pf-chart'); if (!svg) return;
    svg.innerHTML = `<line x1="40" y1="20" x2="410" y2="20" stroke="#3a3734" stroke-dasharray="3 3"/><line x1="40" y1="78" x2="410" y2="78" stroke="#3a3734" stroke-dasharray="3 3"/><line x1="40" y1="135" x2="410" y2="135" stroke="#3a3734"/>
      <text x="4" y="24" fill="#8b8987" font-size="10">${Math.round(mx)}</text><text x="4" y="139" fill="#8b8987" font-size="10">${Math.round(mn)}</text>
      <polyline points="${pts}" fill="none" stroke="#81b64c" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>`;
  },
  gameRecordPgn(rec) {
    if (rec && rec.pgn) return rec.pgn;
    if (!rec || !Array.isArray(rec.moves) || !rec.moves.length) return '';
    const g = new GameState();
    for (const u of rec.moves) { const mv = Rules.parseUci(u); if (mv) g.move(mv); }
    const whiteWon = rec.res === 'W' ? rec.side !== 'b' : rec.res === 'L' ? rec.side === 'b' : null;
    const result = whiteWon == null ? '1/2-1/2' : whiteWon ? '1-0' : '0-1';
    return g.pgn({ White: rec.side === 'b' ? (rec.opp || 'White') : 'Player', Black: rec.side === 'b' ? 'Player' : (rec.opp || 'Black') }, result);
  },
  paintProfileGames() {
    const rows = Store.data.recent || [];
    const table = document.getElementById('pf-games'); if (!table) return;
    const can = typeof this.startReview === 'function';
    let whiteW = 0, whiteN = 0, blackW = 0, blackN = 0;
    rows.forEach(g => { if (g.side === 'b') { blackN++; if (g.res === 'W') blackW++; } else { whiteN++; if (g.res === 'W') whiteW++; } });
    const color = document.getElementById('pf-color-stats');
    if (color) color.textContent = `${t('asWhite')}: ${whiteN ? Math.round(whiteW / whiteN * 100) : 0}% (${whiteW}/${whiteN}) · ${t('asBlack')}: ${blackN ? Math.round(blackW / blackN * 100) : 0}% (${blackW}/${blackN})`;
    table.innerHTML = rows.length ? `<tbody>${rows.map((g, i) => `<tr>
      <td style="font-weight:700">${esc(g.opp || '')}</td>
      <td><span class="res ${g.res || ''}">${esc(g.res === 'W' ? t('win') : g.res === 'L' ? t('loss') : t('draw'))}</span></td>
      <td class="mono">${g.delta == null ? '—' : (g.delta >= 0 ? '+' : '') + g.delta}</td>
      <td class="mono hide-m">${esc(g.tc || '')}</td>
      <td class="mono hide-m">${esc(g.date || '')}</td>
      <td><button type="button" class="btn btn-sec btn-sm" data-replay="${i}">${esc(t('replay'))}</button>
      ${can ? `<button type="button" class="btn btn-sec btn-sm" data-analyze="${i}">${esc(t('review'))}</button>` : ''}
      <button type="button" class="btn btn-sec btn-sm" data-pgn="${i}">PGN</button></td></tr>`).join('')}</tbody>` : `<tbody><tr><td style="text-align:center;color:var(--dim);padding:16px">${esc(t('noGames'))}</td></tr></tbody>`;
  },
  openGameRecord(rec, analyze) {
    const g = new GameState();
    let ok = false;
    if (rec.pgn && g.loadPgn(rec.pgn)) ok = true;
    if (!g.length && Array.isArray(rec.moves)) { for (const u of rec.moves) { const mv = Rules.parseUci(u); if (mv) g.move(mv); } ok = g.length > 0; }
    if (!ok) { toast(t('invalidPgn')); return; }
    this.loadIntoAnalysis(g, rec.opp || '');
    this.A.viewPly = 0; this.refresh(false);
    if (analyze) this.startReview();
  },
  async loadCloudRatings() {
    const note = document.getElementById('pf-rating-note'); if (!note) return;
    const cloud = Backend.kind === 'supabase' && Backend.api && Backend.currentUser();
    if (!cloud) { note.classList.add('hidden'); return; }
    try {
      const rows = await Backend.api.rest('GET', 'player_ratings?select=category,rating,rd,games,wins,losses,draws,peak&user_id=eq.' + Backend.currentUser().id);
      note.classList.add('hidden');
      if (!Array.isArray(rows)) return;
      const by = {}; rows.forEach(r => { by[r.category] = r; });
      document.querySelectorAll('#pf-stats tbody tr').forEach(tr => {
        const name = tr.cells[0] && tr.cells[0].textContent;
        const cat = ['bullet', 'blitz', 'rapid', 'puzzles'].find(k => t(k) === name);
        const row = cat && by[cat];
        if (!row || !tr.cells[1]) return;
        tr.cells[1].textContent = Glicko2.show(row);
        if (tr.cells[2]) tr.cells[2].textContent = Glicko2.provisional(row) ? '?' : String(Math.round(row.peak));
      });
    } catch (e) {
      const blob = String((e && e.code) || '') + ' ' + String((e && e.message) || '');
      const denied = e && (e.status === 401 || e.status === 403 || blob.indexOf('42501') >= 0 || /permission denied/i.test(blob));
      if (denied) { note.classList.add('hidden'); return; }
      note.textContent = t('ratingServerPending');
      note.classList.remove('hidden');
    }
  },
  async doChangePassword() {
    const u = Backend.currentUser(); if (!u || this.authBusy) return;
    const cur = $('pf-pw-cur').value, nw = $('pf-pw-new').value, nw2 = $('pf-pw-new2').value;
    if (!cur || !nw || !nw2) { $('pf-pw-err').textContent = t('errFillAll'); return; }
    this.setBusy('pf-pw-btn', true); $('pf-pw-err').textContent = t('checking');
    let r; try { r = await Backend.changePassword(u.id, cur, nw, nw2); } catch (e) { r = { ok: false, error: 'errGeneric' }; }
    this.setBusy('pf-pw-btn', false);
    if (!r.ok) { $('pf-pw-err').textContent = t(r.error); return; }
    $('pf-pw-cur').value = $('pf-pw-new').value = $('pf-pw-new2').value = ''; $('pf-pw-err').textContent = ''; toast(t('pwChanged'));
  },
  async exportJson() { Store.save(); const u = Backend.currentUser(); return JSON.stringify(await Backend.exportAccount(u ? u.id : null, Store.data), null, 1); },
  async downloadExport() {
    const u = Backend.currentUser(), json = await this.exportJson();
    try {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      a.download = `chessmaster-${u ? u.username : 'guest'}-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a); a.click(); setTimeout(() => { try { URL.revokeObjectURL(a.href); } catch (_) { } a.remove(); }, 800);
      toast(t('exportDone'));
    } catch (_) { this.copyText(json); }
  },
  /** Generic password prompt; onOk(password) returns a Promise<{ok, error}>. */
  promptPassword(title, msg, okLabel, onOk) {
    $('pw-title').textContent = title; $('pw-msg').textContent = msg; $('pw-ok').textContent = okLabel; $('pw-input').value = ''; $('pw-err').textContent = '';
    this.pwCb = onOk; this.openModal('modal-pw'); setTimeout(() => { try { $('pw-input').focus({ preventScroll: true }); } catch (_) { } }, 30);
  },
  async submitPw() {
    if (!this.pwCb || this.authBusy) return; const v = $('pw-input').value; if (!v) { $('pw-err').textContent = t('errFillAll'); return; }
    this.setBusy('pw-ok', true); $('pw-err').textContent = t('checking');
    let r; try { r = await this.pwCb(v); } catch (e) { r = { ok: false, error: 'errGeneric' }; }
    this.setBusy('pw-ok', false);
    if (!r || !r.ok) { $('pw-err').textContent = t((r && r.error) || 'errGeneric'); return; }
    this.pwCb = null; this.closeModal('modal-pw');
  },
  deleteAccountFlow() {
    const u = Backend.currentUser(); if (!u) return;
    this.guardSwitch(() => this.promptPassword(t('deleteTitle'), t('deleteMsg', { u: u.username }), t('deleteYes'), async pw => {
      const r = await Backend.deleteAccount(u.id, pw);
      if (r.ok) { await this.applyAccount('home'); toast(t('accountDeleted')); }
      return r;
    }));
  },

  bindAccountUI() {
    const on = (id, fn) => $(id).addEventListener('click', fn);
    on('acct-chip', () => this.openAccounts()); on('tb-acct', () => this.openAccounts());
    on('ac-profile', () => { this.closeModal('modal-accounts'); this.show('profile'); });
    on('ac-login', () => { this.closeModal('modal-accounts'); this.guardSwitch(() => this.openAuth('login')); });
    on('ac-signup', () => { this.closeModal('modal-accounts'); this.guardSwitch(() => this.openAuth('signup')); });
    on('ac-logout', () => { this.closeModal('modal-accounts'); this.guardSwitch(async () => { await Backend.logOut(); await this.applyAccount('home'); toast(t('loggedOut')); }); });
    $('acct-list').addEventListener('click', e => { const r = e.target.closest('[data-acct]'); if (!r) return; const id = r.dataset.acct; if (id !== 'guest' && !(Backend.currentUser() && Backend.currentUser().id === id)) { this.guardSwitch(() => this.onAccountRow(id)); } else this.onAccountRow(id); });
    $('au-seg').addEventListener('click', e => { const b = e.target.closest('[data-au]'); if (b) this.setAuthTab(b.dataset.au); });
    document.querySelectorAll('[data-au-go]').forEach(b => b.addEventListener('click', () => this.setAuthTab(b.dataset.auGo)));
    on('au-guest', async () => { this.closeModal('modal-auth'); if (Backend.currentUser()) { await Backend.logOut(); await this.applyAccount('home'); } });
    $('au-login').addEventListener('submit', e => { e.preventDefault(); this.doLogin(); });
    $('au-signup').addEventListener('submit', e => { e.preventDefault(); this.doSignup(); });
    $('au-import').addEventListener('submit', e => { e.preventDefault(); this.doImportAccount(false); });
    $('su-av-grid').addEventListener('click', e => { const b = e.target.closest('[data-av]'); if (!b) return; this.suAvatar = +b.dataset.av; this.renderAvatarGrid($('su-av-grid'), this.suAvatar); });
    $('pf-av-grid').addEventListener('click', e => { const b = e.target.closest('[data-av]'); if (b) this.setAvatar(+b.dataset.av); });
    on('pf-avatar', () => this.setAvatar((Store.data.avatar + 1) % AVATARS.length));
    on('pf-dname-save', () => { const v = $('pf-dname').value.trim(); if (!v) { $('pf-dname').focus(); return; } this.setDisplayName(v); this.renderProfile(); toast(t('saved')); });
    $('pf-pw-form').addEventListener('submit', e => { e.preventDefault(); this.doChangePassword(); });
    on('pf-export', () => this.downloadExport());
    document.getElementById('pf-chart-tabs').addEventListener('click', e => { const b = e.target.closest('[data-pf-cat]'); if (b) this.paintProfileChart(b.dataset.pfCat); });
    document.getElementById('pf-games').addEventListener('click', e => {
      const replay = e.target.closest('[data-replay]'); const analyze = e.target.closest('[data-analyze]'); const pgn = e.target.closest('[data-pgn]');
      const idx = replay ? +replay.dataset.replay : analyze ? +analyze.dataset.analyze : pgn ? +pgn.dataset.pgn : -1;
      if (idx < 0) return;
      const rec = Store.data.recent[idx]; if (!rec) return;
      if (pgn) {
        const text = this.gameRecordPgn(rec); if (!text) { toast(t('invalidPgn')); return; }
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/x-chess-pgn' })); a.download = 'chessmaster-game.pgn'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
        return;
      }
      this.openGameRecord(rec, !!analyze);
    });
    document.getElementById('pf-download-all').addEventListener('click', () => {
      const text = (Store.data.recent || []).map(r => this.gameRecordPgn(r)).filter(Boolean).join('\n\n');
      if (!text) { toast(t('noGames')); return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/x-chess-pgn' })); a.download = 'chessmaster-games.pgn'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
    });
    on('pf-copy-export', async () => this.copyText(await this.exportJson()));
    on('pf-import', () => this.guardSwitch(() => this.openAuth('import')));
    on('pf-signup', () => this.guardSwitch(() => this.openAuth('signup')));
    on('pf-login', () => this.guardSwitch(() => this.openAuth('login')));
    on('pf-logout', () => this.guardSwitch(async () => { await Backend.logOut(); await this.applyAccount('home'); toast(t('loggedOut')); }));
    on('pf-delete', () => this.deleteAccountFlow());
    // clear stale errors as soon as the user edits a field
    for (const [form, err] of [['au-login', 'li-err'], ['au-signup', 'su-err'], ['au-import', 'im-err'], ['pf-pw-form', 'pf-pw-err'], ['pw-form', 'pw-err']]) $(form).addEventListener('input', () => { if (!this.authBusy) $(err).textContent = ''; });
    $('pw-form').addEventListener('submit', e => { e.preventDefault(); this.submitPw(); });
    on('pw-cancel', () => { this.pwCb = null; this.closeModal('modal-pw'); });
    // keep tabs in sync: another tab logged out/deleted the active account
    if (typeof Backend.onSessionLost === 'function') Backend.onSessionLost(async () => { await this.applyAccount('home'); toast(t('accountGone')); });
  }
});

/* ---- 11_selftest.js ---- */
/* ============================ 13. SELF-TEST (window.runChessSelfTest) ============================ */
window.runChessSelfTest = async function runChessSelfTest(opts = {}) {
  const results = []; const t0 = performance.now();
  const test = async (name, fn) => {
    try { const detail = await fn(); results.push({ test: name, status: 'PASS', detail: detail || '' }); }
    catch (e) { results.push({ test: name, status: 'FAIL', detail: e && e.message ? e.message : String(e) }); }
  };
  const assert = (c, msg) => { if (!c) throw new Error(msg || 'assertion failed'); };
  const play = (g, list) => { for (const m of list) { const r = g.move(m); assert(r, `illegal move ${JSON.stringify(m)} in ${g.fen}`); } return g; };
  const withTimeout = (p, ms, what) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(what + ' timed out after ' + ms + 'ms')), ms))]);

  await test('chess.js loaded (0.10.x API)', () => { assert(typeof Chess === 'function', 'Chess missing'); const c = new Chess(); assert(typeof c.in_threefold_repetition === 'function'); return `${c.moves().length} opening moves`; });
  await test('DOM: all required element IDs exist', () => {
    const ids = ['board', 'evalbar', 'eval-fill', 'eval-top', 'eval-bot', 'top-clock', 'bot-clock', 'top-name', 'bot-name', 'top-cap', 'bot-cap', 'movelist', 'op-eco', 'op-name', 'panel-setup', 'panel-game', 'panel-puzzles',
      'act-takeback', 'act-hint', 'act-draw', 'act-resign', 'act-review', 'act-new', 'nav-first', 'nav-prev', 'nav-next', 'nav-last', 'btn-flip', 'btn-io', 'modal-io', 'modal-gameover', 'modal-settings', 'modal-confirm', 'io-fen', 'io-pgn', 'io-input',
      'pz-rating', 'pz-streak', 'pz-hint', 'pz-next', 'pz-filter', 'review-wrap', 'engine-lines', 'btn-start', 'bot-grid', 'theme-grid', 'pieceset-grid', 'recent-body', 'elo-chart',
      'acct-chip', 'tb-acct', 'modal-accounts', 'modal-auth', 'modal-pw', 'view-profile', 'li-user', 'li-pass', 'su-user', 'su-pass', 'su-pass2', 'im-file', 'pf-stats', 'pf-pw-form', 'pf-export', 'pf-delete'];
    const missing = ids.filter(id => !document.getElementById(id)); assert(!missing.length, 'missing: ' + missing.join(', ')); return ids.length + ' ids';
  });
  await test('Castling kingside (O-O) moves king and rook', () => {
    const g = new GameState('r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1'); const p = g.move({ from: 'e1', to: 'g1' });
    assert(p && p.san === 'O-O', 'O-O not played'); assert(g.chess.get('f1').type === 'r' && g.chess.get('g1').type === 'k', 'rook/king misplaced'); return p.san;
  });
  await test('Castling queenside (O-O-O)', () => { const g = new GameState('r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R b KQkq - 0 1'); const p = g.move({ from: 'e8', to: 'c8' }); assert(p && p.san === 'O-O-O'); assert(g.chess.get('d8').type === 'r'); return p.san; });
  await test('Castling forbidden through an attacked square / out of check', () => {
    const g = new GameState('4k3/8/8/8/8/8/5r2/4K2R w K - 0 1'); assert(!g.legalFrom('e1').some(m => m.to === 'g1'), 'castled through attacked f1');
    const g2 = new GameState('4k3/8/8/8/8/8/4r3/4K2R w K - 0 1'); assert(!g2.legalFrom('e1').some(m => m.to === 'g1'), 'castled out of check'); return 'ok';
  });
  await test('Castling rights lost after king moved and returned', () => {
    const g = play(new GameState('r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1'), [{ from: 'e1', to: 'f1' }, { from: 'a7', to: 'a6' }, { from: 'f1', to: 'e1' }, { from: 'a6', to: 'a5' }]);
    assert(!g.legalFrom('e1').some(m => m.to === 'g1' || m.to === 'c1'), 'castling still allowed'); return g.fen.split(' ')[2];
  });
  await test('En passant capture removes the pawn (and expires next move)', () => {
    const g = play(new GameState(), ['e4', 'a6', 'e5', 'd5']); const p = g.move({ from: 'e5', to: 'd6' });
    assert(p && p.flags.includes('e') && p.san === 'exd6', 'ep not played'); assert(!g.chess.get('d5'), 'captured pawn still on d5');
    const g2 = play(new GameState(), ['e4', 'a6', 'e5', 'd5', 'Nf3', 'a5']); assert(!g2.legalFrom('e5').some(m => m.to === 'd6'), 'ep did not expire'); return p.san;
  });
  await test('Promotion: queen, under-promotion, and missing piece is rejected', () => {
    const g = new GameState('8/4P1k1/8/8/8/8/6K1/8 w - - 0 1');
    assert(g.move({ from: 'e7', to: 'e8' }) === null, 'promotion without piece accepted');
    const q = g.clone().move({ from: 'e7', to: 'e8', promotion: 'q' }); assert(q && q.san.startsWith('e8=Q'), 'queen promo failed');
    const n = g.move({ from: 'e7', to: 'e8', promotion: 'n' }); assert(n && n.san.startsWith('e8=N'), 'knight promo failed'); return q.san + ' / ' + n.san;
  });
  await test('Pins: absolutely pinned piece cannot leave the line', () => { const g = new GameState('4k3/4r3/8/8/8/8/4B3/4K3 w - - 0 1'); assert(g.legalFrom('e2').length === 0, 'pinned bishop moved'); return 'ok'; });
  await test('Double check: only king moves are legal', () => { const g = new GameState('4k3/8/8/8/3Q4/3n4/8/r3K3 w - - 0 1'); assert(g.chess.in_check(), 'not in check'); const ms = g.allLegal(); assert(ms.length && ms.every(m => m.piece === 'k'), 'non-king move allowed: ' + ms.filter(m => m.piece !== 'k').map(m => m.san)); return ms.length + ' king moves'; });
  await test('Checkmate detection (Fool\'s mate)', () => { const g = play(new GameState(), ['f3', 'e5', 'g4', 'Qh4#']); const s = g.status(); assert(s.over && s.reason === 'checkmate' && s.result === '0-1'); return s.result; });
  await test('Stalemate detection', () => { const g = new GameState('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'); const s = g.status(); assert(s.over && s.reason === 'stalemate', JSON.stringify(s)); return 'ok'; });
  await test('Threefold repetition', () => { const g = play(new GameState(), ['Nf3', 'Nf6', 'Ng1', 'Ng8', 'Nf3', 'Nf6', 'Ng1', 'Ng8']); const s = g.status(); assert(s.over && s.reason === 'threefold', JSON.stringify(s)); return 'ok'; });
  await test('Insufficient material (K+B vs K)', () => { const g = new GameState('8/8/4k3/8/8/2B5/8/4K3 w - - 0 1'); assert(g.status().reason === 'insufficient'); return 'ok'; });
  await test('50-move rule', () => { const g = new GameState('8/8/4k3/8/8/2R5/8/4K3 w - - 99 80'); g.move({ from: 'c3', to: 'c4' }); assert(g.status().reason === 'fifty', JSON.stringify(g.status())); return 'ok'; });
  await test('Flag-fall vs insufficient material is a draw', () => { assert(!Rules.canMate('8/8/4k3/8/8/8/8/2B1K3 w - - 0 1', 'w')); assert(Rules.canMate('8/8/4k3/8/8/8/P7/4K3 w - - 0 1', 'w')); return 'ok'; });
  await test('FEN validation rejects bad positions', () => { assert(!Rules.validateFen('8/8/8/8/8/8/8/8 w - - 0 1').ok); assert(!Rules.validateFen('rnbqkbnr/pppppppp/8/8 w').ok); assert(Rules.validateFen(CFG.START_FEN).ok); return 'ok'; });
  await test('PGN export → import round-trip (with headers)', () => {
    const g = play(new GameState(), ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6']);
    const pgn = g.pgn({ White: 'Tester', Black: 'Bot' }, '*'); assert(/\[White "Tester"\]/.test(pgn) && pgn.includes('1. e4 c5'), 'bad PGN text');
    const g2 = new GameState(); assert(g2.loadPgn(pgn), 'import failed'); assert(g2.fen === g.fen && g2.length === 10, 'position mismatch'); return g2.length + ' plies';
  });
  await test('PGN from a custom FEN keeps SetUp/FEN', () => { const g = new GameState('8/4P1k1/8/8/8/8/6K1/8 w - - 0 1'); g.move({ from: 'e7', to: 'e8', promotion: 'q' }); const pgn = g.pgn(); assert(pgn.includes('[FEN "8/4P1k1') && pgn.includes('[SetUp "1"]')); const g2 = new GameState(); assert(g2.loadPgn(pgn) && g2.fen === g.fen); return 'ok'; });
  await test('Opening detection (ECO dictionary)', () => {
    const g = play(new GameState(), ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6']); const o = Openings.forGame(g, g.length);
    assert(o && /Najdorf/.test(o.name), 'got ' + (o && o.name)); const q = Openings.forGame(play(new GameState(), ['d4', 'd5', 'c4', 'e6']), 4); assert(q && /Queen's Gambit Declined/.test(q.name), 'QGD got ' + (q && q.name));
    return `${o.eco} ${o.name} · ${Openings.map.size} positions`;
  });
  await test('Puzzle set integrity (every solution replayed with chess.js)', () => { const bad = Puzzles.verifyAll(); assert(!bad.length, 'bad puzzles: ' + bad.join(',')); const th = {}; PUZZLES.forEach(p => th[p.theme] = (th[p.theme] || 0) + 1); return PUZZLES.length + ' puzzles ' + JSON.stringify(th); });
  await test('Premove geometry helper', () => { const d = premoveDests(CFG.START_FEN, 'g1', 'w'); assert(d.includes('f3') && d.includes('h3') && d.includes('e2'), d.join(',')); return d.join(' '); });

  /* ---------- accounts: run against an isolated in-memory registry so real accounts are never touched ---------- */
  const memStore = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), dump: () => [...m.values()].join('\n') }; };
  const hex = u => Array.from(u, b => b.toString(16).padStart(2, '0')).join('');
  await test('Accounts: PBKDF2-SHA256 (pure JS) matches RFC test vectors and WebCrypto', async () => {
    const e = s => utf8(s);
    assert(hex(CryptoJS256.sha256(e('abc'))) === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad', 'sha256(abc)');
    assert(hex(await CryptoJS256.pbkdf2(e('password'), e('salt'), 1)) === '120fb6cffcf8b32c43e7225256c4f837a86548c92ccc35480805987cb70be17b', 'pbkdf2 c=1');
    assert(hex(await CryptoJS256.pbkdf2(e('password'), e('salt'), 4096)) === 'c5e478d59288c841aa530db6845c4c8d962893a001ce4e11a4963873aa98134a', 'pbkdf2 c=4096');
    let wc = 'n/a (no crypto.subtle here)';
    if (PasswordHash.webCrypto) { const salt = B64.enc(PasswordHash.randomSalt()); const a = await PasswordHash.derive('pässwörd', salt, 3000), b = await PasswordHash.derive('pässwörd', salt, 3000, true); assert(a.hash === b.hash, 'WebCrypto vs JS mismatch'); wc = a.impl + ' = js'; }
    return 'RFC vectors ok · ' + wc;
  });
  await test('Accounts: sign-up validation (unique case-insensitive usernames, length, confirm)', async () => {
    const A = makeAccounts(memStore(), { iter: 500 }); A.boot();
    const r1 = await A.signup({ username: 'Alice', password: 'secret1', confirm: 'secret1' }); assert(r1.ok, 'signup failed ' + r1.error);
    const bad = [[{ username: 'alice', password: 'secret1', confirm: 'secret1' }, 'errUserTaken'], [{ username: 'ab', password: 'secret1', confirm: 'secret1' }, 'errUserLen'], [{ username: 'bad name', password: 'secret1', confirm: 'secret1' }, 'errUserChars'], [{ username: 'guest', password: 'secret1', confirm: 'secret1' }, 'errUserReserved'], [{ username: 'bob', password: '123', confirm: '123' }, 'errPwShort'], [{ username: 'bob', password: 'secret1', confirm: 'secret2' }, 'errPwMatch']];
    for (const [args, code] of bad) { const r = await A.signup(args); assert(!r.ok && r.error === code, `${JSON.stringify(args.username)} → ${r.error}, expected ${code}`); }
    assert(A.meta.users.length === 1, 'invalid sign-ups must not create accounts'); return '1 created, 6 rejected';
  });
  await test('Accounts: passwords are never stored in plain text', async () => {
    const st = memStore(), A = makeAccounts(st, { iter: 500 }); A.boot();
    await A.signup({ username: 'carol', password: 'Tr0ub4dor&3', confirm: 'Tr0ub4dor&3' });
    assert(!st.dump().includes('Tr0ub4dor&3'), 'plain password found in storage'); const c = A.find('CAROL').cred;
    assert(c.algo === 'PBKDF2-SHA256' && B64.dec(c.salt).length === 16 && B64.dec(c.hash).length === 32, 'credential shape'); return 'salted PBKDF2 only';
  });
  await test('Accounts: log in (wrong / right password, case-insensitive) + lockout', async () => {
    const A = makeAccounts(memStore(), { iter: 500 }); A.boot();
    await A.signup({ username: 'Dave', password: 'hunter22', confirm: 'hunter22', remember: false }); A.logout();
    const w = await A.login('dave', 'hunter23'); assert(!w.ok && w.error === 'errBadLogin' && !A.current, 'wrong password accepted');
    const nu = await A.login('nobody', 'hunter22'); assert(!nu.ok && nu.error === 'errBadLogin', 'unknown user');
    const ok = await A.login('DAVE', 'hunter22', true); assert(ok.ok && A.current && A.current.username === 'Dave', 'right password rejected');
    assert(A.meta.lastUser === A.current.id, 'remember me not stored');
    A.logout(); for (let i = 0; i < 3; i++) await A.login('dave', 'nope');
    const lk = await A.login('dave', 'hunter22'); assert(!lk.ok && lk.error === 'errLocked' && lk.wait > 0, 'no lockout after 3 failures');
    return 'wrong rejected, right accepted, locked ' + lk.wait + 's';
  });
  await test('Accounts: ratings, settings and games are isolated per user (and from guest)', async () => {
    const A = makeAccounts(memStore(), { iter: 500 }); A.boot();
    const a = (await A.signup({ username: 'erin', password: 'passw0rd', confirm: 'passw0rd' })).user;
    const b = (await A.signup({ username: 'frank', password: 'passw0rd', confirm: 'passw0rd' })).user;
    const da = A.loadData(a.id); da.ratings.blitz.elo = 1555; da.settings.theme = 'blue'; da.settings.lang = 'en'; da.settings.sound = false; da.recent.unshift({ opp: 'X', res: 'W', tc: '3+2', delta: 9, date: 'today', pgn: '1. e4 *' }); da.puzzle.streak = 7; A.saveData(a.id, da);
    const db = A.loadData(b.id), dg = A.loadData(null), da2 = A.loadData(a.id);
    assert(da2.ratings.blitz.elo === 1555 && da2.settings.theme === 'blue' && da2.recent.length === 1 && da2.puzzle.streak === 7, 'A data not persisted');
    for (const [nm, d] of [['B', db], ['guest', dg]]) assert(d.ratings.blitz.elo === 1500 && d.settings.theme === 'green' && d.settings.sound === true && d.recent.length === 0 && d.puzzle.streak === 0, nm + ' was affected by A');
    assert(A.dataKey(a.id) !== A.dataKey(b.id) && A.dataKey(a.id) !== A.dataKey(null), 'namespaces collide');
    return 'A changed · B + guest untouched';
  });
  await test('Accounts: first account can adopt pre-accounts (guest) progress', async () => {
    const st = memStore(); const legacy = Store.defaults(); legacy.ratings.rapid.elo = 1333; legacy.ratings.rapid.games = 5; st.setItem(CFG.STORE_KEY, JSON.stringify(legacy));
    const A = makeAccounts(st, { iter: 500 }); A.boot();
    assert(A.loadData(null).ratings.rapid.elo === 1333 && A.guestHasProgress(), 'legacy profile not migrated to guest');
    const u = (await A.signup({ username: 'gina', password: 'passw0rd', confirm: 'passw0rd', adoptGuest: true })).user;
    assert(A.loadData(u.id).ratings.rapid.elo === 1333 && A.loadData(null).ratings.rapid.elo === 1500, 'adoption failed'); return 'legacy → guest → first account';
  });
  await test('Accounts: change password, log out, delete account', async () => {
    const st = memStore(), A = makeAccounts(st, { iter: 500 }); A.boot();
    const u = (await A.signup({ username: 'hank', password: 'oldpass1', confirm: 'oldpass1' })).user;
    assert(!(await A.changePassword(u.id, 'WRONG', 'newpass1', 'newpass1')).ok, 'change with wrong current password');
    assert((await A.changePassword(u.id, 'oldpass1', 'newpass1', 'newpass1')).ok, 'change failed');
    A.logout(); assert(!A.current && !A.meta.lastUser, 'logout did not clear session');
    assert(!(await A.login('hank', 'oldpass1')).ok && (await A.login('hank', 'newpass1')).ok, 'new password not effective');
    assert(!(await A.deleteAccount(u.id, 'bad')).ok, 'delete without correct password');
    assert((await A.deleteAccount(u.id, 'newpass1')).ok && !A.find('hank') && !A.current && st.getItem(A.dataKey(u.id)) === null, 'delete incomplete');
    return 'changed · logged out · deleted';
  });
  await test('Accounts: export → import round trip (another device)', async () => {
    const A = makeAccounts(memStore(), { iter: 500 }); A.boot();
    const u = (await A.signup({ username: 'Ivy', displayName: 'Ivy Q', password: 'movepass', confirm: 'movepass', avatar: 3 })).user;
    const d = A.loadData(u.id); d.ratings.bullet.elo = 1777; d.settings.pieces = 'classic'; d.puzzle.solved = ['abc12']; A.saveData(u.id, d);
    const json = JSON.stringify(A.exportAccount(u.id)); assert(!json.includes('movepass'), 'export leaks password');
    const B = makeAccounts(memStore(), { iter: 500 }); B.boot(); const p = B.parseExport(json); assert(p.ok, 'parse ' + p.error);
    assert(!(await B.importAccount(p.file, 'wrong!!')).ok, 'import accepted wrong password');
    const r = await B.importAccount(p.file, 'movepass'); assert(r.ok, 'import failed ' + r.error);
    const d2 = B.loadData(r.user.id); assert(d2.ratings.bullet.elo === 1777 && d2.settings.pieces === 'classic' && d2.puzzle.solved[0] === 'abc12' && r.user.displayName === 'Ivy Q' && r.user.avatar === 3, 'data mismatch after import');
    B.logout(); assert((await B.login('ivy', 'movepass')).ok, 'login after import');
    assert((await B.importAccount(p.file, 'movepass')).error === 'needReplace', 'existing account not protected');
    const C = makeAccounts(memStore(), { iter: 500 }); C.boot(); await C.signup({ username: 'ivy', password: 'other123', confirm: 'other123' });
    assert((await C.importAccount(p.file, 'movepass')).error === 'errImportTaken', 'different account with same name overwritten');
    assert(!B.parseExport('{"nope":1}').ok && !B.parseExport('not json').ok, 'bad files accepted'); return 'round trip ok · conflicts guarded';
  });
  await test('Accounts: pure-JS fallback stores its own iteration count; boot needs no hashing', async () => {
    const was = PasswordHash.subtleBroken; PasswordHash.subtleBroken = true;
    try {
      const c = await PasswordHash.create('fallback1', 120000); assert(c.impl === 'js' && c.iter === CFG.PBKDF2_ITER_JS, 'js cred iter ' + c.iter + ' ' + c.impl);
      assert(await PasswordHash.verify('fallback1', c) && !(await PasswordHash.verify('fallback2', c)), 'verify with stored iter');
    } finally { PasswordHash.subtleBroken = was; }
    let hashed = 0; const orig = PasswordHash.derive; PasswordHash.derive = function () { hashed++; return orig.apply(this, arguments); };
    try { const st = memStore(); const A = makeAccounts(st, { iter: 500 }); A.boot(); await A.signup({ username: 'boot1', password: 'bootpass', confirm: 'bootpass', remember: true }); hashed = 0; const B = makeLocalBackend(makeAccounts(st, { iter: 500 })); const u = await B.init(); await B.getUserData(u && u.id); assert(u && u.username === 'boot1' && hashed === 0, 'remember-me boot hashed ' + hashed + 'x'); }
    finally { PasswordHash.derive = orig; }
    return 'js iter ' + CFG.PBKDF2_ITER_JS + ' stored · auto-login without crypto';
  });
  await test('Backend adapter: interface + local backend round trip', async () => {
    assertBackend(Backend); const B = makeLocalBackend(makeAccounts(memStore(), { iter: 500 }));
    assert(B.kind === 'local' && B.capabilities && !B.capabilities.cloud, 'capabilities');
    assert((await B.init()) === null && B.currentUser() === null, 'fresh backend has a session');
    const su = await B.signUp({ username: 'Zed', password: 'zedpass1', confirm: 'zedpass1', avatar: 2 }); assert(su.ok && su.user.username === 'Zed' && !('cred' in su.user), 'signUp leaks cred / failed');
    const d = await B.getUserData(su.user.id); d.settings.theme = 'ice'; await B.saveUserData(su.user.id, d);
    const g = { id: 'gtest1', opp: 'Bot', res: 'W' }; await B.saveGame(su.user.id, g); await B.saveGame(su.user.id, g);
    const games = await B.listGames(su.user.id); assert(games.length === 1 && games[0].id === 'gtest1', 'saveGame not idempotent: ' + games.length);
    assert((await B.getUserData(null)).settings.theme !== 'ice', 'user settings leaked to guest');
    await B.logOut(); assert(B.currentUser() === null, 'logOut'); assert(!(await B.logIn('zed', 'nope!!')).ok, 'wrong pw accepted');
    const li = await B.logIn('ZED', 'zedpass1'); assert(li.ok && B.currentUser().id === su.user.id, 'logIn');
    assert((await B.getUserData(li.user.id)).settings.theme === 'ice', 'data not persisted'); assert((await B.listAccounts()).length === 1, 'listAccounts');
    let threw = false; try { assertBackend({ init() { } }); } catch (_) { threw = true; } assert(threw, 'incomplete backend accepted');
    return BACKEND_METHODS.length + ' methods · games idempotent · isolated';
  });
  await test('Glicko-2 matches Glickman\'s worked example', () => {
    const r = Glicko2.update({ rating: 1500, rd: 200, vol: 0.06 }, [
      { rating: 1400, rd: 30, score: 1 },
      { rating: 1550, rd: 100, score: 0 },
      { rating: 1700, rd: 300, score: 0 }
    ]);
    assert(Math.abs(r.rating - 1464.06) < 0.02, 'rating ' + r.rating);
    assert(Math.abs(r.rd - 151.52) < 0.02, 'rd ' + r.rd);
    assert(Math.abs(r.vol - 0.05999) < 0.0001, 'vol ' + r.vol);
    assert(Glicko2.provisional({ rd: 350 }) && !Glicko2.provisional({ rd: 80 }) && Glicko2.show({ rating: 1500, rd: 350 }) === '?', 'provisional');
    return r.rating.toFixed(2) + ' / RD ' + r.rd.toFixed(2);
  });
  await test('Ratings: unplayed 800 seed becomes 1500; played ratings move once and keep their games', () => {
    const fresh = Store.normalize(null);
    assert(fresh.ratings.rapid.elo === 1500 && fresh.ratings.rapid.rd === 350 && fresh.ratings.puzzles.elo === 1200, 'fresh start ' + fresh.ratings.rapid.elo);
    const old = { ratings: {
      blitz: { elo: 800, peak: 800, games: 0, wins: 0, delta: 0, history: [800] },
      rapid: { elo: 1333, peak: 1400, games: 5, wins: 3, delta: 8, history: [800, 900, 1333] },
      puzzles: { elo: 1288, peak: 1300, games: 4, wins: 3, history: [1200, 1288] }
    } };
    const m = Store.normalize(JSON.parse(JSON.stringify(old)));
    assert(m.ratings.blitz.elo === 1500 && m.ratings.blitz.games === 0 && m.ratings.blitz.history[0] === 1500 && m.ratings.blitz.rd === 350, 'seed not migrated');
    assert(m.ratings.rapid.elo === 2033 && m.ratings.rapid.peak === 2100 && m.ratings.rapid.games === 5 && m.ratings.rapid.wins === 3 && m.ratings.rapid.history.join(',') === '1500,1600,2033', 'played rating ' + m.ratings.rapid.elo + ' ' + m.ratings.rapid.history);
    assert(m.ratings.puzzles.elo === 1288 && m.ratings.puzzles.games === 4, 'puzzle rating was shifted');
    const again = Store.normalize(JSON.parse(JSON.stringify(m)));
    assert(again.ratings.rapid.elo === 2033 && again.ratings.blitz.elo === 1500, 'migration ran twice');
    assert(leagueOf(1500).label.indexOf('Bronze') >= 0 || leagueOf(1500).label.indexOf('برنز') >= 0, 'new player league ' + leagueOf(1500).label);
    return '1500 start · 1333 → 2033 once · puzzles kept';
  });
  await test('Review model: win% and accuracy curve', () => {
    assert(Math.abs(Review.winPct({ type: 'cp', value: 0 }) - 50) < 1e-9); assert(Review.winPct({ type: 'mate', value: 3 }) === 100); assert(Review.moveAccuracy(0) > 99.9 && Review.moveAccuracy(40) < 20);
    const sac = { piece: 'q', color: 'w', to: 'h7', fenAfter: 'r1b2rk1/pp3ppQ/2n5/8/8/8/PPP2PPP/R1B1K2R b KQ - 0 1', captured: 'p' }; assert(Review.isSacrifice(sac), 'queen sac not detected');
    const fen = CFG.START_FEN;
    const miss = { color: 'w', uci: 'a2a3', fenBefore: fen, fenAfter: fen, piece: 'p', san: 'a3', to: 'a3' };
    const mateBefore = { score: { type: 'mate', value: 1 }, best: 'f3f7', second: null };
    const dumped = { score: { type: 'cp', value: 20 }, best: null };
    assert(Review.classify(miss, mateBefore, dumped, 24, null).cls === 'blunder', 'missed mate');
    const hit = { color: 'w', uci: 'f3f7', fenBefore: fen, fenAfter: fen, piece: 'q', san: 'Qxf7', to: 'f7' };
    assert(Review.classify(hit, mateBefore, { score: { type: 'mate', value: 1 }, terminal: 'mate', best: null }, 24, null).cls === 'best', 'top move');
    const tiny = Review.classify(miss, { score: { type: 'cp', value: 80 }, best: 'e2e4', second: { type: 'cp', value: 40 } }, { score: { type: 'cp', value: 30 }, best: null }, 24, null);
    assert(tiny.cls === 'excellent' || tiny.cls === 'good' || tiny.cls === 'inaccuracy', 'small loss class ' + tiny.cls);
    return 'ok';
  });
  await test('Daily puzzle uses the Tehran day, one slot, and a streak that a missed day resets', () => {
    assert(Daily.dayKey(new Date('2026-12-01T20:29:00Z')) === '2026-12-01', 'before Tehran midnight');
    assert(Daily.dayKey(new Date('2026-12-01T20:30:00Z')) === '2026-12-02', 'after Tehran midnight');
    const slot = Daily.slot('2026-12-01', 19998);
    assert(slot === Daily.slot('2026-12-01', 19998) && slot !== Daily.slot('2026-12-02', 19998), 'slot not stable');
    assert(Daily.streak({ '2026-12-01': 'solved' }, '2026-12-02') === 1, 'streak still alive today');
    assert(Daily.streak({ '2026-12-01': 'solved' }, '2026-12-03') === 0, 'missed day did not reset');
    assert(Daily.streak({ '2026-12-01': 'solved', '2026-12-02': 'failed' }, '2026-12-02') === 0, 'failure did not end the streak');
    assert(Daily.apply({ '2026-12-01': 'solved' }, '2026-12-01', 'failed')['2026-12-01'] === 'solved', 'second result replaced the first');
    assert(Daily.best({ '2026-12-01': 'solved', '2026-12-02': 'solved', '2026-12-04': 'solved' }) === 2, 'best streak');
    return 'Tehran slot ' + slot;
  });
  await test('Clock: countdown, increment and flag detection', async () => {
    let flagged = null; const ck = new ChessClock({ onFlag: c => { flagged = c; } }); ck.setup(1, 2); ck.ms = { w: 600, b: 600 };
    ck.start('w'); await sleep(250); const rem = ck.remaining('w'); assert(rem < 450 && rem > 200, 'w remaining ' + rem.toFixed(0));
    ck.punch('w'); assert(ck.ms.w > 2000, 'increment not applied: ' + ck.ms.w.toFixed(0)); assert(ck.running === 'b');
    await withTimeout(new Promise(r => { const iv = setInterval(() => { if (flagged) { clearInterval(iv); r(); } }, 20); }), 2500, 'flag');
    assert(flagged === 'b', 'flag not detected'); ck.stop(); return `w after inc ${(ck.ms.w / 1000).toFixed(2)}s, b flagged`;
  });
  await test('Engine responds with a legal best move (non-blocking)', async () => {
    const kind = await withTimeout(Engines.player.init(), 30000, 'engine init');
    assert(kind === 'stockfish' || kind === 'builtin', 'no engine');
    const fen = 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 2 3';
    const r = await withTimeout(Engines.player.search({ fen, depth: 8, movetime: 1500, skill: 20 }), 20000, 'search');
    assert(r.bestmove, 'no bestmove'); const c = new Chess(fen); assert(c.move(Rules.parseUci(r.bestmove)), 'illegal bestmove ' + r.bestmove);
    return `${kind}${Engines.player.thread === 'main' ? ' (main-thread, time-sliced)' : ''}: bestmove ${r.bestmove}${r.bestmove === 'f3f7' ? ' (finds Qxf7#)' : ''}`;
  });
  await test('Engine: cancelling mid-search never desyncs (stale result discarded)', async () => {
    const e = Engines.player; await e.init();
    const p1 = e.search({ fen: CFG.START_FEN, movetime: 3000, skill: 20 }); await sleep(120); e.cancelAll();
    const p2 = e.search({ fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', depth: 6, movetime: 1500, skill: 20 });
    const [r1, r2] = await withTimeout(Promise.all([p1, p2]), 20000, 'cancel/search');
    assert(r1.cancelled, 'first search not marked cancelled'); assert(!r2.cancelled && r2.bestmove === 'd1d8', 'second search wrong: ' + r2.bestmove); return 'r1 cancelled, r2 = ' + r2.bestmove;
  });
  await test('Mate score reported as M# by the engine', async () => {
    const e = Engines.analyst; await withTimeout(e.init(), 30000, 'analyst init');
    const r = await withTimeout(e.search({ fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', depth: 6, movetime: 1500 }), 20000, 'mate search');
    const l = r.lines[0]; assert(l && l.score.type === 'mate' && l.score.value === 1, 'score ' + JSON.stringify(l && l.score)); App.scheduleEval(); return fmtScore(l.score);
  });

  const passed = results.filter(r => r.status === 'PASS').length, failed = results.length - passed;
  const ms = Math.round(performance.now() - t0);
  if (!opts.quiet) {
    console.log(`%c ChessMaster Pro self-test: ${passed}/${results.length} PASS ${failed ? `(${failed} FAIL)` : ''} in ${ms}ms `, `background:${failed ? '#ca3431' : '#81b64c'};color:#fff;font-weight:bold;padding:2px 6px;border-radius:3px`);
    for (const r of results) console.log(`${r.status === 'PASS' ? '✅ PASS' : '❌ FAIL'}  ${r.test}${r.detail ? '  — ' + r.detail : ''}`);
  }
  return { passed, failed, total: results.length, ms, engine: Engines.player.kind, results };
};

/* ---- 14_online.js ---- */
/* ============================ 14. ONLINE PLAY (matchmaking, friend link, synced clocks) ============================
   Live games go through Supabase RPCs. Both clients validate with chess.js; the server
   rejects illegal moves too. Premoves, hints and the live engine are off for these games. */
const Online = {
  waiting: false, stopWait: false, pollTimer: null, unlisten: null, lastVersion: -1, pending: false,
  install() {
    const wrap = (name, fn) => { const prev = App[name].bind(App); App[name] = function () { return fn.call(this, prev, arguments); }; };
    wrap('startGame', function (prev, args) {
      const opts = args[0] || {};
      if (opts.onlineGame) return Online.attach(opts.onlineGame);
      if (Store.data.setup.mode === 'online' && !opts.quick) {
        if (this._onlineRematch) { this._onlineRematch = false; return Online.rematch(); }
        return Online.findMatch();
      }
      return prev(opts);
    });
    wrap('playMove', function (prev, args) {
      if (this.P && this.P.mode === 'online' && this.P.started && !this.P.over && !args[1]) return Online.userMove(args[0]);
      return prev(args[0], args[1]);
    });
    wrap('premoveColor', function (prev) { if (this.P && this.P.mode === 'online') return null; return prev(); });
    wrap('hint', function (prev) { if (this.P && this.P.mode === 'online' && this.P.started && !this.P.over) { toast(t('onlineNoHelp')); return; } return prev(); });
    wrap('takeback', function (prev) { if (this.P && this.P.mode === 'online') { toast(t('onlineNoTakeback')); return; } return prev(); });
    wrap('offerDraw', function (prev) { if (this.P && this.P.mode === 'online') return Online.offerDraw(); return prev(); });
    wrap('resign', function (prev) { if (this.P && this.P.mode === 'online') return Online.resign(); return prev(); });
    wrap('onFlag', function (prev, args) { if (this.P && this.P.mode === 'online') { Online.pulse(); return; } return prev(args[0]); });
    wrap('runEval', function (prev) {
      if (this.view === 'play' && this.P && this.P.mode === 'online' && this.P.started && !this.P.over) return;
      return prev();
    });
    wrap('layout', function (prev) {
      prev();
      if (this.view === 'play' && this.P && this.P.mode === 'online' && this.P.started && !this.P.over) $('evalbar').classList.add('hidden');
    });
    wrap('renderSetup', function (prev) {
      prev();
      const online = Store.data.setup.mode === 'online';
      const box = document.getElementById('online-opts'); if (box) box.classList.toggle('hidden', !online);
      const span = document.querySelector('#btn-start span');
      if (span) span.textContent = online ? t('findMatch') : t('startGame');
    });
    wrap('renderGamePanel', function (prev) {
      prev();
      const P = this.P;
      if (this.view === 'play' && P && P.mode === 'online') {
        const tc = P.tc[0] ? `${P.tc[0] / 60 >= 1 && P.tc[0] % 60 === 0 ? P.tc[0] / 60 : P.tc[0] + 's'} | ${P.tc[1]}` : '∞';
        let title = t('online') + ' · ' + tc;
        if (P.over && P.result) title += ' · ' + P.result.result.replace('1/2-1/2', '½-½');
        $('game-title').textContent = title;
        $('act-takeback').disabled = true; $('act-hint').disabled = true;
        $('chat').classList.add('hidden');
      }
    });
    wrap('playerFor', function (prev, args) {
      const color = args[0]; const P = this.P;
      if (this.view === 'play' && P && P.mode === 'online' && P.online) {
        const o = P.online;
        const mine = color === P.userColor;
        const name = color === 'w' ? o.whiteName : o.blackName;
        const rating = color === 'w' ? o.whiteRating : o.blackRating;
        return { name: mine ? this.myName() : (name || t('opponent')), rating: rating || '', av: mine ? AVATARS[Store.data.avatar % AVATARS.length] : (color === 'w' ? '♔' : '♚') };
      }
      return prev(color);
    });
    wrap('applyAccount', async function (prev, args) {
      const r = await prev(args[0]);
      if (Backend.currentUser() && Online.cloudOn() && new URLSearchParams(location.search).get('friend') && !(App.P && App.P.mode === 'online' && App.P.started && !App.P.over)) Online.consumeFriend();
      return r;
    });
    wrap('abandonAll', function (prev) {
      const P = this.P;
      if (P && P.mode === 'online' && P.started && !P.over && P.online) Online.resignNow();
      Online.stop();
      return prev();
    });
    const _i18n = applyI18n;
    applyI18n = function () {
      _i18n();
      const cloud = Backend.capabilities && Backend.capabilities.cloud;
      document.querySelectorAll('[data-i18n="deviceOnly"]').forEach(el => { el.textContent = t(cloud ? 'cloudAccounts' : 'deviceOnly'); });
      try { applyStorageWarning(); } catch (_) { }
      Online.paint();
    };
    const _auth = App.setAuthTab.bind(App);
    App.setAuthTab = function (tab) {
      _auth(tab);
      if (tab === 'signup' && Backend.capabilities && Backend.capabilities.cloud) $('au-title').textContent = t('signUpTitleCloud');
      if (tab === 'login' && Backend.capabilities && Backend.capabilities.cloud) $('au-title').textContent = t('logInTitleCloud');
    };
    document.getElementById('go-rematch').addEventListener('click', () => { if (App.P && App.P.mode === 'online') App._onlineRematch = true; }, true);
    const on = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
    on('online-cancel', () => Online.cancelWait());
    on('btn-friend', () => Online.createFriend());
    on('btn-copy-link', () => Online.copyFriend());
    on('online-draw-yes', () => Online.respondDraw(true));
    on('online-draw-no', () => Online.respondDraw(false));
    on('home-online', () => { Store.data.setup.mode = 'online'; Store.save(); App.renderSetup(); App.showSetup(); });
    window.addEventListener('chessmaster:ready', () => Online.onReady());
    document.addEventListener('click', e => {
      const hit = e.target && e.target.closest && e.target.closest('#cloud-retry, .cloud-retry-btn');
      if (hit && typeof window.__cmCloudRetry === 'function') window.__cmCloudRetry();
    });
    Online.paint();
  },
  paint() {
    if (typeof window.__cmPaintCloudBanner === 'function') window.__cmPaintCloudBanner();
    const c = document.getElementById('online-cancel'); if (c) c.textContent = t('cancel');
    const y = document.getElementById('online-draw-yes'); if (y) y.textContent = t('accept');
    const n = document.getElementById('online-draw-no'); if (n) n.textContent = t('decline');
  },
  cloudOn() { return Backend.kind === 'supabase' && Backend.capabilities && Backend.capabilities.cloud; },
  api() {
    let b = Backend;
    // the router forwards, but the cloud api lives on the active backend. Reach it if present.
    if (b.api) return b.api;
    return null;
  },
  async rpc(name, args) {
    const fn = Backend.rpc || (Backend.api && Backend.api.rpc);
    // Cloud backend is behind the router. Expose rpc by calling through a stashed api.
    if (Online._api) return Online._api.rpc(name, args);
    throw new Error('no api');
  },
  requireLogin() {
    const d = window.__cmCloudDiag || {};
    const code = d.code || (window.__cmCloudBanner === 'unconfigured' ? 'not-configured' : 'not-cloud');
    if (!Online.cloudOn()) {
      const key = window.__cmCloudBanner === 'timeout' ? 'cloudTimeout' : window.__cmCloudBanner === 'network' ? 'cloudNetwork' : window.__cmCloudBanner === 'http' ? 'cloudHttp' : window.__cmCloudBanner === 'unconfigured' ? 'cloudOff' : 'cloudDown';
      toast(t(key, { status: d.status || '?' }) + ' [' + code + ']');
      return false;
    }
    if (!Backend.currentUser()) { toast(t('onlineNeedLogin')); App.openAuth('login'); return false; }
    Online._api = Online.findApi();
    if (!Online._api) { toast(t('cloudDown') + ' [no-api]'); return false; }
    return true;
  },
  findApi() {
    return (typeof Backend !== 'undefined' && Backend.api) || window.__cmCloudApi || null;
  },
  tcParam() {
    const tc = (Store.data.setup.tc || '600,0').split(',').map(Number);
    return tc[0] + '+' + (tc[1] || 0);
  },
  async findMatch() {
    if (!Online.requireLogin()) return false;
    if (Online.waiting) return false;
    Online.waiting = true; Online.stopWait = false;
    Online.showWait(t('waitingOpp'));
    try {
      while (!Online.stopWait) {
        const res = await Online.rpc('join_queue', { p_tc: Online.tcParam() });
        if (res && res.status === 'paired' && res.game_id) {
          const full = await Online.rpc('fetch_game', { p_game: res.game_id });
          Online.hideWait();
          if (full && full.game) return Online.attach(full.game);
          return false;
        }
        await sleep(700);
      }
    } catch (e) { toast(t('errGeneric')); }
    finally { Online.waiting = false; Online.hideWait(); }
    return false;
  },
  async cancelWait() {
    Online.stopWait = true;
    try { if (Online._api) await Online.rpc('cancel_queue', {}); } catch (_) { }
    Online.hideWait();
  },
  showWait(msg) {
    const el = document.getElementById('online-wait'); if (!el) return;
    el.classList.remove('hidden');
    const m = document.getElementById('online-wait-msg'); if (m) m.textContent = msg;
  },
  hideWait() { const el = document.getElementById('online-wait'); if (el) el.classList.add('hidden'); },
  async createFriend() {
    if (!Online.requireLogin()) return;
    try {
      const res = await Online.rpc('create_friend_invite', { p_tc: Online.tcParam() });
      if (!res || !res.code) { toast(t('errGeneric')); return; }
      const link = location.origin + location.pathname + '?friend=' + res.code;
      Online._friend = { code: res.code, link };
      const box = document.getElementById('friend-link');
      if (box) { box.textContent = link; box.classList.remove('hidden'); }
      Online.showWait(t('waitingFriend'));
      Online.waiting = true; Online.stopWait = false;
      while (!Online.stopWait) {
        const st = await Online.rpc('friend_status', { p_code: res.code });
        if (st && st.status === 'paired' && st.game_id) {
          const full = await Online.rpc('fetch_game', { p_game: st.game_id });
          Online.hideWait(); Online.waiting = false;
          if (full && full.game) return Online.attach(full.game);
          return;
        }
        await sleep(800);
      }
    } catch (e) { toast(t('errGeneric')); }
    finally { Online.waiting = false; Online.hideWait(); }
  },
  copyFriend() {
    const link = Online._friend && Online._friend.link;
    if (!link) { toast(t('friendFirst')); return; }
    App.copyText(link);
  },
  async consumeFriend() {
    const q = new URLSearchParams(location.search).get('friend');
    if (!q) return;
    if (!Online.requireLogin()) { Online._pendingFriend = q; return; }
    try {
      const res = await Online.rpc('join_friend_invite', { p_code: q });
      if (res && res.status === 'paired' && res.game_id) {
        const full = await Online.rpc('fetch_game', { p_game: res.game_id });
        if (full && full.game) Online.attach(full.game);
      } else if (res && res.status === 'waiting') {
        Online._friend = { code: q, link: location.origin + location.pathname + '?friend=' + q };
        Online.showWait(t('waitingFriend'));
        Online.waiting = true; Online.stopWait = false;
        while (!Online.stopWait) {
          const st = await Online.rpc('friend_status', { p_code: q });
          if (st && st.game_id) {
            const full = await Online.rpc('fetch_game', { p_game: st.game_id });
            Online.hideWait(); Online.waiting = false;
            if (full && full.game) Online.attach(full.game);
            return;
          }
          await sleep(800);
        }
      } else toast(t('errInvite'));
    } catch (e) { toast(t('errInvite')); }
  },
  attach(g) {
    Online.stop();
    const P = App.P;
    P.botGen++; Engines.player.cancelAll(); App.clock.stop(); App.cancelReview();
    const game = new GameState();
    for (const u of g.moves || []) { if (!game.move(u)) break; }
    const [base, inc] = [g.tcBase, g.tcInc];
    Object.assign(P, {
      game, viewPly: game.length, mode: 'online', userColor: g.you || 'w',
      tc: [base, inc], started: true, over: false, result: null, premove: null, thinking: false,
      review: null, drawPly: -99, customFen: false, hintArrow: null, autoFlip: false, rated: !!g.rated,
      online: g, onlinePending: false
    });
    P.orientation = P.userColor;
    App.lastEval = null;
    App.show('play');
    $('panel-setup').classList.add('hidden'); $('panel-game').classList.remove('hidden');
    App.closeModal('modal-gameover');
    Online.syncClock(g);
    Online.lastVersion = g.version;
    App.refresh(false);
    Sound.play('start');
    if (g.status === 'finished') Online.finishFrom(g);
    else Online.watch(g.id);
    return true;
  },
  watch(id) {
    Online.stopPoll();
    const tick = () => Online.pulse();
    Online.pollTimer = setInterval(tick, 800);
    if (Online._api && Online._api.listen) Online.unlisten = Online._api.listen(() => Online.pulse());
  },
  stopPoll() { if (Online.pollTimer) { clearInterval(Online.pollTimer); Online.pollTimer = null; } if (Online.unlisten) { Online.unlisten(); Online.unlisten = null; } },
  stop() { Online.stopWait = true; Online.stopPoll(); Online.hideWait(); },
  async pulse() {
    const P = App.P; if (!P || !P.online || P.mode !== 'online') return;
    try {
      const res = await Online.rpc('heartbeat', { p_game: P.online.id });
      if (res && res.game) Online.apply(res.game);
    } catch (_) { }
  },
  apply(g) {
    const P = App.P; if (!P || !P.online || P.online.id !== g.id) return;
    P.online = g;
    const bar = document.getElementById('online-drawbar');
    const mine = Backend.currentUser() && Backend.currentUser().id;
    if (bar) {
      const offer = g.drawOffer && g.status === 'active' && g.drawOffer !== mine;
      bar.classList.toggle('hidden', !offer);
      if (offer) { const m = document.getElementById('online-draw-msg'); if (m) m.textContent = t('drawOfferThem'); }
    }
    if (g.version === Online.lastVersion && g.status === (P.over ? 'finished' : 'active')) { Online.syncClock(g); return; }
    const game = new GameState();
    for (const u of g.moves || []) { if (!game.move(String(u))) break; }
    const was = P.game.length;
    P.game = game; P.viewPly = game.length; P.rated = !!g.rated;
    Online.lastVersion = g.version;
    Online.syncClock(g);
    if (game.length > was && !Online.pending) Sound.forMove(game.plies[game.length - 1], game.plies[game.length - 1].check, g.status === 'finished');
    App.board.clearDrawings(); App.board.setSysArrows([]);
    App.refresh(game.length === was + 1);
    if (g.status === 'finished' && !P.over) Online.finishFrom(g);
    if (g.rematchId && P.over && !Online._joinedRematch) { Online._joinedRematch = g.rematchId; Online.openRematch(g.rematchId); }
  },
  syncClock(g) {
    const ck = App.clock;
    const running = ck.running;
    ck.base = g.tcBase; ck.inc = g.tcInc;
    ck.ms = { w: g.whiteClockMs, b: g.blackClockMs };
    ck.flagged = null;
    if (g.status === 'active' && g.tcBase > 0) {
      const elapsed = Math.max(0, Date.parse(g.serverNow) - Date.parse(g.turnStartedAt));
      const turn = (g.fen || '').split(' ')[1] || 'w';
      ck.running = turn;
      ck.since = performance.now() - elapsed;
      if (!ck.timer) ck.timer = setInterval(() => ck.tick(), 100);
    } else { ck.stop(); ck.ms = { w: g.whiteClockMs, b: g.blackClockMs }; }
    if (!running && ck.running) { /* clock restarted */ }
    App.renderClocks();
  },
  async userMove(mv) {
    const P = App.P;
    if (!P.started || P.over || Online.pending) return false;
    if (P.game.turn !== P.userColor) return false;
    const ply = P.game.move(mv);
    if (!ply) { Sound.play('illegal'); App.refresh(false); return false; }
    Online.pending = true; P.onlinePending = true;
    P.viewPly = P.game.length;
    App.board.clearDrawings(); App.refresh(true); Sound.forMove(ply, ply.check, false);
    try {
      const res = await Online.rpc('play_move', { p_game: P.online.id, p_uci: ply.uci });
      if (!res || !res.ok) {
        P.game.undo(); P.viewPly = P.game.length; App.refresh(false);
        toast(t(res && res.error === 'illegal' ? 'illegalOnline' : res && res.error === 'timeout' ? 'youFlagged' : 'moveRejected'));
        if (res && res.game) Online.apply(res.game);
        return false;
      }
      Online.apply(res.game);
      return true;
    } catch (e) {
      P.game.undo(); P.viewPly = P.game.length; App.refresh(false); toast(t('moveRejected')); return false;
    } finally { Online.pending = false; P.onlinePending = false; }
  },
  async offerDraw() {
    const P = App.P; if (!P.online || P.over) return;
    try {
      const res = await Online.rpc('offer_draw', { p_game: P.online.id });
      if (res && res.game) Online.apply(res.game);
      if (res && res.accepted) toast(t('drawAccepted'));
      else if (res && res.error === 'soon') toast(t('drawTooSoon'));
      else toast(t('drawOfferYou'));
    } catch (_) { toast(t('errGeneric')); }
  },
  async respondDraw(accept) {
    const P = App.P; if (!P.online) return;
    try {
      const res = await Online.rpc('respond_draw', { p_game: P.online.id, p_accept: !!accept });
      if (res && res.game) Online.apply(res.game);
      if (!accept) toast(t('drawDeclinedYou'));
    } catch (_) { }
  },
  resign() {
    const P = App.P; if (!P.started || P.over) return;
    App.confirm(t('resignQ'), t('resignMsg'), t('resign'), t('cancel'), () => Online.resignNow());
  },
  async resignNow() {
    const P = App.P; if (!P || !P.online || P.over) return;
    try {
      const res = await Online.rpc('resign_game', { p_game: P.online.id });
      if (res && res.game) Online.apply(res.game);
    } catch (_) { }
  },
  async finishFrom(g) {
    const P = App.P; if (P.over) return;
    const st = { over: true, winner: g.winner || null, result: g.result, reason: g.reason || 'resign' };
    P.over = true; P.result = st; P.thinking = false; P.premove = null;
    try { App.board.setPremove(null); } catch (_) { }
    App.clock.stop();
    const you = P.userColor;
    const delta = you === 'w' ? g.whiteDelta : g.blackDelta;
    const cat = g.cat;
    if (g.rated && delta != null && Store.data.ratings[cat]) {
      const r = Store.data.ratings[cat];
      const old = r.elo;
      r.elo = Math.max(100, r.elo + delta); r.delta = r.elo - old; r.peak = Math.max(r.peak, r.elo); r.games++;
      if ((you === 'w' && g.winner === 'w') || (you === 'b' && g.winner === 'b')) r.wins++;
      r.history.push(r.elo); if (r.history.length > 60) r.history.shift();
    }
    const oppName = you === 'w' ? g.blackName : g.whiteName;
    const oppRating = you === 'w' ? g.blackRating : g.whiteRating;
    const userRes = st.winner == null ? 'D' : st.winner === you ? 'W' : 'L';
    let pgn = '';
    try {
      pgn = P.game.pgn({ White: g.whiteName || 'White', Black: g.blackName || 'Black', Result: st.result, TimeControl: (g.tcBase || 0) + '+' + (g.tcInc || 0), Event: 'ChessMaster Pro online' }, st.result);
    } catch (_) { }
    const rec = {
      id: g.id, opp: (oppName || t('opponent')) + ' (' + (oppRating || '?') + ')', res: userRes, side: you,
      tc: (g.tcBase % 60 === 0 ? g.tcBase / 60 : g.tcBase + 's') + '+' + g.tcInc,
      cat, delta: delta == null ? null : delta, date: new Date().toISOString().slice(0, 10),
      moves: Math.ceil((g.moves || []).length / 2), pgn, online: true
    };
    Store.data.recent.unshift(rec); if (Store.data.recent.length > 30) Store.data.recent.length = 30;
    Store.save();
    try { const sg = Backend.saveGame(Store.owner, rec); if (sg && sg.catch) sg.catch(() => { }); } catch (_) { }
    const titleKey = st.winner == null ? 'drawn' : st.winner === you ? 'youWon' : 'youLost';
    $('go-ico').textContent = st.winner == null ? '🤝' : (st.winner === you ? '🏆' : '🏳️');
    $('go-title').textContent = t(titleKey);
    $('go-reason').textContent = (st.winner == null ? '' : (st.winner === 'w' ? t('whiteWins') : t('blackWins')) + ' ') + t('r_' + st.reason);
    const eb = $('go-elo'); const show = g.rated && delta != null;
    eb.classList.toggle('hidden', !show);
    if (show) {
      const r = Store.data.ratings[cat];
      eb.innerHTML = `${t(cat)}: ${r.elo - delta} → <span class="${delta >= 0 ? 'dpos' : 'dneg'}">${r.elo} (${delta >= 0 ? '+' : ''}${delta})</span>`;
    }
    App.refresh(false);
    setTimeout(() => { if (P.over && P.result === st) App.openModal('modal-gameover'); }, 400);
  },
  async rematch() {
    const P = App.P; if (!P || !P.online) return Online.findMatch();
    if (!Online.requireLogin()) return;
    try {
      const res = await Online.rpc('request_rematch', { p_game: P.online.id });
      if (res && res.status === 'paired' && res.game_id) {
        const full = await Online.rpc('fetch_game', { p_game: res.game_id });
        if (full && full.game) return Online.attach(full.game);
      }
      toast(t('rematchWaiting'));
      Online._joinedRematch = null;
      Online.watch(P.online.id);
    } catch (_) { toast(t('errGeneric')); }
  },
  async openRematch(id) {
    try {
      const full = await Online.rpc('fetch_game', { p_game: id });
      if (full && full.game) Online.attach(full.game);
    } catch (_) { }
  },
  async onReady() {
    Online.paint();
    if (Online.cloudOn()) {
      Online._api = Online.findApi();
      const pending = Online._pendingFriend || new URLSearchParams(location.search).get('friend');
      if (pending && Backend.currentUser()) { Online._pendingFriend = null; Online.consumeFriend(); return; }
      if (Backend.currentUser() && Online._api) {
        try {
          const res = await Online.rpc('my_active_game', {});
          if (res && res.game && res.game.status === 'active') Online.attach(res.game);
        } catch (_) { }
      }
    }
  }
};

Online.install();

/* ---- 15_social.js ---- */
/* Leaderboard and the daily puzzle.
   The calendar day is Asia/Tehran (UTC+3:30, no daylight saving). Everyone
   shares that civil date, so the puzzle index is the same on every device.
   A rating with RD of 110 or more is provisional: it is not given a rank. */
const TEHRAN_MS = (3 * 60 + 30) * 60 * 1000;
const Daily = {
  RD_RANKED: 110,
  dayKey(date) {
    const d = date instanceof Date ? date : new Date(date);
    return new Date(d.getTime() + TEHRAN_MS).toISOString().slice(0, 10);
  },
  nextMidnight(date) {
    const day = this.dayKey(date || new Date());
    const [y, m, dd] = day.split('-').map(Number);
    return Date.UTC(y, m - 1, dd + 1) - TEHRAN_MS;
  },
  shift(day, n) {
    const [y, m, d] = day.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
  },
  slot(day, total) {
    const [y, m, d] = day.split('-').map(Number);
    const n = Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(2020, 0, 1)) / 86400000);
    const t = total > 0 ? total : 1;
    return ((n % t) + t) % t;
  },
  apply(results, day, outcome) {
    const next = Object.assign({}, results || {});
    if (next[day] !== 'solved' && next[day] !== 'failed') next[day] = outcome;
    return next;
  },
  streak(results, today) {
    const res = results || {};
    if (res[today] === 'failed') return 0;
    let cursor = res[today] === 'solved' ? today : this.shift(today, -1);
    let n = 0;
    while (res[cursor] === 'solved') { n++; cursor = this.shift(cursor, -1); }
    return n;
  },
  best(results) {
    const days = Object.keys(results || {}).filter(d => results[d] === 'solved').sort();
    let best = 0, run = 0, prev = null;
    for (const d of days) {
      run = prev && this.shift(prev, 1) === d ? run + 1 : 1;
      if (run > best) best = run;
      prev = d;
    }
    return best;
  },
  state() {
    const bag = (Store.data && Store.data.daily) || { results: {}, best: 0 };
    const today = this.dayKey(new Date());
    const results = bag.results || {};
    return {
      day: today,
      outcome: results[today] || '',
      streak: this.streak(results, today),
      best: Math.max(bag.best || 0, this.best(results)),
      results
    };
  },
  countdown(now) {
    const at = now || new Date();
    const ms = Math.max(0, this.nextMidnight(at) - at.getTime());
    const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60;
    const p = n => (n < 10 ? '0' : '') + n;
    return p(h) + ':' + p(m) + ':' + p(s);
  },
  formatDay(day) {
    const [y, m, d] = day.split('-').map(Number);
    try {
      return new Intl.DateTimeFormat(typeof LANG !== 'undefined' && LANG === 'fa' ? 'fa-IR' : 'en-US', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d, 12)));
    } catch (_) { return day; }
  },
  streakLine(streak, best) {
    return icon('flame') + '<span class="tabnums">' + streak + '</span> ' + t('dailyStreak') + ' · ' + t('dailyBest') + ' <span class="tabnums">' + best + '</span>';
  },
  async puzzleFor(day) {
    const idx = await Puzzles.ensureIndex();
    const total = (idx && idx.total) || (typeof PUZZLES !== 'undefined' ? PUZZLES.length : 1);
    const slot = this.slot(day, total);
    if (!idx) return PUZZLES[slot % PUZZLES.length];
    for (const band of idx.bands) {
      const list = await Puzzles.ensureBand(band.id);
      const hit = list.find(p => p.n === slot);
      if (hit) return hit;
    }
    return PUZZLES[slot % PUZZLES.length];
  },
  paintCountdown() {
    const html = esc(t('dailyNext')) + ' <span class="tabnums">' + this.countdown() + '</span>';
    const a = document.getElementById('daily-home-count'); if (a) a.innerHTML = html;
    const b = document.getElementById('daily-count'); if (b) b.innerHTML = html;
  },
  paintHome() {
    const s = this.state();
    const el = document.getElementById('daily-home-streak'); if (el) el.innerHTML = this.streakLine(s.streak, s.best);
    const sub = document.getElementById('daily-home-sub');
    if (sub) {
      const key = s.outcome === 'solved' ? 'dailySolved' : s.outcome === 'failed' ? 'dailyFailed' : 'dailyWaiting';
      sub.textContent = t(key) + (Backend.currentUser() ? '' : ' · ' + t('dailyGuest'));
    }
    this.paintCountdown();
  },
  paintProfile() {
    const s = this.state();
    const el = document.getElementById('pf-daily');
    if (el) el.innerHTML = this.streakLine(s.streak, s.best);
  },
  saveLocal(outcome) {
    const today = this.dayKey(new Date());
    const bag = Store.data.daily || { results: {}, best: 0 };
    bag.results = this.apply(bag.results, today, outcome);
    bag.best = Math.max(bag.best || 0, this.best(bag.results));
    Store.data.daily = bag;
    Store.save();
    return this.state();
  },
  async push(outcome) {
    const local = this.saveLocal(outcome);
    if (!(Backend.currentUser() && Backend.kind === 'supabase' && Backend.api)) return local;
    try {
      const res = await Backend.api.rpc('daily_mark', { p_outcome: outcome });
      if (res && res.ok) return res;
    } catch (e) { if (!(cloudMissing(e))) console.info('[daily] kept on this device', e && e.message); }
    return local;
  }
};

function cloudMissing(e) {
  const blob = String((e && e.code) || '') + ' ' + String((e && e.message) || '') + ' ' + String((e && e.status) || '');
  return e && (e.status === 404 || e.status === 401 || e.status === 403 || /42501|PGRST202|PGRST205|not found|missing rpc/i.test(blob));
}

Object.assign(App, {
  D: { game: new GameState(), viewPly: 0, orientation: 'w', state: 'idle', puzzle: null, failed: false, gen: 0, locked: '' },
  lbKind: 'blitz',
  async renderLeaderboard() {
    this._lbGen = (this._lbGen || 0) + 1; const gen = this._lbGen;
    const note = $('lb-note'), table = $('lb-table'), prov = $('lb-prov'), wrap = $('lb-prov-wrap'), you = $('lb-you');
    document.querySelectorAll('#lb-tabs button').forEach(b => b.classList.toggle('active', b.dataset.lb === this.lbKind));
    if (you) you.textContent = '';
    if (!(Backend.capabilities && Backend.capabilities.cloud && Backend.api)) {
      if (note) { note.textContent = t('lbOffline'); note.classList.remove('hidden'); }
      if (table) table.innerHTML = '';
      if (wrap) wrap.classList.add('hidden');
      return;
    }
    let data = null, missing = false;
    try { data = await Backend.api.rpc('leaderboard', { p_kind: this.lbKind, p_limit: 100 }); }
    catch (e) { missing = cloudMissing(e); if (!missing) console.info('[leaderboard]', e && e.message); }
    if (gen !== this._lbGen) return;
    const signedIn = !!(Backend.currentUser && Backend.currentUser());
    if (!data || data.ok === false || missing) {
      if (note) { note.textContent = t(missing ? 'lbMissing' : 'lbOffline'); note.classList.remove('hidden'); }
      if (table) table.innerHTML = '';
      if (wrap) wrap.classList.add('hidden');
      return;
    }
    if (note) {
      note.textContent = signedIn ? '' : t('lbGuest');
      note.classList.toggle('hidden', signedIn);
    }
    const head = `<thead><tr><th>${esc(t('lbRank'))}</th><th>${esc(t('lbPlayer'))}</th><th>${esc(t('rating'))}</th><th>${esc(t('lbGames'))}</th><th class="hide-m">${esc(t('lbPeak'))}</th></tr></thead>`;
    const row = r => `<tr class="${signedIn && r.you ? 'lb-me' : ''}${r.provisional ? ' lb-prov' : ''}"><td class="tabnums">${r.rank == null ? '—' : r.rank}</td><td><span class="avatar" style="width:28px;height:28px;font-size:16px">${esc(App.avatarGlyph(r.avatar || 0))}</span> ${esc(r.display_name || r.username || '')} <span class="ltr" style="color:var(--dim)">@${esc(r.username || '')}</span></td><td class="tabnums">${r.provisional ? '?' : r.rating}</td><td class="tabnums">${r.games}</td><td class="tabnums hide-m">${r.peak}</td></tr>`;
    const rows = data.rows || [];
    if (table) table.innerHTML = head + '<tbody>' + (rows.length ? rows.map(row).join('') : `<tr><td colspan="5" class="lb-empty">${esc(t('lbEmpty'))}</td></tr>`) + '</tbody>';
    const extra = data.provisional_rows || [];
    if (wrap) wrap.classList.toggle('hidden', !extra.length);
    if (prov) prov.innerHTML = extra.length ? head + '<tbody>' + extra.map(row).join('') + '</tbody>' : '';
    if (you) {
      if (!signedIn || !data.me) you.textContent = signedIn && !data.me ? t('lbUnranked') : '';
      else if (data.me.provisional) you.textContent = t('lbUnranked');
      else you.textContent = t('lbYou') + ' ' + data.me.rank;
    }
  },
  async openDaily() {
    const D = this.D; D.gen++; const gen = D.gen;
    const day = Daily.dayKey(new Date());
    let puzzle;
    try { puzzle = await Daily.puzzleFor(day); }
    catch (_) { puzzle = PUZZLES[Daily.slot(day, PUZZLES.length)]; }
    if (gen !== D.gen) return;
    const st = Daily.state();
    Object.assign(D, { puzzle, game: new GameState(puzzle.fen), viewPly: 0, step: 0, state: 'opp', failed: st.outcome === 'failed', locked: st.outcome, gen });
    D.orientation = other(D.game.turn);
    this.board.clearDrawings(); this.board.setSysArrows([]);
    if (this.view === 'daily') this.refresh(false);
    setTimeout(() => { if (gen !== D.gen) return; this.dailyAuto(gen); }, 650);
    this.renderDailyPanel();
  },
  dailyAuto(gen) {
    const D = this.D; if (gen !== D.gen || !D.puzzle) return;
    const ply = D.game.move(Rules.parseUci(D.puzzle.moves[D.step]));
    if (!ply) return;
    D.step++; D.viewPly = D.game.length;
    if (this.view === 'daily') { this.refresh(true); Sound.forMove(ply, ply.check, false); }
    D.state = D.step >= D.puzzle.moves.length ? 'solved' : 'solving';
    this.renderDailyPanel();
  },
  dailyMove(mv) {
    const D = this.D; if (D.state !== 'solving' || !D.puzzle) return false;
    const expected = D.puzzle.moves[D.step];
    const ply = D.game.move(mv); if (!ply) { this.refresh(false); return false; }
    const isLast = D.step === D.puzzle.moves.length - 1;
    const correct = ply.uci === expected || (isLast && D.game.chess.in_checkmate());
    D.viewPly = D.game.length; this.refresh(true); Sound.forMove(ply, ply.check, false);
    const gen = D.gen;
    if (!correct) {
      D.state = 'wrong';
      if (!D.locked) { D.locked = 'failed'; D.failed = true; Daily.push('failed').then(() => this.renderDailyPanel()); }
      Sound.play('wrong'); this.renderDailyPanel();
      setTimeout(() => { if (gen !== D.gen) return; D.game.undo(); D.viewPly = D.game.length; D.state = 'solving'; this.refresh(false); this.renderDailyPanel(); }, 700);
      return true;
    }
    D.step++;
    if (D.step >= D.puzzle.moves.length) {
      D.state = 'solved';
      if (!D.locked) { D.locked = 'solved'; Daily.push('solved').then(() => { Daily.paintHome(); this.renderDailyPanel(); }); }
      setTimeout(() => Sound.play('correct'), 120);
      this.renderDailyPanel();
      return true;
    }
    D.state = 'opp'; this.renderDailyPanel();
    setTimeout(() => this.dailyAuto(gen), 450);
    return true;
  },
  renderDailyPanel() {
    const D = this.D, s = Daily.state();
    const status = $('daily-status');
    const outcome = D.locked || s.outcome;
    if (status) status.textContent = outcome === 'solved' ? t('dailySolved') : outcome === 'failed' ? t('dailyFailed') : t('dailyWaiting');
    const meta = $('daily-meta');
    if (meta && D.puzzle) meta.innerHTML = esc(Daily.formatDay(s.day)) + ' · ' + Daily.streakLine(s.streak, s.best) + ' · <span class="tabnums">' + D.puzzle.rating + '</span>';
    Daily.paintCountdown();
  }
});

document.addEventListener('click', e => {
  const tab = e.target.closest && e.target.closest('#lb-tabs [data-lb]');
  if (tab && window.App) { App.lbKind = tab.dataset.lb; App.renderLeaderboard(); }
  if (e.target.closest && e.target.closest('#daily-open')) App.show('daily');
});
setInterval(() => { try { Daily.paintCountdown(); } catch (_) { } }, 1000);

/* ---- 12_boot.js ---- */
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
