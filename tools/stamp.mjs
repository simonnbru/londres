// Met à jour la liste des fichiers mis en cache et le numéro de version.
// Usage : node tools/stamp.mjs   (à lancer avant chaque mise en ligne)
import { readdirSync, statSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const skip = /^(tools|supabase|node_modules|\.git|README|GUIDE|.*\.md$|sw\.js$|version\.json$|audio|\.)/;
const files = [];
(function walk(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f), rel = relative(root, p);
    if (skip.test(rel) || skip.test(f)) continue;
    if (statSync(p).isDirectory()) walk(p); else files.push('./' + rel.replaceAll('\\', '/'));
  }
})(root);
files.sort();

const swPath = join(root, 'sw.js');
let sw = readFileSync(swPath, 'utf8');
const stamp = new Date().toISOString().replace(/\D/g, '').slice(0, 12);
const ver = readFileSync(join(root, 'js/version.js'), 'utf8').match(/'(.+)'/)[1];
sw = sw.replace(/const VERSION = '.*?';/, `const VERSION = 'v${ver}-${stamp}';`);
sw = sw.replace(/\/\/ LISTE-DEBUT[\s\S]*?\/\/ LISTE-FIN/, `// LISTE-DEBUT (générée par tools/stamp.mjs)\nconst ASSETS = ${JSON.stringify(files, null, 2)};\n// LISTE-FIN`);
writeFileSync(swPath, sw);
writeFileSync(join(root, 'version.json'), JSON.stringify({ version: ver }) + '\n');
console.log(`sw.js : ${files.length} fichiers, version v${ver}-${stamp}`);
