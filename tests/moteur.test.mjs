// node tests/moteur.test.mjs : simulations du moteur (répétitions, choix multiples, pointage)
import assert from 'assert'; import fs from 'fs';
import * as M from '../src/moteur.js';
const D = new URL('..', import.meta.url).pathname, sujets = JSON.parse(fs.readFileSync(D + 'sujets.json')).map(s => s.slice(0, 5));
sujets.push(['ori', '', 'o', 'o', 'vie']);
const col = JSON.parse(fs.readFileSync(D + 'medias.json')).collections, lire = c => fs.readFileSync(`${D}banque/${c}.txt`, 'utf8'), textesM = Object.fromEntries(col.map(([c]) => [c, lire(c)]));
const B = M.lireBanque([...sujets, ...col.map(c => [...c, 'med'])], Object.fromEntries(sujets.map(([c]) => [c, lire(c)])), textesM);
const nbM = [...B.parId.values()].filter(q => q.m).length; assert.equal(B.parId.size, 4220 + nbM); assert.equal(nbM, 600);
for (const [c] of [...sujets, ...col]) {
  const questions = [...B.parId.values()].filter(q => (q.v || q.c) === c);
  assert.equal(questions.length, c === 'ori' || col.some(([v]) => v === c) ? 100 : 103, c);
  for (const lang of ['qf', 'qe']) {
    const keys = questions.map(q => [q[lang], q.m, q.x, q.t].join('|'));
    assert.equal(new Set(keys).size, keys.length, c + lang);
  }
}
const ord = [...sujets.map(s => s[0]).filter(c => c !== 'ori'), ...col.map(c => c[0])];
// 1. Parties classiques à la suite, plateau joué au complet, sujets au hasard
{ const vues = {}; let t = 0, ouvertes = 0, rep = 0, prem = null, repPartie = 0;
  for (let g = 1; g <= 60; g++) { const a6 = M.tirerSujets(B, 6, { vues, permis: ord }), cats = [...a6, ...M.tirerSujets(B, 6, { vues, permis: ord, exclus: a6 })], partie = new Set();
    const joue = id => { ouvertes++; if (partie.has(id)) repPartie++; partie.add(id); if (vues[id]) { rep++; prem ??= g; } vues[id] = ++t; };
    for (const m of [1, 2]) for (const k of M.nouveauPlateau(B, cats.slice(m * 6 - 6, m * 6), 5, 100 * m, { vues, pris: new Set() })) for (const x of k.cases) joue(x.id);
    joue(M.pigerParmi(B, ord, 6, { vues }).id); }
  console.log(`60 parties classiques, sujets au hasard : ${ouvertes} questions ouvertes, première reprise à la partie ${prem}, ${rep} reprises, ${repPartie} répétition dans une même partie`); assert.equal(repPartie, 0); }
// 2. Même sujet : aucune reprise avant d'avoir vu les 20 du niveau, puis la plus ancienne
{ const vues = {}, ordre = []; for (let i = 1; i <= 60; i++) { const q = M.piger(B, 'cap', 3, { vues, medias: false }); vues[q.id] = i; ordre.push(q.id); }
  assert.equal(new Set(ordre.slice(0, 20)).size, 20); assert.deepEqual(ordre.slice(20, 40), ordre.slice(0, 20)); assert.deepEqual(ordre.slice(40), ordre.slice(0, 20)); console.log('niveau épuisé : 20 différentes, puis de la plus ancienne à la plus récente'); }
// 3. Toute la banque par petits tirages : 3000 questions sans reprise
{ const vues = {}; let n = 0; for (const lv of [1, 2, 3, 4, 5]) for (let i = 0; i < 600; i++) { const q = M.pigerParmi(B, ord, lv, { vues }); assert(!vues[q.id]); vues[q.id] = ++n; } console.log(`${n} questions tirées de suite sans aucune reprise`); }
// 4. Choix multiples : 4 options distinctes, une seule bonne, pour chaque question
{ let pb = 0; for (const q of B.parId.values()) for (let r = 0; r < 3; r++) { const c = M.choix(B, q); if (c.length !== 4 || c.filter(x => x.ok).length !== 1 || new Set(c.map(x => M.norm(x.e))).size !== 4 || new Set(c.map(x => M.norm(x.f))).size !== 4) { pb++; if (pb < 6) console.log('choix', q.id, c.map(x => x.f)); } } assert.equal(pb, 0); console.log('choix multiples valides pour toutes les questions'); }
// 5. Pointage
{ const c = { penalite: true, replique: 'demi' }; assert.equal(M.pointsPour(400, true, c), 400); assert.equal(M.pointsPour(400, false, c), -400); assert.equal(M.pointsPour(400, true, { ...c, estReplique: true }), 200); assert.equal(M.pointsPour(400, false, { ...c, penalite: false }), 0); assert.equal(M.pointsPour(700, false, { penalite: false, mise: true }), -700);
  for (let i = 0; i < 300; i++) { const p = M.nouveauPlateau(B, ord.slice(0, 6), 5, 200, { vues: {}, pris: new Set() }); assert.equal(p.flatMap(k => k.cases).filter(x => x.dd).length, 0);
    const media = p.flatMap(k => k.cases.map(x => B.parId.get(x.id))).filter(q => q.m).map(q => q.m + q.x);
    assert.equal(new Set(media).size, media.length); } console.log('pointage correct, aucun bonus ni média répété'); }

// 6. Médias : écartés si l'option est à Non; hors ligne, seuls les drapeaux et cartes restent; contre la montre, aucun extrait à écouter
{ const n = { oui: 0 }; for (let i = 0; i < 3000; i++) { const c = ord[i % ord.length], lv = 1 + i % 5;
    assert(!M.piger(B, c, lv, { medias: false })?.m); const h = M.piger(B, c, lv, { enLigne: false }); assert(!h?.m || M.LOCAUX.includes(h.m)); const t = M.piger(B, c, lv, { lecture: false }); assert(!t?.m || !M.LECTURE.includes(t.m));
    if (M.piger(B, c, lv)?.m) n.oui++; } console.log(`médias : ${nbM} questions, ${Math.round(n.oui / 30)} % des tirages quand l'option est à Oui`); }

// Les deux manches épuisent la sélection avant de réutiliser un sujet.
for (const taille of [1, 3, 6, 8, 12, 35]) {
  const pool = ord.slice(0, taille);
  const a = M.tirageFiltre(pool, 6), b = M.tirageFiltre(pool, 6, a);
  for (const tour of [a, b]) {
    assert.equal(new Set(tour).size, Math.min(6, taille));
    assert(tour.every(c => pool.includes(c)));
  }
  assert.equal(new Set([...a, ...b]).size, Math.min(12, taille));
}
assert.equal(M.tourSuivant(0, 2, {0: 100}), 1);
assert.equal(M.tourSuivant(1, 2, {0: -100, 1: 100}), 0);
assert.equal(M.tourSuivant(1, 3, {2: 0}), 2);
assert.equal(M.tourSuivant(1, 3, {}), 1);
assert.equal(M.tourSuivant(0, 1, {0: 100}), 0);
console.log('Sélection et alternance validées');
