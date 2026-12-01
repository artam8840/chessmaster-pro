# ChessMaster Pro

ChessMaster Pro is a chess site in the style of a modern playing site: Persian (RTL) and English, play against Stockfish, pass-and-play, puzzles, game review, device accounts, and (when you connect Supabase) cloud accounts plus live two-player games.

The site is static and is meant to be hosted on GitHub Pages.

**Live URL (after Pages is enabled on this repository):**

https://artam8840.github.io/chessmaster-pro/

The license of this repository is **GPL-3.0-only**, because it distributes Stockfish. See `LICENSE` and `NOTICE.md`.

## Run it locally

```bash
npm install
npm start
```

Open http://127.0.0.1:8765/ . `npm start` rebuilds `js/bundle.js` and serves the site. With the empty `config.js` that ships in the repo, accounts stay on this device and a banner says so. Stockfish 18 NNUE lite (single-threaded WASM) is loaded from `vendor/stockfish/`. If it cannot start, the built-in engine takes over.

Optional cloud mock (no Supabase account):

```bash
npm run mock          # http://127.0.0.1:8799
```

Then in the browser console, before reload, you would normally edit `config.js`. For a one-off check, set `window.CHESSMASTER_CONFIG` before the scripts run, or paste the mock URL into `config.js`:

```js
SUPABASE_URL: 'http://127.0.0.1:8799',
SUPABASE_ANON_KEY: 'test-anon-key',
```

## Tests

```bash
npx playwright install --with-deps chromium   # once
BROWSER=chromium npm test

npx playwright install --with-deps webkit
BROWSER=webkit npm test
```

The suite boots the site, runs `window.runChessSelfTest()` (37 checks), plays a pass-and-play move, checks that an empty or unreachable cloud config falls back to on-device accounts with a banner, then plays an online game against the mock: matchmaking, move sync, illegal-move rejection, no hints, resign and rating deltas, a friend invite, and abandon after the reconnect window. It fails on console errors.

GitHub Actions (`.github/workflows/ci.yml`) runs the same suite on Chromium and on WebKit with an iPhone 13 profile.

## GitHub Pages

Workflow: `.github/workflows/pages.yml`. It runs on every push to `main` and can also be started by hand.

**What you have to turn on once** (this cannot be switched from the workflow file itself):

1. Open the repository on GitHub → **Settings** → **Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions** (not “Deploy from a branch”).
3. Merge this branch to `main`. The “Deploy GitHub Pages” workflow publishes the site.
4. If the first run fails with an environment error, open the failed job, approve the `github-pages` environment if GitHub asks, and re-run the workflow.

The site is served from the repository root of the artifact, so the public address is:

https://artam8840.github.io/chessmaster-pro/

## Supabase (cloud accounts and online play)

The anon key is public by design. **Never** put the service role key in `config.js`, in the repo, or in a `SUPABASE_*` secret that the Pages workflow writes into the site.

### 1. Create the project

1. Create a free project at https://supabase.com (any region you can reach).
2. In the dashboard open **SQL Editor** and run the whole file `supabase/schema.sql` once.
   That file creates `profiles`, `saved_games`, `mm_queue`, `online_games`, `friend_invites`, the chess move checker, the matchmaking and game RPCs, row level security, and a trigger that creates a profile when someone signs up.
3. If the script prints a notice that `supabase_realtime` is missing, open **Database → Publications** and enable Realtime for `online_games` and `mm_queue`. The site also polls every 0.8 s, so games still sync when WebSockets are blocked.

### 2. Auth settings

1. **Authentication → Providers → Email**: leave Email enabled.
2. Turn **off** “Confirm email”. Sign-up uses a synthetic address `cm.<username>@users.chessmaster.invalid`, so a confirmation mail would never arrive and login would fail. The site shows `errConfirmEmail` if this is left on.
3. You do not need phone auth, OAuth, or a custom SMTP server.

### 3. Give the site the URL and anon key

In **Project Settings → API**, copy the project URL and the `anon` `public` key.

Either:

- Paste them into `config.js` (`SUPABASE_URL` and `SUPABASE_ANON_KEY`) and commit that file, or
- Add repository secrets `SUPABASE_URL` and `SUPABASE_ANON_KEY` (Settings → Secrets and variables → Actions). The Pages workflow writes them into `config.js` at deploy time and does not print the key.

