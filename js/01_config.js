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
