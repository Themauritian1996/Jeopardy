// Moteur du jeu : banque, tirage sans répétition, choix multiples, partie. Aucune interface ici.
export const GROUPES = {
  geo: ['Géographie', 'Geography'], his: ['Histoire', 'History'], sci: ['Sciences et nature', 'Science & Nature'],
  spo: ['Sports', 'Sports'], cin: ['Écrans', 'Screens'], mus: ['Musique', 'Music'], art: ['Arts et culture', 'Arts & Culture'],
  vie: ['Vie et loisirs', 'Life & Leisure'], med: ['Images, sons et vidéos', 'Pictures, Sounds & Videos'], moi: ['Mes questions', 'My Questions'],
};
export const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const nu = s => s.replace(/\s*\([^)]*\)/g, '').trim();
export const melange = (a, r = Math.random) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// medias : { code de collection: texte }. Une question avec média appartient à la fois à sa collection (v) et à son sujet naturel (c).
export function lireBanque(sujets, textes, medias = {}) {
  const parId = new Map(), parSujet = {};
  for (const [c] of sujets) {
    parSujet[c] = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
    (textes[c] || '').split('\n').forEach((l, i) => {
      if (!l.trim()) return;
      const [n, k, qf, qe, af, ae] = l.split('|').map(x => x.trim());
      const q = { id: c + (i + 1), c, n: n === 'F' ? 6 : +n, k, qf, qe, af, ae };
      parId.set(q.id, q); parSujet[c][q.n].push(q);
    });
  }
  for (const v in medias) medias[v].split('\n').forEach((l, i) => {
    if (!l.trim() || !parSujet[v]) return;
    const [n, k, c, qf, qe, af, ae, media, autres] = l.split('|').map(x => x.trim()), [, m, x, t] = media.match(/^(\w+):(.*?)(?:@(\d+))?$/);
    const q = { id: v + (i + 1), c, v, n: +n, k, qf, qe, af, ae, m, x, t: +t || 0 };
    if (autres) q.leurres = autres.split(';').map(z => { const [f, e] = z.split('='); return { f: f.trim(), e: (e ?? f).trim() }; });
    parId.set(q.id, q); parSujet[v][q.n].push(q); parSujet[c]?.[q.n].push(q);
  });
  return { sujets, parId, parSujet };
}

// Tirage : d'abord les questions jamais vues (au hasard), ensuite la plus anciennement vue.
// Médias : écartés si le joueur n'en veut pas, si l'appareil est hors ligne (sauf drapeaux et cartes, inclus dans le jeu) ou si le mode n'a pas le temps d'un extrait.
export const LOCAUX = ['drap', 'carte'], LECTURE = ['yt', 'son'];
export const jouable = (q, { medias = true, enLigne = true, lecture = true } = {}) => !q.m || medias && (enLigne || LOCAUX.includes(q.m)) && (lecture || !LECTURE.includes(q.m));
const PART_MEDIAS = .4; // chance qu'une case d'un sujet ordinaire sorte une question en image, en musique ou en vidéo, s'il en reste
export function piger(banque, c, n, ctx = {}, r = Math.random) {
  const { vues = {}, cachees = new Set(), pris = new Set() } = ctx;
  const libres = (banque.parSujet[c]?.[n] || []).filter(q => !cachees.has(q.id) && !pris.has(q.id) && !(q.m && ctx.supports?.has(q.m + ':' + q.x)) && jouable(q, ctx));
  if (!libres.length) return null;
  const neuves = libres.filter(q => !vues[q.id]);
  if (neuves.length) { const av = neuves.filter(q => q.m), sans = neuves.filter(q => !q.m), choix = av.length && (!sans.length || r() < PART_MEDIAS) ? av : sans; return choix[Math.floor(r() * choix.length)]; }
  return libres.reduce((a, b) => (vues[a.id] <= vues[b.id] ? a : b));
}
export function pigerParmi(banque, cs, n, ctx, r = Math.random) { // le même tirage, sur plusieurs sujets
  const xs = melange(cs, r).map(c => piger(banque, c, n, ctx, r)).filter(Boolean);
  if (!xs.length) return null;
  const v = ctx.vues || {}, neuves = xs.filter(q => !v[q.id]);
  return neuves[0] || xs.reduce((a, b) => (v[a.id] <= v[b.id] ? a : b));
}

// Les exclusions restent valides même quand la sélection est petite.
export function tirageFiltre(pool, taille, deja = [], r = Math.random) {
  const vus = new Set(deja);
  const frais = melange(pool.filter(c => !vus.has(c)), r);
  const retour = melange(pool.filter(c => vus.has(c)), r);
  return frais.concat(retour).slice(0, taille);
}

