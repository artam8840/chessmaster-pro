# ChessMaster Pro — licenses and credits

The combined work in this repository is released under the **GNU General Public License v3.0 only** (`LICENSE`). That is the simplest license that lets us ship Stockfish, which is itself GPL-3.0.

Other components keep their own licenses and copyright notices:

| Piece | License | Credit |
|---|---|---|
| Stockfish 18 NNUE lite, single-threaded WASM | GPL-3.0 | The Stockfish authors (`vendor/stockfish/AUTHORS`). Build from [stockfish.js](https://github.com/nmrugg/stockfish.js) v18.0.0 (`stockfish-18-lite-single.js` / `.wasm`). The upstream copyright header in that file is kept verbatim. `vendor/stockfish/COPYING.txt` is the GPL. |
| chess.js 0.10.3 | BSD-2-Clause | Jeff Hlywa. `vendor/chess/LICENSE`. |
| Modern piece set | Apache-2.0 | Chessnut by Alexis Luengas. |
| Classic piece set | GPL-2.0-or-later | cburnett by Colin M.L. Burnett (compatible with GPL-3.0 because it is “or later”). |
| Opening names | CC0 | lichess-org/chess-openings. |
| Puzzles | CC0 | lichess.org puzzle database ([database.lichess.org](https://database.lichess.org/#puzzles)). About 20,000 puzzles, chosen by popularity, play count, and rating deviation, plus 50 built in for offline use. Each puzzle keeps its Lichess PuzzleId. |
| Sounds | — | Synthesized in the browser. No audio files. |

The app does not use Chess.com’s name, logo, piece art, sounds, or badge icons. Bot names and review badges are original.

The built-in engine (used when Stockfish cannot start) is original code in this repository and is covered by the same GPL-3.0 license.
