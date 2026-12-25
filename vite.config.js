import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

// בונה את sw.js עם רשימת הקבצים וגרסה שמשתנה כשמשהו מהם משתנה
const offline = {
  name: 'offline', apply: 'build', enforce: 'post',
  generateBundle(_, bundle) {
    const hash = createHash('sha256'), source = readFileSync('src/sw.js', 'utf8'); hash.update(source);
    for (const [name, f] of Object.entries(bundle)) hash.update(name).update(f.type === 'chunk' ? f.code : f.source);
    const still = readdirSync('public'); for (const f of still) hash.update(readFileSync('public/' + f));
    // גופנים של שפות אחרות נשמרים רק אם באמת נטענו
    const files = ['./', ...still, ...Object.keys(bundle).filter(n => n !== 'index.html' && !/arabic|cyrillic|latin-ext/.test(n))];
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: source.replace('__VERSION__', hash.digest('hex').slice(0, 10)).replace('__FILES__;', JSON.stringify(files) + ';') });
  }
};
export default { base: './', server: { port: 5180 }, build: { outDir: 'docs', chunkSizeWarningLimit: 800 }, plugins: [offline] };
