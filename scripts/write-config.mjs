/* Optional Pages step: if SUPABASE_URL and SUPABASE_ANON_KEY are set, write them
   into config.js. The anon key is public by design. Never pass the service role key. */
import { readFileSync, writeFileSync } from 'fs';
const url = process.env.SUPABASE_URL || '';
const key = process.env.SUPABASE_ANON_KEY || '';
if (!url || !key) {
  console.log('No Supabase secrets set; leaving config.js empty.');
  process.exit(0);
}
let src = readFileSync('config.js', 'utf8');
src = src.replace(/SUPABASE_URL:\s*'[^']*'/, 'SUPABASE_URL: ' + JSON.stringify(url));
src = src.replace(/SUPABASE_ANON_KEY:\s*'[^']*'/, 'SUPABASE_ANON_KEY: ' + JSON.stringify(key));
writeFileSync('config.js', src);
console.log('config.js updated from secrets (anon key only).');