Redeploy Pages after either change. If the URL is empty, the site stays on on-device accounts and shows a banner. If the browser cannot reach Supabase, the first health check waits up to 6 seconds (apikey header only, so the request does not add a JSON preflight). A failure does not stick: the site retries once right away, then after 5s, 15s, and 30s, then every 60s, and switches to the cloud when a check succeeds. The banner names the failure — `probe-timeout`, `probe-TypeError` (the browser blocked or reset the connection; the line includes the message, such as `Load failed`), or `probe-http-503` — plus the milliseconds, and it has a Retry button. Play against the computer, pass-and-play, puzzles, and review keep working.

An account created on this device while the cloud is down stays on the device. When the cloud later connects, that signed-in account is not replaced and is not uploaded. Sign out, then sign in (or create the account again) to use the cloud. A guest with a stored cloud session is restored when the probe succeeds.

### 4. What the cloud stores

| Data | Where |
|---|---|
| Login | Supabase Auth. Username `alice` becomes `cm.alice@users.chessmaster.invalid`. |
| Profile, settings, ratings, puzzle stats | `profiles.data` (jsonb), one row per user. |
| Finished games | `saved_games`, plus the same list inside the profile document. |
| Live games | `online_games` (moves, clocks, result). Pairing is `join_queue`, which locks per time control and pairs the oldest waiter. |
| Friend games | `create_friend_invite` returns an 8-character code. Share `https://artam8840.github.io/chessmaster-pro/?friend=CODE`. |

Online queue games are rated. Friend games are not. Colors are random; a rematch swaps them. Clocks use the database clock, not the laptop clock. Resign, draw offer, and a 20-second reconnect window are server-side. After 20 seconds without a heartbeat the other player is awarded the game (`abandon`). Illegal moves are rejected by `chess_apply` in Postgres and also by both browsers. Hints, premoves, and the live engine are disabled while an online game is in progress.

## Project layout

| Path | Role |
|---|---|
| `index.html`, `css/app.css`, `js/bundle.js` | The site. `bundle.js` is built from `js/*.js`. |
| `body.html`, `js/01_…` through `js/14_online.js` | Readable sources. `npm run build` refreshes the bundle and `index.html`. |
| `config.js` | Public Supabase URL and anon key. Empty by default. |
| `vendor/stockfish/` | Stockfish 18 lite single-thread WASM, GPL text, AUTHORS. |
| `vendor/chess/` | chess.js 0.10.3 and its BSD license. |
| `data/` | Piece SVGs, opening book, 50 built-in puzzles, and `data/puzzles/` (about 20,000 Lichess puzzles in rating-band files, loaded when the puzzles tab opens). |
| `supabase/schema.sql` | Tables, RLS, RPCs, chess validator. |
| `scripts/mock-cloud.mjs` | Local stand-in used by the tests. |
| `scripts/serve.mjs` | Static server. Serves `.wasm` as `application/wasm`. |

## Known limitations

- Cloud ratings for bullet, blitz, and rapid are updated by a security-definer function when an online game ends. A signed-in player can still overwrite their own `profiles.data` with the anon key. They cannot read or write anyone else’s row.
- The reconnect window is 20 seconds. A background tab that stops heartbeating for longer than that can be forfeited.
- Online time controls are 30 seconds to 60 minutes, plus an increment of 0–60 seconds. Unlimited is local only.
- Stockfish here is the lite single-threaded network (about 7 MB). It does not need COOP/COEP headers, and it is not as strong as a multi-threaded full network.
- `npm run build:single` (needs the devDependency esbuild) writes `dist/chessmaster.html`. The current output is about 501 KiB, under the 512 KiB file-preview cap, with a few kilobytes of margin. It does not embed the Stockfish wasm. The Pages site does not use this file.
- `chess_apply` was compared with chess.js on scripted lines and 2,000 random plies (castling, en passant, promotion, mate, and draws included). CI does not start Docker or the Supabase CLI; it runs the same rules through `scripts/mock-cloud.mjs`.
- Deleting a cloud account runs `delete_own_account()`, which deletes the Auth user. If the SQL role that created the function cannot delete from `auth.users`, the button returns a generic error and the profile remains.

---

# چس‌مستر پرو