// Le tour appartient à l’équipe qui choisit la case, même en cas de réplique.
export function tourSuivant(main, nombre, resultats) {
  return Object.keys(resultats || {}).length ? (main + 1) % nombre : main;
}

// Sujets d'une manche : ceux que le joueur a choisis d'abord, puis les moins joués, au plus deux par grande famille.
export function tirerSujets(banque, n, { vues = {}, choisis = [], permis = [], exclus = [], ctx = {} } = {}, r = Math.random) {
  const epuise = c => [1, 2, 3, 4, 5].some(k => !(banque.parSujet[c]?.[k] || []).some(q => !vues[q.id] && jouable(q, ctx))) ? 1e4 : 0;
  const vu = c => [1, 2, 3, 4, 5].reduce((s, k) => s + (banque.parSujet[c]?.[k] || []).filter(q => vues[q.id]).length, 0);
  const frais = l => melange(l, r).map(c => [c, vu(c) + epuise(c)]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  const out = frais(choisis.filter(c => !exclus.includes(c))).slice(0, n), fam = c => banque.sujets.find(s => s[0] === c)?.[4], reste = frais(permis.filter(c => !exclus.includes(c) && !out.includes(c)));
  for (const max of [2, 99]) for (const c of reste) { if (out.length >= n) break; if (!out.includes(c) && out.filter(x => fam(x) === fam(c)).length < max) out.push(c); }
  return melange(out, r);
}

// Choix multiples : la bonne réponse et trois leurres du même type.
export function choix(banque, q, r = Math.random) {
  const bon = { f: nu(q.af), e: nu(q.ae), ok: true };
  const cle = x => norm(x.e).replace(/^(the|a|an) /, ''), pris = new Set([cle(bon), norm(bon.f)]);
  const indice = ' ' + norm(q.qf) + ' ' + norm(q.qe) + ' ';
  const out = [bon];
  const ajoute = x => {
    const k = cle(x), f = norm(x.f);
    if (!k || pris.has(k) || pris.has(f) || indice.includes(' ' + k + ' ')) return;
    if ([...pris].some(p => p.length > 3 && k.length > 3 && (p.includes(k) || k.includes(p)))) return;
    pris.add(k); pris.add(f); out.push(x);
  };
  for (const x of q.leurres || []) if (out.length < 4) ajoute(x);
  if (q.k === 'D') {
    const m = q.af.replace(/(\d)[\s\u00a0\u202f](?=\d{3})/g, '$1').match(/^\D*(\d+)/), v = m ? +m[1] : NaN;
    if (/^\d+$/.test(nu(q.af).replace(/[\s\u00a0\u202f]/g, '')) && v < 1e5) {
      const an = v >= 1000 && v <= 2100;
      const pas = an ? [2, 3, 4, 5, 6, 8, 10, 12, 15, 20] : v <= 12 ? [1, 2, 3, 4] : v <= 60 ? [1, 2, 3, 4, 5, 6, 8, 10] : [Math.round(v * .1) || 5, Math.round(v * .2) || 10, Math.round(v * .3) || 15, Math.round(v * .5) || 25];
      const max = an ? 2024 : Infinity;
      for (let t = 0; out.length < 4 && t < 200; t++) {
        const w = v + (r() < .5 ? -1 : 1) * pas[Math.floor(r() * pas.length)];
        if (w > 0 && w <= max) ajoute({ f: String(w), e: String(w) });
      }
    }
  }
  const fem = x => /^(la|une) /i.test(x), plu = x => /^(les|des) /i.test(x);
  const g = banque.sujets.find(s => s[0] === q.c)?.[4], naturel = () => Object.values(banque.parSujet[q.c]).flat();
  const memeSujet = Object.values(banque.parSujet[q.v || q.c]).flat();
  const memeGroupe = () => banque.sujets.filter(s => s[4] === g && s[0] !== q.c && s[0] !== 'ori').flatMap(s => Object.values(banque.parSujet[s[0]]).flat());
  const tous = () => banque.sujets.filter(s => s[0] !== 'ori' && s[4] !== 'med').flatMap(s => Object.values(banque.parSujet[s[0]]).flat());
  // « cette langue », « cet instrument » : les leurres qui répondent au même mot passent en premier
  const mots = z => new Set([...norm(z.qf).matchAll(q.m ? /\b(?:ce|cet|cette|ces|quel|quelle|quels|quelles) (?:(?:petit|petite|grand|grande|celebre|vieux|vieille|ancien|ancienne|jeune|futur|premier|premiere) )?([a-z]{4,})/g : /\b(?:ce|cet|cette|ces) (?:(?:petit|petite|grand|grande|celebre|vieux|vieille|ancien|ancienne|jeune|premier|premiere) )?([a-z]{4,})/g)].map(m => m[1].replace(/s$/, '')).filter(m => !/^(petite?|grande?|celebre|vieux|vieille|ancien|ancienne|jeune|premiere?|nombre|annee|drole|enorme|etrange)$/.test(m)));
  const mq = mots(q), meme = x => x.k === q.k && x.n !== 6 && [...mots(x)].some(m => mq.has(m));
  for (const [src, filtre] of [
    ...(q.k === 'D' || 'HW'.includes(q.k) ? [] : [[() => memeSujet, meme], ...(q.m ? [[naturel, meme]] : []), [memeGroupe, meme]]),
    [() => memeSujet, x => x.k === q.k && plu(x.af) === plu(q.af) && fem(x.af) === fem(q.af)],
    [() => memeSujet, x => x.k === q.k], ...(q.m ? [[naturel, x => x.k === q.k]] : []), [memeGroupe, x => x.k === q.k], [tous, x => x.k === q.k], [tous, () => true],
  ]) {
    if (out.length >= 4) break;
    // les leurres de niveau voisin d'abord, pour que la bonne réponse ne se démarque pas
    for (const x of melange(src().filter(filtre), r).sort((a, b) => Math.abs(a.n - q.n) - Math.abs(b.n - q.n) || 0).slice(0, 40)) {
      if (out.length >= 4) break; ajoute({ f: nu(x.af), e: nu(x.ae) });
    }
  }
  return melange(out, r);
}

// « Qu'est-ce que Netflix ? », comme à la télé et dans la version de Noël
export function enQuestion(q, langue) {
  const a = langue === 'fr' ? q.af : q.ae, m = a.match(/^(.*?)(\s*\([^)]*\))?$/), x = m[1], par = m[2] || '';
  if (langue === 'fr') {
    if (/^«|^(il|elle|de) /i.test(x)) return a;
    const plu = /^(les|des) /i.test(x);
    if ('HW'.includes(q.k)) return `Qui est ${x}\u00a0?${par}`;
    if (q.k === 'G') return `${plu ? 'Qui sont' : 'Qui est'} ${x}\u00a0?${par}`;
    if (plu) return `Que sont ${x}\u00a0?${par}`;
    if (/^(du|de la|de l'|au|aux|en|à|on) /i.test(x)) return a;
    return `${/^[aeiouyàâéèêëîïôûœ]/i.test(x) && !/^(un|une|onz)/i.test(x) || /^une? /i.test(x) ? "Qu'est-ce qu'" : "Qu'est-ce que "}${x}\u00a0?${par}`;
  }
  if (/^["“]/.test(x) || /^it /i.test(x)) return a;
  if ('HW'.includes(q.k)) return `Who is ${x}?${par}`;
  if (q.k === 'G') return `Who are ${x}?${par}`;
  if (/^(les|des) /i.test(q.af) && /([^s]s|^the [A-Z]\S*)$/.test(x)) return `What are ${x}?${par}`;
  if (/ (River|Sea|Ocean|Desert|Canal|Islands|Mountains|Empire|Bridge)$/.test(x) && !/^(the |Tower Bridge)/i.test(x)) return `What is the ${x}?${par}`;
  return `What is ${x}?${par}`;
}

// --- Partie sur plateau ---
export function nouveauPlateau(banque, cats, rangs, valeurBase, ctx, r = Math.random) {
  // Une même photo ou vidéo peut illustrer plusieurs indices.
  const supports = new Set();
  ctx = { ...ctx, supports };
  const plateau = cats.map(c => ({ c, cases: Array.from({ length: rangs }, (_, i) => {
    const n = rangs === 5 ? i + 1 : rangs === 3 ? [1, 3, 5][i] : rangs === 4 ? [1, 2, 4, 5][i] : i + 1;
    let q = piger(banque, c, n, ctx, r);
    if (q && ctx.vues?.[q.id]) q = [n - 1, n + 1].filter(m => m > 0 && m < 6).map(m => piger(banque, c, m, ctx, r)).find(x => x && !ctx.vues[x.id]) || q; // niveau épuisé : une nouvelle du niveau voisin plutôt qu'une reprise
    if (q) ctx.pris.add(q.id);
    if (q?.m) supports.add(q.m + ":" + q.x);
    return { id: q?.id || null, val: valeurBase * (i + 1), fait: !q, dd: false };
  }) }));
  return plateau;
}
export function pointsPour(val, juste, { penalite, replique, estReplique, mise }) {
  const v = estReplique && replique === 'demi' ? val / 2 : val;
  return juste ? v : (penalite || mise) ? -v : 0;
}
