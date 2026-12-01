/* Replay every generated puzzle with chess.js. Mate themes must end in checkmate
   after the expected number of plies (opponent move + player moves). */
import { readFileSync, readdirSync } from 'fs';
import { createRequire } from 'module';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const Chess = createRequire(import.meta.url)('../vendor/chess/chess.js').Chess;
const dir = join(root, 'data', 'puzzles');
const index = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8'));
const MATE_BITS = { 1: 1, 2: 2, 4: 3 };

function parseUci(u) {
  return { from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] };
}
const bad = [];
let n = 0;
const ids = new Set();
for (const file of readdirSync(dir)) {
  if (!/^r\d+\.json$/.test(file)) continue;
  const data = JSON.parse(readFileSync(join(dir, file), 'utf8'));
  for (const row of data.puzzles) {
    n++;
    const [id, fen, movesStr, rating, mask] = row;
    if (ids.has(id)) bad.push(id + ' duplicate');
    ids.add(id);
    const moves = String(movesStr).split(' ');
    let c;
    try { c = new Chess(fen); } catch (e) { bad.push(id + ' fen'); continue; }
    let ok = true;
    for (const u of moves) {
      if (!c.move(parseUci(u))) { ok = false; bad.push(id + ' illegal ' + u); break; }
    }
    if (!ok) continue;
    let mate = 0;
    if (mask & 1) mate = 1;
    else if (mask & 2) mate = 2;
    else if (mask & 4) mate = 3;
    if (mate) {
      if (moves.length !== mate * 2) bad.push(id + ' mate' + mate + ' len ' + moves.length);
      else if (!c.in_checkmate()) bad.push(id + ' mate' + mate + ' not mate');
    }
    if (!(rating >= data.min && rating <= data.max)) bad.push(id + ' rating ' + rating + ' outside ' + file);
  }
}
if (n !== index.total) bad.push('count ' + n + ' != index ' + index.total);
if (bad.length) {
  console.error(bad.slice(0, 20).join('\n'));
  console.error(bad.length + ' problems, checked ' + n);
  process.exit(1);
}
console.log('ok ' + n + ' puzzles, ' + ids.size + ' ids');