چس‌مستر پرو یک سایت شطرنج با رابط فارسی (راست‌به‌چپ) و انگلیسی است: بازی با استاک‌فیش، دو نفره روی یک دستگاه، پازل، بررسی بازی، حساب محلی، و در صورت اتصال سوپابیس حساب ابری و بازی زندهٔ دونفره.

سایت ایستا است و برای گیت‌هاب پیجز ساخته شده.

**نشانی بعد از فعال شدن پیجز:**

https://artam8840.github.io/chessmaster-pro/

مجوز مخزن **GPL-3.0-only** است، چون استاک‌فیش را همراه خودش پخش می‌کند. `LICENSE` و `NOTICE.md` را ببینید.

## اجرا روی رایانهٔ خودتان

```bash
npm install
npm start
```

سپس http://127.0.0.1:8765/ را باز کنید. اگر `config.js` خالی باشد، حساب‌ها فقط روی همین دستگاه می‌مانند و یک نوار اخطار نشان داده می‌شود. استاک‌فیش ۱۸ (نسخهٔ سبک تک‌نخی WASM) از پوشهٔ `vendor/stockfish/` بارگذاری می‌شود. اگر موتور بالا نیاید، موتور داخلی بازی را ادامه می‌دهد.

## آزمایش‌ها

```bash
npx playwright install --with-deps chromium
BROWSER=chromium npm test

npx playwright install --with-deps webkit
BROWSER=webkit npm test
```

آزمایش، خودآزمایی داخلی (۳۷ مورد)، بازی دونفرهٔ محلی، بازگشت به حساب محلی وقتی ابر تنظیم نشده یا در دسترس نیست، و یک بازی آنلاین کامل را روی سرور آزمایشی اجرا می‌کند: جور شدن حریف، هم‌گام شدن حرکت، رد حرکت غیرمجاز، بدون راهنما، استعفا و تغییر ریتینگ، لینک دوست، و باخت به‌خاطر قطع اتصال. خطای کنسول آزمون را رد می‌کند.

## گیت‌هاب پیجز

فایل گردش کار: `.github/workflows/pages.yml`. با هر پوش به شاخهٔ `main` اجرا می‌شود.

**یک بار این را خودتان روشن کنید** (از داخل فایل گردش کار نمی‌شود):

1. در گیت‌هاب مخزن را باز کنید → **Settings** → **Pages**.
2. در **Build and deployment** منبع را روی **GitHub Actions** بگذارید، نه «Deploy from a branch».
3. این شاخه را در `main` ادغام کنید تا گردش کار «Deploy GitHub Pages» سایت را منتشر کند.
4. اگر اولین اجرا به‌خاطر محیط `github-pages` خطا داد، همان اجرا را تأیید و دوباره اجرا کنید.

نشانی سایت:

https://artam8840.github.io/chessmaster-pro/

## راه‌اندازی سوپابیس

کلید anon عمومی است. کلید service role را هیچ‌جا نگذارید: نه در `config.js`، نه در مخزن، نه در رازی که گردش کار پیجز داخل سایت می‌نویسد.

### ۱. ساخت پروژه

1. در https://supabase.com یک پروژهٔ رایگان بسازید.
2. در **SQL Editor** همهٔ فایل `supabase/schema.sql` را یک بار اجرا کنید.
   این فایل جدول‌ها، سیاست‌های RLS، تابع بررسی حرکت، صف بازی، و تریگر ساخت نمایه هنگام ثبت‌نام را می‌سازد.
3. اگر پیامی دیدید که انتشار `supabase_realtime` پیدا نشد، در **Database → Publications** برای جدول‌های `online_games` و `mm_queue` ریل‌تایم را روشن کنید. سایت هر ۰٫۸ ثانیه هم وضعیت را می‌پرسد، پس اگر وب‌سوکت بسته باشد بازی باز هم هم‌گام می‌ماند.

### ۲. تنظیم ورود

1. **Authentication → Providers → Email** را روشن بگذارید.
2. گزینهٔ **Confirm email** را خاموش کنید. ثبت‌نام با نشانی ساختگی `cm.<username>@users.chessmaster.invalid` انجام می‌شود و نامهٔ تأیید هرگز نمی‌رسد. اگر این گزینه روشن بماند، سایت خطای `errConfirmEmail` نشان می‌دهد.

