// node outils/construire.mjs : assemble index.html (tout-en-un) à partir de src/ et banque/. Aucune dépendance.
import fs from 'fs'; import path from 'path'; import crypto from 'crypto';
const R = path.dirname(path.dirname(new URL(import.meta.url).pathname)), l = f => fs.readFileSync(path.join(R, f), 'utf8'), b64 = f => fs.readFileSync(path.join(R, f)).toString('base64');
const sujets = [...JSON.parse(l('sujets.json')).map(s => s.slice(0, 5)), ['ori', '🕹️', 'Jeopardy Pro : l’original', 'Jeopardy Pro: The Original', 'vie']];
const textes = Object.fromEntries(sujets.map(([c]) => [c, l(`banque/${c}.txt`).trimEnd()]));
const M = JSON.parse(l('medias.json')), md5 = s => crypto.createHash('md5').update(s).digest('hex');
// Adresse directe d'un son de Wikimedia Commons, en MP3 pour jouer aussi sur iPhone
const sonURL = f => { const n = f.replace(/ /g, '_'), h = md5(n), d = `${h[0]}/${h.slice(0, 2)}`, e = encodeURIComponent(n); return /\.mp3$/i.test(f) ? `https://upload.wikimedia.org/wikipedia/commons/${d}/${e}` : `https://upload.wikimedia.org/wikipedia/commons/transcoded/${d}/${e}/${e}.mp3`; };
const medias = Object.fromEntries(M.collections.map(([c]) => [c, l(`banque/${c}.txt`).trimEnd()]));
const sons = Object.fromEntries([...medias.son.matchAll(/\|son:([^|@\n]+)/g)].map(m => [m[1], sonURL(m[1])]));
const css = l('src/style.css').replace('__OSWALD__', b64('src/polices/oswald.woff2')).replace('__SERIF__', b64('src/polices/serif.woff2'));
const js = '(()=>{"use strict";\n' + ['moteur', 'textes', 'app'].map(f => l(`src/${f}.js`).replace(/^import .*$/gm, '').replace(/^export /gm, '')).join('\n') + '\n})();';
const donnees = JSON.stringify({ sujets, textes, collections: M.collections, medias, sons, credits: M.credits }).replace(/</g, '\\u003c');
// La copie téléchargeable contient aussi les drapeaux et les silhouettes.
function portable() {
  const svg = {};
  for (const line of medias.dra.split('\n')) {
    const key = line.split('|')[7], [type, code] = key.split(':');
    svg[key] ??= 'data:image/svg+xml;base64,' + b64(`medias/${type === 'drap' ? 'drapeaux' : 'cartes'}/${code}.svg`);
  }
  return donnees.slice(0, -1) + ',"svg":' + JSON.stringify(svg) + '}';
}
const page = sw => { let p = l('src/page.html'); if (!sw) p = p.replace(/<!--PWA-->.*<!--\/PWA-->/s, '<meta name="claude:search" content="Jeu de questions bilingue français-anglais sur un plateau bleu à cases dorées : 40 sujets, plus de 4800 questions, équipes, buzzers, finale et modes solo. Quiz trivia game board, Jeopardy style.">'); else p = p.replace(/<!--\/?PWA-->/g, '');
  return p.replace('__SWON__', String(sw)).replace('__CSS__', () => css).replace('__DONNEES__', () => sw ? donnees : portable()).replace('__JS__', () => js.replace(/<\/script/g, '<\\/script')); };
const p = page(true), v = crypto.createHash('sha1').update(p).digest('hex').slice(0, 10);
fs.writeFileSync(path.join(R, 'index.html'), p);
fs.writeFileSync(path.join(R, 'sw.js'), `const V='jeopardy-pro-${v}';const F=['./','./index.html','./manifest.json','./icone.svg','./icone-192.png','./icone-512.png'],D=${JSON.stringify([...new Set(medias.dra.split('\n').map(x => x.split('|')[7].split(':')).map(([t, c]) => `./medias/${t === 'drap' ? 'drapeaux' : 'cartes'}/${c}.svg`))])};
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>Promise.all([c.addAll(F),...D.map(d=>c.add(d).catch(()=>{}))])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('jeopardy-pro-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('./index.html'))))});
`);
if (process.argv[2]) fs.writeFileSync(process.argv[2], page(false)); // copie sans hors-ligne, pour un aperçu
console.log(`index.html ${(p.length / 1e6).toFixed(2)} Mo, version ${v}, ${[...Object.values(textes), ...Object.values(medias)].join('\n').split('\n').length} questions`);