### ۳. دادن نشانی و کلید به سایت

از **Project Settings → API** نشانی پروژه و کلید `anon` / `public` را بردارید.

یکی از این دو راه:

- آن‌ها را در `config.js` در `SUPABASE_URL` و `SUPABASE_ANON_KEY` بگذارید و کامیت کنید، یا
- رازهای مخزن را با نام‌های `SUPABASE_URL` و `SUPABASE_ANON_KEY` بسازید (Settings → Secrets and variables → Actions). گردش کار پیجز موقع انتشار آن‌ها را در `config.js` می‌نویسد.

بعد از هر کدام، پیجز را دوباره منتشر کنید. اگر نشانی خالی باشد، سایت روی حساب همین دستگاه می‌ماند و نوار اخطار نشان می‌دهد. اگر مرورگر به سوپابیس نرسد، اولین بررسی سلامت تا ۶ ثانیه صبر می‌کند (فقط سرآیند apikey، بدون پیش‌پرواز JSON). شکست دائمی نیست: یک بار بلافاصله، بعد ۵ و ۱۵ و ۳۰ ثانیه، و سپس هر ۶۰ ثانیه دوباره تلاش می‌شود و با اولین موفقیت به ابر می‌رود. نوار دلیل را نشان می‌دهد — `probe-timeout`، `probe-TypeError` (مرورگر اتصال را بسته یا رد کرده؛ متن خطا مثل `Load failed` کنارش است)، یا `probe-http-503` — به‌همراه میلی‌ثانیه و دکمهٔ تلاش دوباره. بازی با رایانه، دو نفره، پازل و بررسی بازی کار می‌کنند.

حسابی که وقتی ابر قطع است روی همین دستگاه ساخته شود همان‌جا می‌ماند. وقتی ابر وصل شود، آن حسابِ واردشده جایگزین نمی‌شود و به ابر فرستاده نمی‌شود. برای حساب ابری خارج شوید و دوباره وارد شوید (یا حساب را از نو بسازید). مهمان اگر نشست ابری ذخیره‌شده داشته باشد، با موفقیت بررسی سلامت برمی‌گردد.

### ۴. بازی آنلاین

بازی‌های صف ریتینگ‌دارند. بازی با دوست ریتینگ ندارد. رنگ‌ها تصادفی است و بازی دوباره رنگ‌ها را عوض می‌کند. ساعت با زمان سرور است. استعفا، پیشنهاد تساوی، و پنجرهٔ ۲۰ ثانیه‌ای اتصال دوباره روی سرور انجام می‌شود. اگر ضربان قلب بیش از ۲۰ ثانیه نرسد، حریف برنده می‌شود. حرکت غیرمجاز هم در پستگرس (`chess_apply`) و هم در هر دو مرورگر رد می‌شود. در بازی آنلاین راهنما، پیش‌حرکت و موتور خاموش‌اند.

لینک دوست به این شکل است:

`https://artam8840.github.io/chessmaster-pro/?friend=CODE`

## محدودیت‌های شناخته‌شده

- ریتینگ آنلاین را تابع امن پایگاه به‌روز می‌کند، اما صاحب حساب با کلید anon می‌تواند سند خودش را بازنویسی کند. سند دیگران را نمی‌تواند بخواند یا عوض کند.
- اگر زبانهٔ مرورگر بیش از ۲۰ ثانیه ضربان نفرستد، ممکن است بازی را ببازد.
- کنترل زمان آنلاین از ۳۰ ثانیه تا ۶۰ دقیقه است. زمان نامحدود فقط محلی است.
- استاک‌فیش این نسخه شبکهٔ سبک و تک‌نخی است (حدود ۷ مگابایت) و به سرآیند COOP/COEP نیاز ندارد. از شبکهٔ کامل چندنخی ضعیف‌تر است.
- آزمایش پیوسته به‌جای سوپابیس واقعی از `scripts/mock-cloud.mjs` استفاده می‌کند. تابع `chess_apply` جداگانه با chess.js روی ۲۰۰۰ حرکت تصادفی مقایسه شده است.
- حذف حساب ابری کاربر Auth را پاک می‌کند. اگر نقش SQL اجازهٔ حذف از `auth.users` را نداشته باشد، دکمه خطای کلی می‌دهد و نمایه می‌ماند.
