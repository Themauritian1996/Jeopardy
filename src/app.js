import { GROUPES, lireBanque, piger, pigerParmi, tirerSujets, tirageFiltre, tourSuivant, choix, enQuestion, nouveauPlateau, pointsPour, melange, jouable, LECTURE } from './moteur.js';
import { T } from './textes.js';

const $ = (s, r = document) => r.querySelector(s), app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// --- Mémoire de l'appareil (le jeu marche aussi si elle est refusée) ---
const secours = {};
const lit = (k, d) => { try { const v = localStorage.getItem('jp_' + k); return v ? JSON.parse(v) : d; } catch { return secours[k] ?? d; } };
const ecrit = (k, v) => { secours[k] = v; try { localStorage.setItem('jp_' + k, JSON.stringify(v)); return true; } catch { return false; } };
const efface = k => { delete secours[k]; try { localStorage.removeItem('jp_' + k); } catch {} };

const COUL = ['#e5484d', '#2f9e5b', '#3b82f6', '#e8890c', '#a855f7', '#0fa3b1'];
const EMO = ['🦊', '🐻', '🦉', '🐙', '🦁', '🐸', '🦄', '🐧', '🐯', '🦈', '🐝', '🐢'];
const TOUCHES = ['A', 'G', 'L', 'P', 'X', 'M'];
let reg = { lang: 'fr', deux: true, theme: 'systeme', son: true, ...lit('reglages', {}) };
let vues = lit('vues', {}), modifs = lit('modifs', {}), cachees = new Set(lit('cachees', [])), miens = lit('miens', []), records = lit('records', {});
let prefs = { equipes: [{ nom: '', emo: '🦊' }, { nom: '', emo: '🐻' }], sujets: [], reponse: 'voix', chrono: 30, penalite: true, replique: 'plein', finale: true, medias: true, manches: 2, nbCats: 6, rangs: 5, base: 100, forme: true, duree: 120, niveaux: [1, 2, 3, 4, 5], ...lit('prefs', {}) };
let G = lit('partie', null), S = null, ecran = 'accueil', modeChoisi = null, editeur = null, confirme = null;
let banque;

const t = (k, ...a) => { const v = T[reg.lang][k]; return typeof v === 'function' ? v(...a) : v ?? k; };
const montant = n => { const s = Math.abs(n).toLocaleString(reg.lang === 'fr' ? 'fr-CA' : 'en-CA'); return (n < 0 ? '−' : '') + (reg.lang === 'fr' ? s + '\u00a0$' : '$' + s); };
// Texte de contenu dans une langue ou les deux
const bi = (f, e) => { const [a, b, la, lb] = reg.lang === 'fr' ? [f, e, 'fr', 'en'] : [e, f, 'en', 'fr'];
  return reg.deux && a !== b && b ? `<span class="l1" lang="${la}">${esc(a)}</span><span class="l2" lang="${lb}">${esc(b)}</span>` : `<span class="l1" lang="${la}">${esc(a || b)}</span>`; };

function chargerBanque() {
  const D = window.__BANQUE__;
  const sujets = D.sujets.concat((D.collections || []).map(c => [...c, 'med']), miens.map(m => [m.id, '⭐', m.titre, m.titre, 'moi']));
  banque = lireBanque(sujets, D.textes, D.medias);
  for (const q of banque.parId.values()) if (q.m === 'son' && D.sons[q.x]) { q.src = q.x; q.x = D.sons[q.x]; }
  for (const m of miens) for (const [n, q] of Object.entries(m.qs)) {
    if (!q.qf || !q.af) continue;
    const o = { id: m.id + '_' + n, c: m.id, n: +n, k: 'M', qf: q.qf, qe: q.qe || q.qf, af: q.af, ae: q.ae || q.af, img: q.img };
    banque.parId.set(o.id, o); banque.parSujet[m.id][n].push(o);
  }
  for (const id in modifs) { const q = banque.parId.get(id); if (q) Object.assign(q, modifs[id]); }
}
const sujet = c => banque.sujets.find(s => s[0] === c) || [c, '⭐', c, c, 'moi'];
const nomSujet = c => { const s = sujet(c); return s[1] + ' ' + (reg.lang === 'fr' ? s[2] : s[3]); };
// Un sujet est proposé s'il lui reste de quoi jouer : les collections d'images et de sons disparaissent hors ligne ou si l'option est à Non
const modeJeu = () => ecran === 'solo' && S ? S.mode : ecran === 'partie' && G ? G.mode : modeChoisi;
const offert = s => s[4] !== 'med' || [1, 3, 5].every(n => banque.parSujet[s[0]][n].some(q => jouable(q, ctx())));
const ordinaires = () => banque.sujets.filter(s => s[4] !== 'moi' && s[0] !== 'ori' && offert(s)).map(s => s[0]);
const ctx = (pris = new Set()) => ({ vues, cachees, pris, medias: prefs.medias, enLigne: navigator.onLine !== false, lecture: modeJeu() !== 'chrono' });
const voir = id => { vues[id] = Date.now(); ecrit('vues', vues); };
const totalQ = () => [...banque.parId.values()].filter(q => sujet(q.c)[4] !== 'moi').length;
const nomEq = i => { i = +i; const e = G.equipes[i]; return `${e.emo} ${e.nom || t('equipe') + ' ' + (i + 1)}`; };
const sauve = () => ecrit('partie', G);

// --- Sons ---
let ac;
function son(type) {
  if (!reg.son) return;
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    const notes = { ouvre: [[392, 0, .09], [587, .08, .14]], buzz: [[220, 0, .16]], juste: [[523, 0, .1], [659, .09, .1], [784, .18, .2]], faux: [[196, 0, .16], [147, .14, .26]], tic: [[880, 0, .04]], fin: [[330, 0, .14], [247, .15, .28]], double: [[523, 0, .08], [659, .08, .08], [784, .16, .08], [1047, .24, .28]], gagne: [[523, 0, .12], [523, .13, .1], [659, .24, .12], [784, .37, .14], [1047, .52, .4]] }[type];
    for (const [f, d, l] of notes) { const o = ac.createOscillator(), g = ac.createGain(), x = ac.currentTime + d; o.type = type === 'buzz' || type === 'faux' ? 'square' : 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.0001, x); g.gain.exponentialRampToValueAtTime(type === 'tic' ? .05 : .14, x + .01); g.gain.exponentialRampToValueAtTime(.0001, x + l); o.connect(g).connect(ac.destination); o.start(x); o.stop(x + l + .02); }
  } catch {}
}
function lireVoix(q) {
  try { speechSynthesis.cancel(); const lire = (txt, l) => { const u = new SpeechSynthesisUtterance(txt); u.lang = l === 'fr' ? 'fr-CA' : 'en-CA'; speechSynthesis.speak(u); };
    lire(reg.lang === 'fr' ? q.qf : q.qe, reg.lang); if (reg.deux && q.qf !== q.qe) lire(reg.lang === 'fr' ? q.qe : q.qf, reg.lang === 'fr' ? 'en' : 'fr'); } catch {}
}
const taire = () => { arreterMedia(); try { speechSynthesis.cancel(); } catch {} };
let verrou; const eveille = async on => { try { if (on) verrou ||= await navigator.wakeLock.request('screen'); else { await verrou?.release(); verrou = null; } } catch {} };

// --- Chrono ---
let tic = null, chrono = { reste: 0, total: 0, fin: null };
function lancerChrono(sec, fin) { arreterChrono(); if (!sec) return; chrono = { reste: sec, total: sec, fin }; const debut = Date.now();
  tic = setInterval(() => { const r = Math.max(0, sec - (Date.now() - debut) / 1000), avant = Math.ceil(chrono.reste); chrono.reste = r; majChrono();
    if (Math.ceil(r) !== avant && r > 0 && r <= 5) son('tic'); if (r <= 0) { arreterChrono(); fin(); } }, 100); majChrono(); }
function arreterChrono() { clearInterval(tic); tic = null; }
function majChrono() { const e = $('#chrono'); if (e) { const n = Math.ceil(chrono.reste); if (e.dataset.n !== String(n)) { e.dataset.n = n; $('b', e).textContent = n; e.classList.toggle('presse', n <= 5); } e.style.setProperty('--p', chrono.reste / (chrono.total || 1)); } }
const htmlChrono = () => tic ? `<div id="chrono" class="chrono" data-n="" style="--p:${chrono.reste / chrono.total}" role="timer"><b>${Math.ceil(chrono.reste)}</b></div>` : '';

// --- Images, sons et vidéos dans la question ---
// Le lecteur YouTube est l'original, visible et complet; il ne s'ouvre qu'au toucher, pour ne pas montrer le titre trop tôt.
let audio = null, lecteur = null;
const commons = (f, w) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(f)}${w ? '?width=' + w : ''}`;
const enCours = () => banque.parId.get(ecran === 'solo' ? S?.q : G?.phase === 'finale' ? G.f?.id : G?.q?.id);
function vMedia(q) {
  if (!q.m) return '';
  if (q.m === 'drap' || q.m === 'carte' || q.m === 'img') return `<figure class="media"><img class="photo ${q.m}" data-photo src="${esc(q.m === 'img' ? commons(q.x, 960) : window.__BANQUE__.svg?.[q.m + ':' + q.x] || `./medias/${q.m === 'drap' ? 'drapeaux' : 'cartes'}/${q.x}.svg`)}" alt="${t('imageQ')}"></figure>`;
  const son = q.m === 'son';
  return `<figure class="media" id="media"><button class="lire" data-a="jouerMedia"><i>▶</i><span>${t(son ? 'ecouter' : 'regarder')}</span></button>${son ? '<progress id="avance" max="1" value="0"></progress>' : ''}</figure>`;
}
function panneMedia() { // jamais de cul-de-sac : on peut changer de question ou répondre quand même
  const e = $('.media'); if (!e || e.classList.contains('panne')) return; audio?.pause(); audio = lecteur = null; e.classList.add('panne');
  e.innerHTML = `<p>${t(navigator.onLine === false ? 'horsLigne' : 'panne')}</p>${btn('reMedia', t('reessayer'), 'doux petit')}${(ecran === 'solo' ? S.rep == null && !S.montre : ['buzz', 'repond'].includes(G?.q?.etape)) ? btn('changerQ', '↻ ' + t('autreQ'), 'doux petit') : ''}`;
}
function jouerMedia() {
  const q = enCours(), e = $('#media'); if (!q || !e) return; try { speechSynthesis.cancel(); } catch {}
  if (q.m === 'son') {
    if (!audio) { audio = new Audio(q.x); audio.dataset.id = q.id; if (q.t) audio.currentTime = q.t;
      const etat = () => { const i = $('.lire i'), s = $('.lire span'); if (i && audio) { i.textContent = audio.paused ? '▶' : '❚❚'; s.textContent = t(audio.paused ? 'ecouter' : 'pause'); } };
      for (const x of ['play', 'pause', 'ended']) audio.addEventListener(x, etat); audio.addEventListener('error', panneMedia);
      audio.addEventListener('timeupdate', () => { const p = $('#avance'), d = audio?.duration; if (p && d) { const fin = Math.min(d, q.t + 60); p.value = Math.min(1, (audio.currentTime - q.t) / (fin - q.t)); if (audio.currentTime >= fin) { audio.pause(); audio.currentTime = q.t; } } }); }
    audio.paused ? audio.play().catch(x => { if (x.name !== 'AbortError') panneMedia(); }) : audio.pause();
  } else {
    if (navigator.onLine === false) return panneMedia();
    e.innerHTML = `<iframe class="video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" title="${t('regarder')}" src="https://www.youtube-nocookie.com/embed/${q.x}?autoplay=1&playsinline=1&rel=0&start=${q.t}&hl=${reg.lang}&enablejsapi=1&origin=${encodeURIComponent(location.origin)}"></iframe>`;
    lecteur = $('iframe', e); ecouteLecteur(lecteur);
    if (ecran === 'solo' ? S.rep == null && !S.montre : ['buzz', 'repond'].includes(G?.q?.etape)) e.insertAdjacentHTML('beforeend', btn('changerQ', t('jouePas'), 'lien'));
  }
  demarrerApresLecture();
}
// Le lecteur ne signale ses erreurs qu'à qui s'est présenté : on se présente jusqu'à ce qu'il réponde.
function ecouteLecteur(f) {
  let n = 0; const dit = o => { try { f.contentWindow.postMessage(JSON.stringify({ id: 1, channel: 'widget', ...o }), '*'); } catch {} };
  const id = setInterval(() => { if (lecteur !== f || !f.isConnected || f.repond || ++n > 60) return clearInterval(id); dit({ event: 'listening' }); dit({ event: 'command', func: 'addEventListener', args: ['onError'] }); }, 250);
}
window.addEventListener('message', e => {
  if (!lecteur || e.source !== lecteur.contentWindow || !/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin)) return;
  try { const d = JSON.parse(e.data); if (d.event === 'onReady' || d.event === 'initialDelivery') { lecteur.contentWindow.postMessage('{"event":"command","func":"addEventListener","args":["onError"],"id":1,"channel":"widget"}', '*'); lecteur.repond = true; }
    if (d.event === 'onError' || d.info?.videoData?.errorCode) panneMedia(); } catch {}
});
document.addEventListener('error', e => { const i = e.target; if (!i.matches?.('[data-photo]')) return; if (i.dataset.photo) return panneMedia(); i.dataset.photo = '1'; setTimeout(() => { if (i.isConnected) i.src += (i.src.includes('?') ? '&' : '?') + 'r=1'; }, 1200); }, true);
function arreterMedia() { if (audio) { audio.pause(); audio = null; } if (lecteur) { lecteur.remove(); lecteur = null; } }
// Le chrono d'un extrait ne part qu'au moment où on le fait jouer
const attendLecture = q => q && LECTURE.includes(q.m);
function demarrerApresLecture() {
  if (tic) return;
  if (ecran === 'partie' && G?.q && !G.q.joue && ['buzz', 'repond'].includes(G.q.etape)) { G.q.joue = true; sauve(); if (G.q.vu) return; departChrono(); }
  else if (ecran === 'solo' && S?.mode === 'survie' && S.rep == null && !S.joue) { S.joue = true; lancerChrono(35, () => repondreSolo(-1)); } else return;
  if (!$('#chrono') && tic) { $('.fiche .etiq')?.insertAdjacentHTML('afterend', htmlChrono()); majChrono(); }
}
const credit = q => { if (!q.m || q.m === 'drap' || q.m === 'carte') return ''; const c = window.__BANQUE__.credits?.[q.src || q.x] || [], u = q.m === 'yt' ? 'https://www.youtube.com/watch?v=' + q.x : 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent((q.src || q.x).replace(/ /g, '_'));
  return `<p class="credit"><a href="${esc(u)}" target="_blank" rel="noopener">${esc(q.m === 'yt' ? t('surYT') : [c[0], c[1], 'Wikimedia Commons'].filter(Boolean).join(' · '))}</a></p>`; };
const vRevoir = q => attendLecture(q) || q.m ? vMedia(q) : '';

// --- Rendu ---
const seg = (nom, val, opts) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button data-a="${nom}" data-v="${v}" aria-pressed="${String(v) === String(val)}">${esc(l)}</button>`).join('')}</div>`;
const ligne = (l, c, aide = '') => `<div class="ligne"><span>${esc(l)}${aide ? `<small>${esc(aide)}</small>` : ''}</span>${c}</div>`;
const btn = (a, l, cls = '', extra = '') => `<button class="btn ${cls}" data-a="${a}" ${extra}>${l}</button>`;
const langue = () => reg.deux ? 'deux' : reg.lang;

function rendre(garde) {
  arreterMedia();
  if (!garde) document.querySelectorAll('.confettis').forEach(e => e.remove());
  const y = window.scrollY;
  document.documentElement.lang = reg.lang; document.title = t('titre');
  const enJeu = ecran === 'partie' || ecran === 'solo';
  app.innerHTML = `<header class="tete"><button class="marque" data-a="accueil" aria-label="${t('accueil')}"><i>?</i><span>${t('titre')}</span></button>
    <div class="outils">${seg('langue', langue(), [['fr', 'FR'], ['en', 'EN'], ['deux', 'FR+EN']])}<button class="rond" data-a="reglages" aria-label="${t('reglages')}" title="${t('reglages')}">${ico.reglage}</button></div></header>
    <main class="${ecran}">${({ accueil: vAccueil, preparer: vPreparer, partie: vPartie, solo: vSolo, regles: vRegles, miens: vMiens })[ecran]()}</main>`;
  if (garde) window.scrollTo(0, y); else window.scrollTo(0, 0);
  if (!$('#feuille').hidden) feuille(feuilleActive);
  majChrono(); eveille(enJeu);
}
const ico = {
  reglage: '<svg viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h2M10 17h10M14 4.5v5M6 14.5v5" /></svg>',
  son: '<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18V6L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>',
  crayon: '<svg viewBox="0 0 24 24"><path d="M5 19l1-4L16.5 4.500l3 3L9 18z"/></svg>',
  oeil: '<svg viewBox="0 0 24 24"><path d="M3 12s3.500-6 9-6 9 6 9 6-3.500 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.500"/></svg>',
  cache: '<svg viewBox="0 0 24 24"><path d="M4 4l16 16M9.500 6.400A9 9 0 0 1 12 6c5.500 0 9 6 9 6a17 17 0 0 1-3 3.500M6 8.200A16 16 0 0 0 3 12s3.500 6 9 6c1 0 1.900-.2 2.700-.5"/></svg>',
};

const MODES = [['classique', '🏆', 1], ['rapide', '⚡', 1], ['perso', '🎛️', 1], ['chrono', '⏱️', 0], ['survie', '❤️', 0], ['libre', '📖', 0]];
function vAccueil() {
  const carte = ([m, e]) => `<button class="mode m-${m}" data-a="mode" data-v="${m}"><i>${e}</i><b>${t('m_' + m)}</b><span>${t('d_' + m)}</span></button>`;
  return `<section class="une"><h1>${t('titre')}</h1><p>${esc(t('slogan', totalQ().toLocaleString(reg.lang + '-CA'), ordinaires().length))}</p></section>
  ${G ? `<section class="reprise"><div><b>${t('m_' + G.mode)}, ${G.phase === 'finale' ? t('finale') : t('manche', G.manche)}</b><span>${G.equipes.map((e, i) => `${esc(nomEq(i))} ${montant(e.score)}`).join(' · ')}</span></div><div class="rang">${btn('abandon', confirme === 'abandon' ? t('abandonSur') : t('abandonner'), 'doux')}${btn('reprendre', t('reprendre'), 'or')}</div></section>` : ''}
  <h2>${t('plateau')}</h2><div class="modes">${MODES.filter(m => m[2]).map(carte).join('')}</div>
  <h2>${t('solo')}</h2><div class="modes">${MODES.filter(m => !m[2]).map(carte).join('')}</div>
  <div class="liens">${btn('miens', '⭐ ' + t('mesQ'), 'doux')}${btn('regles', t('regles'), 'doux')}</div><p class="mention">${esc(t('mention'))}</p>`;
}

function besoinSujets() { const p = config(); return p.solo ? 0 : p.nbCats * p.manches; }
function config() { // options réelles selon le mode
  const m = modeChoisi, p = { ...prefs, mode: m };
  if (m === 'classique') Object.assign(p, { manches: 2, nbCats: 6, rangs: 5, base: 100, finale: true });
  if (m === 'rapide') Object.assign(p, { manches: 1, nbCats: 5, rangs: 5, base: 100, finale: true });
  if (['chrono', 'survie', 'libre'].includes(m)) p.solo = true;
  return p;
}
let apercu = null;
function disponibles(p) {
  return banque.sujets.filter(([c, , , , g]) => {
    if (c === 'ori' && (p.solo ? p.mode !== 'libre' : p.reponse === 'choix')) return false;
    if (g === 'moi' && (p.solo || !Object.values(banque.parSujet[c]).flat().length)) return false;
    return offert(sujet(c));
  });
}
function selection(p) {
  const actifs = disponibles(p).map(s => s[0]);
  return prefs.sujets.filter(c => actifs.includes(c));
}
function modifierSelection(codes) {
  apercu = null;
  prefs.sujets = codes;
  prefs.filtre = true;
  sauvePrefs();
  rendre(true);
}
function poolActif(p) {
  const codes = selection(p);
  return prefs.filtre || prefs.sujets.length ? codes : ordinaires();
}
function tirageActif(p) {
  const pool = poolActif(p);
  if (apercu?.some(c => !pool.includes(c))) apercu = null;
  return apercu || pool;
}
function vPreparer() {
  const p = config(), m = modeChoisi, moi = p.solo;
  let h = `<div class="entete"><button class="btn doux petit" data-a="accueil">‹ ${t('retour')}</button><h1>${t('m_' + m)}</h1><p>${t('d_' + m)}</p></div><div class="colonnes"><div>`;
  if (!moi) h += `<section class="carte"><h2>${t('equipes')}</h2>${prefs.equipes.map((e, i) => `<div class="equipe" style="--c:${COUL[i]}"><button class="emo" data-a="emo" data-v="${i}" aria-label="emoji">${e.emo}</button><input data-i="eq" data-v="${i}" value="${esc(e.nom)}" maxlength="18" placeholder="${t('equipe')} ${i + 1}" aria-label="${esc(t('nomEquipe', i + 1))}" enterkeyhint="done">${prefs.equipes.length > 1 ? `<button class="x" data-a="eqMoins" data-v="${i}" aria-label="${t('supprimer')}">×</button>` : ''}</div>`).join('')}${prefs.equipes.length < 6 ? btn('eqPlus', '+ ' + t('ajouter'), 'doux large') : ''}</section>`;
  h += `<section class="carte"><h2>${t('options')}</h2>`;
  const oui = [['true', t('oui')], ['false', t('non')]];
  if (!moi) {
    h += ligne(t('reponse'), seg('p_reponse', prefs.reponse, [['voix', t('voix')], ['choix', t('choix')]]));
    h += ligne(t('chrono'), seg('p_chrono', prefs.chrono, [[15, '15'], [30, '30'], [60, '60'], [0, '∞']]));
    h += ligne(t('penalite'), seg('p_penalite', prefs.penalite, [['true', t('perd')], ['false', t('perdPas')]]));
    h += ligne(t('replique'), seg('p_replique', prefs.replique, [['plein', t('plein')], ['demi', t('demi')], ['non', t('non')]]));
    if (m === 'perso') h += ligne(t('manches'), seg('p_manches', prefs.manches, [[1, 1], [2, 2]])) + ligne(t('nbSujets'), seg('p_nbCats', prefs.nbCats, [[3, 3], [4, 4], [5, 5], [6, 6]])) + ligne(t('rangs'), seg('p_rangs', prefs.rangs, [[3, 3], [4, 4], [5, 5]])) + ligne(t('valeurs'), seg('p_base', prefs.base, [[100, montant(100)], [200, montant(200)], [500, montant(500)]])) + ligne(t('finale'), seg('p_finale', prefs.finale, oui));
  } else {
    if (m === 'chrono') h += ligne(t('duree'), seg('p_duree', prefs.duree, [[60, '1 min'], [120, '2 min'], [180, '3 min']]));
    if (m === 'libre') h += ligne(t('reponse'), seg('p_reponse', prefs.reponse, [['voix', t('voix')], ['choix', t('choix')]])) + ligne(t('niveaux'), `<div class="seg multi" role="group">${[1, 2, 3, 4, 5].map(n => `<button data-a="niveau" data-v="${n}" aria-pressed="${prefs.niveaux.includes(n)}">${n * 100}</button>`).join('')}</div>`);
  }
  h += ligne(t(m === 'chrono' ? 'images' : 'medias'), seg('p_medias', prefs.medias, oui));
  if (!moi || m === 'libre') h += ligne(t('forme'), seg('p_forme', prefs.forme, oui));
  const visibles = disponibles(p), nb = selection(p).length, pool = tirageActif(p);
  const info = !pool.length ? t('videSujets') : moi ? t('choisisSujets', nb) : t('besoin', nb, besoinSujets());
  h += `</section></div><section class="carte sujets"><div class="titre"><div><h2>${t('sujets')}</h2><p role="status">${esc(info)}</p></div>
    <div class="rang">${btn('sTous', t('tous'), 'doux petit')}${btn('sAucun', t('aucun'), 'doux petit')}${btn('sHasard', '🎲 ' + t('hasard'), 'doux petit', pool.length ? '' : 'disabled')}</div></div>`;
  if (apercu) h += `<div class="tirage" aria-live="polite"><strong>${t('tirage')}</strong> ${apercu.map(c => esc(nomSujet(c))).join(' · ')}</div>`;
  for (const [g, [f, e]] of Object.entries(GROUPES)) {
    const ss = visibles.filter(s => s[4] === g); if (!ss.length) continue;
    const tous = ss.every(s => prefs.sujets.includes(s[0]));
    h += `<div class="groupe g-${g}"><button class="gt" data-a="groupe" data-v="${g}" aria-pressed="${tous}">${esc(reg.lang === 'fr' ? f : e)}</button><div class="puces">${ss.map(s => { const qs = Object.values(banque.parSujet[s[0]]).flat(), v = qs.filter(q => vues[q.id]).length;
      return `<button class="puce" data-a="sujet" data-v="${s[0]}" aria-pressed="${prefs.sujets.includes(s[0])}"><i>${s[1]}</i>${esc(reg.lang === 'fr' ? s[2] : s[3])}<small class="compte" aria-label="${esc(t('vues', v, qs.length))}">${v}/${qs.length}</small>${v ? `<em style="--v:${v / qs.length}" title="${esc(t('vues', v, qs.length))}"></em>` : ''}</button>`; }).join('')}</div></div>`;
  }
  return h + `</section></div><div class="barre">${btn('lancer', '▶ ' + t('lancer'), 'or grand', pool.length ? '' : 'disabled')}</div>`;
}

// --- Partie sur plateau ---
function commencer() {
  const p = config();
  const pool = tirageActif(p);
  if (!pool.length) return rendre(true);
  if (p.solo) return commencerSolo(p, pool);
  G = { mode: p.mode, cfg: { reponse: p.reponse, chrono: p.chrono, penalite: p.penalite, replique: p.replique, finale: p.finale, manches: p.manches, nbCats: p.nbCats, rangs: p.rangs, base: p.base, forme: p.forme, sujets: (apercu || prefs.filtre || prefs.sujets.length) ? pool : [] },
    equipes: prefs.equipes.map(e => ({ ...e, score: 0 })), manche: 0, main: 0, cats: [], phase: 'plateau', q: null };
  mancheSuivante(); ecran = 'partie'; rendre();
}
const sujetDisponible = c => banque.parSujet[c] && offert(sujet(c));
function mancheSuivante() {
  const pool = G.cfg.sujets.filter(sujetDisponible);
  if (G.cfg.sujets.length && !pool.length) {
    avis(t('videSujets'));
    return;
  }
  G.manche++; G.phase = 'plateau'; G.q = null;
  const cats = pool.length ? tirageFiltre(pool, G.cfg.nbCats, G.cats)
    : tirerSujets(banque, G.cfg.nbCats, { vues, permis: ordinaires(), exclus: G.cats, ctx: ctx() });
  G.cats.push(...cats);
  G.plateau = nouveauPlateau(banque, cats, G.cfg.rangs, G.cfg.base * G.manche, ctx());
  sauve();
}
const reste = () => G.plateau.flatMap(k => k.cases).filter(x => !x.fait).length;
function vPartie() {
  if (G.phase === 'finale') return vFinale();
  if (G.phase === 'fin') return vFin();
  const suite = G.manche < G.cfg.manches ? 'mancheSuivante' : G.cfg.finale ? 'allerFinale' : 'terminer', vide = !reste();
  return `<div class="etat"><p>${vide ? `<b>${t('manche', G.manche)}</b>` : `<button class="tour" data-a="choisirMain" aria-haspopup="dialog">${t('mainA')} <b style="--c:${COUL[G.main]}">${esc(nomEq(G.main))}</b> ▾</button>`}</p><span>${t('manche', G.manche)} · ${t('restantes', reste())}</span>${btn(suite, (confirme === suite ? '✓ ' : '') + t(suite), vide || confirme === suite ? 'or petit' : 'doux petit')}</div>
  <div class="plateau" style="--n:${G.plateau.length};--r:${G.cfg.rangs}">${G.plateau.map((k, i) => { const s = sujet(k.c); return `<section class="cat g-${s[4]}"><h3><i>${s[1]}</i><span>${bi(s[2], s[3])}</span></h3><div class="vals">${k.cases.map((x, j) => `<button data-a="case" data-v="${i},${j}" ${x.fait ? 'disabled' : ''} aria-label="${esc(nomSujet(k.c))}, ${montant(x.val)}">${x.fait ? '' : montant(x.val)}</button>`).join('')}</div></section>`; }).join('')}</div>
  ${tableau()}${G.q ? vQuestion() : ''}`;
}
const tableau = () => `<div class="scores" style="--n:${G.equipes.length}">${G.equipes.map((e, i) => `<button class="score ${i === G.main && G.phase === 'plateau' ? 'main' : ''}" style="--c:${COUL[i]}" data-a="ajuster" data-v="${i}"><span>${esc(nomEq(i))}</span><b class="${e.score < 0 ? 'neg' : ''}">${montant(e.score)}</b></button>`).join('')}</div>`;

function ouvrirCase(i, j) {
  const x = G.plateau[i].cases[j]; if (x.fait || !x.id) return;
  if (cachees.has(x.id)) { const autres = G.plateau.flatMap(k => k.cases.map(z => banque.parId.get(z.id))).filter(Boolean);
    const supports = new Set(autres.filter(z => z.m).map(z => z.m + ':' + z.x));
    const y = piger(banque, G.plateau[i].c, banque.parId.get(x.id).n, { ...ctx(new Set(autres.map(z => z.id))), supports });
    if (!y) { x.fait = true; sauve(); rendre(true); return; }
    x.id = y.id; }
  G.q = { i, j, id: x.id, val: x.val, etape: 'buzz', eq: null, bloques: [], mise: null, res: {}, ch: null, elimines: [] };
  if (G.equipes.length === 1) { G.q.eq = 0; G.q.etape = 'repond'; }
  montrer();
  sauve(); rendre(true);
}
function montrer() { const q = banque.parId.get(G.q.id); voir(q.id); son('ouvre'); if (G.cfg.reponse === 'choix' && !q.img && !G.q.ch) G.q.ch = choix(banque, q); departChrono(); }
function departChrono() { if (attendLecture(banque.parId.get(G.q.id)) && !G.q.joue) return; lancerChrono(G.q.joue && G.cfg.chrono ? Math.max(30, G.cfg.chrono) : G.cfg.chrono, () => { son('fin'); if (G.q && G.q.etape === 'repond' && G.q.ch) juger(false, null); else if (G.q) { G.q.etape = G.q.etape === 'buzz' ? 'fin' : G.q.etape; G.q.temps = true; sauve(); rendre(true); } }); }
function buzzer(i) { if (!G?.q || G.q.etape !== 'buzz' || G.q.bloques.includes(i) || !G.equipes[i]) return; G.q.eq = i; G.q.etape = 'repond'; G.q.temps = false; arreterChrono(); son('buzz'); if (G.q.ch) lancerChrono(G.cfg.chrono ? 15 : 0, () => { son('fin'); juger(false, null); }); sauve(); rendre(true); }
function juger(ok, k) {
  const q = G.q; if (!q || q.etape !== 'repond') return; arreterChrono(); taire();
  const pts = pointsPour(q.val, ok, { ...G.cfg, estReplique: q.bloques.length > 0 });
  G.equipes[q.eq].score += pts; q.res[q.eq] = pts; if (k != null) q.elimines.push(k);
  if (q.vu) { son(ok ? 'juste' : 'faux'); return fermerQuestion(); } // la réponse est déjà à l'écran : retour direct au plateau
  if (ok) { q.gagnant = q.eq; q.etape = 'fin'; son('juste'); }
  else { son('faux'); q.bloques.push(q.eq); const reste = G.equipes.length - q.bloques.length;
    if (G.cfg.replique === 'non' || !reste) q.etape = 'fin'; else { q.etape = 'buzz'; q.eq = null; departChrono(); } }
  sauve(); rendre(true);
}
function fermerQuestion() {
  arreterChrono(); taire();
  const q = G.q;
  if (!q) return;
  G.plateau[q.i].cases[q.j].fait = true;
  G.main = tourSuivant(G.main, G.equipes.length, q.res);
  G.q = null; sauve(); rendre(true);
}

const outilsQ = q => `<div class="outilsq"><button class="rond" data-a="lire" title="${t('lire')}" aria-label="${t('lire')}">${ico.son}</button><button class="rond" data-a="corriger" data-v="${q.id}" title="${t('corriger')}" aria-label="${t('corriger')}">${ico.crayon}</button><button class="rond" data-a="masquer" data-v="${q.id}" title="${t('masquer')}" aria-label="${t('masquer')}">${ico.cache}</button></div>`;
const repTexte = (q, forme) => forme && q.c !== 'ori' && sujet(q.c)[4] !== 'moi' ? bi(enQuestion(q, 'fr'), enQuestion(q, 'en')) : bi(q.af, q.ae);
const indice = q => `${vMedia(q)}${q.img ? `<img class="photo" src="${q.img}" alt="">` : ''}<p class="indice ${(q.qf.length + (reg.deux ? q.qe.length : 0)) > 230 ? 'long' : ''}">${bi(q.qf, q.qe)}</p>`;
const lesChoix = (ch, actif, elim, montre) => `<div class="choix">${ch.map((c, k) => `<button data-a="repondre" data-v="${k}" ${!actif || elim.includes(k) ? 'disabled' : ''} class="${montre && c.ok ? 'bon' : ''} ${elim.includes(k) ? 'rate' : ''}"><i>${'ABCD'[k]}</i><span>${bi(c.f, c.e)}</span></button>`).join('')}</div>`;

const laReponse = q => `<div class="reponse"><small>${t('laReponse')}</small><p>${repTexte(q, G.cfg.forme)}</p></div>${credit(q)}`;
function vQuestion() {
  const Q = G.q, q = banque.parId.get(Q.id); if (!q) { Q.etape = 'fin'; return ''; }
  const col = G.plateau[Q.i].c, entete = `<div class="qtete"><span class="etiq g-${sujet(col)[4]}">${esc(nomSujet(col))}</span>${htmlChrono()}<b class="val">${montant(Q.val)}</b></div>`;
  let h = entete + indice(q);
  const fini = Q.etape === 'fin';
  if (Q.ch) h += lesChoix(Q.ch, Q.etape === 'repond', Q.elimines, fini);
  if (fini) {
    h += `<div class="reponse"><small>${Q.temps ? t('temps') : t('laReponse')}</small><p>${repTexte(q, G.cfg.forme)}</p></div>${credit(q)}`;
    const r = Object.entries(Q.res); if (r.length) h += `<p class="bilan">${r.map(([i, p]) => `<span style="--c:${COUL[i]}">${esc(nomEq(i))} <b>${p > 0 ? '+' : ''}${montant(p)}</b></span>`).join('')}</p>`;
    h += `<div class="actions">${outilsQ(q)}${btn('fermerQ', t('retourPlateau'), 'or', 'id="defaut"')}</div>`;
  } else if (Q.etape === 'buzz') {
    h += `<p class="consigne">${Q.bloques.length ? t('enReplique') + (G.cfg.replique === 'demi' ? ` (${montant(Q.val / 2)})` : '') + '. ' : ''}${t('buzzez')}</p><div class="buzz" style="--n:${G.equipes.length}">${G.equipes.map((e, i) => `<button data-a="buzz" data-v="${i}" style="--c:${COUL[i]}" ${Q.bloques.includes(i) ? 'disabled' : ''}><b>${esc(nomEq(i))}</b><small>${t('touche')} ${TOUCHES[i]}</small></button>`).join('')}</div><div class="actions">${outilsQ(q)}${btn('personne', t('personne'), 'doux')}</div>`;
  } else {
    h += `<p class="consigne">${Q.temps ? `${t('temps')}. ` : ''}<b style="--c:${COUL[Q.eq]}">${esc(nomEq(Q.eq))}</b> ${t('repond')}</p>`;
    if (!Q.ch) h += `${Q.vu ? laReponse(q) : `<button class="btn or large" data-a="voirRep">${ico.oeil} ${t('reveler')}</button>`}<div class="juge">${btn('juste', '✓ ' + t('juste'), 'vert')}${btn('faux', '✗ ' + t('faux'), 'rouge')}</div>`;
    h += `<div class="actions">${outilsQ(q)}</div>`;
  }
  return dialogue(h, q);
}
const dialogue = (h, q) => `<div class="voile"><div class="fiche ${q ? 'g-' + sujet(q.c)[4] : ''}" role="dialog" aria-modal="true">${h}</div></div>`;
const champMise = (max, a, min = 0) => { const pas = [...new Set([Math.round(max / 4 / 50) * 50, Math.round(max / 2 / 50) * 50].filter(v => v > min && v < max))];
  return `<form class="mise" data-f="${a}" data-max="${max}"><input id="mise" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" aria-label="${t('mise')}" placeholder="0" enterkeyhint="done"><small>${t('miseEntre', montant(min), montant(max))}</small><div class="rang">${pas.map(v => btn('misePas', montant(v), 'doux petit', `type="button" data-v="${v}"`)).join('')}${btn('misePas', t('tout'), 'doux petit', `type="button" data-v="${max}"`)}</div><button class="btn or grand">${t('valider')}</button></form>`; };

// --- Finale ---
function allerFinale() {
  const pool = G.cfg.sujets.length ? G.cfg.sujets : ordinaires();
  const q = pigerParmi(banque, pool, 6, ctx());
  if (!q) return terminer();
  G.phase = 'finale'; G.q = null; G.f = { id: q.id, etape: 'sujet', i: 0, mises: [], pret: false, res: [], ch: G.cfg.reponse === 'choix' && G.equipes.length === 1 ? choix(banque, q) : null }; son('double'); sauve(); rendre();
}
const maxFinale = i => Math.max(G.equipes[i].score, G.cfg.base * G.cfg.rangs);
function vFinale() {
  const F = G.f, q = banque.parId.get(F.id), s = sujet(q.c); let h = `<div class="finale g-${s[4]}"><h1>${t('finaleTitre')}</h1>`;
  if (F.etape === 'sujet') h += `<p class="consigne">${t('finaleSujet')}</p><div class="grandsujet"><i>${s[1]}</i>${bi(s[2], s[3])}</div><p>${t('finaleTexte')}</p>${btn('fMiser', t('continuer'), 'or grand')}`;
  if (F.etape === 'mises') h += `<span class="etiq">${esc(nomSujet(q.c))}</span>` + (F.pret || G.equipes.length === 1 ? `<p class="consigne"><b style="--c:${COUL[F.i]}">${esc(nomEq(F.i))}</b>, ${montant(G.equipes[F.i].score)}</p>${champMise(maxFinale(F.i), 'miserF')}` : `<p class="passer" style="--c:${COUL[F.i]}">${esc(t('passer', nomEq(F.i)))}</p>${btn('fPret', t('pret'), 'or grand')}`);
  if (F.etape === 'question' || F.etape === 'juger') {
    h += `<div class="qtete"><span class="etiq">${esc(nomSujet(q.c))}</span>${htmlChrono()}</div>${indice(q)}`;
    if (F.ch) h += lesChoix(F.ch, F.etape === 'question', F.elim || [], F.etape === 'juger');
    if (F.etape === 'question') h += `${F.ch ? '' : `<p class="consigne">${F.temps ? t('temps') : G.equipes.length > 1 ? t('ecrivez') : ''}</p>`}<div class="actions">${outilsQ(q)}${F.ch ? '' : btn('fReveler', t('reveler'), 'or')}</div>`;
    else h += `<div class="reponse"><small>${t('laReponse')}</small><p>${repTexte(q, G.cfg.forme)}</p></div>${credit(q)}${F.ch ? '' : `<p class="consigne">${t('jugez')}</p>`}<div class="jugesf">${G.equipes.map((e, i) => `<div style="--c:${COUL[i]}"><span>${esc(nomEq(i))}<small>${t('mise')} ${montant(F.mises[i])}</small></span>${F.ch ? '' : `<div class="seg" role="group"><button data-a="fJuge" data-v="${i},1" aria-pressed="${F.res[i] === 1}">✓</button><button data-a="fJuge" data-v="${i},0" aria-pressed="${F.res[i] === 0}">✗</button></div>`}</div>`).join('')}</div>${btn('fFin', t('voirResultat'), 'or grand', G.equipes.some((_, i) => F.res[i] == null) ? 'disabled' : '')}`;
  }
  return h + '</div>' + (F.etape === 'sujet' ? tableau() : '');
}
function finirFinale() { G.equipes.forEach((e, i) => { e.score += G.f.res[i] ? G.f.mises[i] : -G.f.mises[i]; }); terminer(); }
function terminer() { arreterChrono(); G.phase = 'fin'; G.q = null; if (G.equipes.length === 1) { const k = 'plateau_' + G.mode; G.neuf = G.equipes[0].score > (records[k] ?? 0); if (G.neuf) { records[k] = G.equipes[0].score; ecrit('records', records); } G.record = records[k] ?? 0; } sauve(); son('gagne'); rendre(); fete(); }
function vFin() {
  const o = G.equipes.map((e, i) => ({ ...e, i })).sort((a, b) => b.score - a.score), ega = o.length > 1 && o[0].score === o[1].score;
  return `<div class="fin"><h1>${o.length === 1 ? (G.neuf ? t('nouveauRecord') : t('resultat')) : ega ? t('egalite') : `<span style="--c:${COUL[o[0].i]}">${esc(nomEq(o[0].i))}</span> ${t('gagne')}`}</h1><ol class="podium">${o.map((e, r) => `<li style="--c:${COUL[e.i]};--r:${r}"><i>${o.filter(x => x.score > e.score).length + 1}</i><span>${esc(nomEq(e.i))}</span><b>${montant(e.score)}</b></li>`).join('')}</ol>${o.length === 1 ? `<p>${t('record')} : ${montant(G.record)}</p>` : ''}<div class="rang centre">${btn('finAccueil', t('accueil'), 'doux')}${btn('revanche', t('revanche'), 'or')}</div></div>`;
}

// --- Modes solo ---
function commencerSolo(p, pool) {
  S = { mode: p.mode, pool, pts: 0, bons: 0, n: 0, serie: 0, maxSerie: 0, vies: 3, duree: p.duree, ch: null, q: null, pris: new Set(), rep: null, reponse: p.mode === 'libre' ? p.reponse : 'choix', forme: p.forme, niveaux: p.niveaux, fini: false };
  ecran = 'solo'; suivanteSolo(); if (S.mode === 'chrono') lancerChrono(S.duree, finSolo); rendre();
}
const cachesPanne = new Set(); // médias qui n'ont pas joué pendant cette visite
function suivanteSolo() {
  clearTimeout(S.att);
  const niv = S.mode === 'libre' ? melange(S.niveaux) : S.mode === 'survie' ? [Math.min(5, 1 + Math.floor(S.bons / 5))] : [Math.min(5, 1 + Math.floor(S.n / 4) % 5)];
  let q = null; const cx = ctx(S.pris); if (cachesPanne.size) cx.cachees = new Set([...cachees, ...cachesPanne]);
  for (const n of [...niv, 1, 2, 3, 4, 5]) { if (S.mode === 'libre' && !S.niveaux.includes(n)) continue; q = pigerParmi(banque, S.pool, n, cx); if (q) break; }
  if (!q) { if (S.pris.size) { S.pris = new Set(); return suivanteSolo(); } S.vide = true; S.fini = true; return; }
  S.q = q.id; S.pris.add(q.id); S.rep = null; S.montre = false; arreterChronoSurvie(); S.ch = S.reponse === 'choix' && q.c !== 'ori' ? choix(banque, q) : null; voir(q.id);
  S.joue = false; if (S.mode === 'survie' && !attendLecture(q)) lancerChrono(20, () => repondreSolo(-1));
}
const arreterChronoSurvie = () => { if (S.mode === 'survie') arreterChrono(); };
function repondreSolo(k) {
  if (S.rep != null || S.fini) return; taire(); S.rep = k; S.montre = true; S.n++; const q = banque.parId.get(S.q), ok = k >= 0 && S.ch[k].ok; S.ok = ok;
  if (ok) { S.bons++; S.pts += q.n * 100; S.serie++; S.maxSerie = Math.max(S.maxSerie, S.serie); son('juste'); } else { S.serie = 0; son('faux'); if (S.mode === 'survie') S.vies--; }
  if (S.mode === 'survie') arreterChrono();
  if (S.mode === 'chrono') S.att = setTimeout(() => { if (S && !S.fini && ecran === 'solo') { suivanteSolo(); rendre(true); } }, ok ? 700 : 1700);
  rendre(true);
}
function finSolo() {
  arreterChrono(); clearTimeout(S.att); S.fini = true; const v = S.mode === 'survie' ? S.bons : S.pts, k = S.mode === 'chrono' ? 'chrono' + S.duree : S.mode;
  S.val = v; if (S.mode !== 'libre') { S.neuf = v > (records[k] ?? 0); if (S.neuf) { records[k] = v; ecrit('records', records); } S.record = records[k] ?? 0; }
  son(S.neuf ? 'gagne' : 'fin'); rendre(); if (S.neuf) fete();
}
function vSolo() {
  if (S.fini) return `<div class="fin"><h1>${S.vide ? t('plusRien') : S.neuf ? t('nouveauRecord') : t('resultat')}</h1>${S.mode === 'libre' ? '' : `<p class="gros">${S.mode === 'survie' ? S.bons : montant(S.pts)}</p>`}<p>${t('bonnes', S.bons, S.n)}${S.mode === 'libre' ? '' : ` · ${t('record')} : ${S.mode === 'survie' ? S.record : montant(S.record || 0)}`}</p><div class="rang centre">${btn('accueil', t('accueil'), 'doux')}${btn('rejouer', t('rejouer'), 'or')}</div></div>`;
  const q = banque.parId.get(S.q), libre = S.mode === 'libre';
  let h = `<div class="etat"><p>${S.mode === 'survie' ? `<span class="vies" aria-label="${t('vies')} ${S.vies}">${'❤️'.repeat(S.vies)}<s>${'❤️'.repeat(3 - S.vies)}</s></span>` : libre ? t('bonnes', S.bons, S.n) : `<b class="or">${montant(S.pts)}</b>`}</p>${libre ? '' : `<span>${t('serie')} ${S.serie}</span>`}${btn('arreter', t('arreter'), 'doux petit')}</div>`;
  h += `<div class="fiche solo g-${sujet(q.c)[4]}"><div class="qtete"><span class="etiq g-${sujet(q.c)[4]}">${esc(nomSujet(q.c))}</span>${htmlChrono()}<b class="val">${q.n === 6 ? '★' : montant(q.n * 100)}</b></div>${indice(q)}`;
  if (S.ch) h += lesChoix(S.ch, S.rep == null, S.rep != null && S.rep >= 0 && !S.ok ? [S.rep] : [], S.montre);
  if (S.montre && (!S.ch || S.mode !== 'chrono')) h += `<div class="reponse"><small>${t('laReponse')}</small><p>${repTexte(q, S.forme)}</p></div>${credit(q)}`;
  if (!S.ch && S.montre && S.rep == null) h += `<div class="juge">${btn('su', '✓ ' + t('savais'), 'vert')}${btn('pasSu', '✗ ' + t('savaisPas'), 'rouge')}</div>`;
  h += `<div class="actions">${outilsQ(q)}${!S.ch && !S.montre ? btn('montrerSolo', t('reveler'), 'or') : S.ch && S.rep != null && S.mode !== 'chrono' ? btn('suivante', S.vies <= 0 ? t('voirResultat') : t('suivante'), 'or') : ''}</div></div>`;
  return h;
}

// --- Règles, mes questions ---
const vRegles = () => `<div class="entete"><button class="btn doux petit" data-a="accueil">‹ ${t('retour')}</button><h1>${t('regles')}</h1></div><dl class="carte regles">${T[reg.lang].r.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>`;
function vMiens() {
  return `<div class="entete"><button class="btn doux petit" data-a="accueil">‹ ${t('retour')}</button><h1>${t('mesQ')}</h1><p>${t('mesQTexte')}</p></div>
  ${miens.length ? '' : `<p class="vide">${t('vide')}</p>`}${miens.map((m, x) => `<section class="carte mien"><div class="titre"><input data-i="titreMien" data-v="${x}" value="${esc(m.titre)}" maxlength="30" placeholder="${t('nomSujet')}" aria-label="${t('nomSujet')}"><button class="x" data-a="mienMoins" data-v="${x}" aria-label="${t('supprimer')}">${confirme === 'mien' + x ? '✓' : '×'}</button></div>${[1, 2, 3, 4, 5].map(n => { const q = m.qs[n]; return `<button class="mq" data-a="mienQ" data-v="${x},${n}"><b>${montant(n * 100)}</b><span>${q?.qf ? esc(q.qf) : `<em>${t('aRemplir')}</em>`}</span></button>`; }).join('')}</section>`).join('')}
  <div class="rang centre">${btn('mienPlus', '+ ' + t('nouveauSujet'), 'or')}${miens.length && window.__SW__ ? btn('exporter', t('exporter'), 'doux') : ''}<label class="btn doux">${t('importer')}<input type="file" accept="application/json,.json" data-i="importer" hidden></label></div>`;
}
const sauveMiens = () => { const ok = ecrit('miens', miens); chargerBanque(); if (!ok) avis(t('plein2')); return ok; };

// --- Feuilles (réglages, ajustement, édition) ---
let feuilleActive = null;
function feuille(f) {
  feuilleActive = f; const e = $('#feuille'); if (!f) { e.hidden = true; e.innerHTML = ''; return; }
  let h = '';
  if (f.type === 'reglages') { const v = Object.keys(vues).filter(id => banque.parId.has(id) && sujet(banque.parId.get(id).c)[4] !== 'moi').length, tot = totalQ(), mm = Object.keys(modifs).length + cachees.size;
    h = `<h2>${t('reglages')}</h2>${ligne(t('affichage'), seg('langue', langue(), [['fr', 'FR'], ['en', 'EN'], ['deux', t('deux')]]))}${ligne(t('theme'), seg('theme', reg.theme, [['systeme', t('systeme')], ['clair', t('clair')], ['sombre', t('sombre')]]))}${ligne(t('son'), seg('son', reg.son, [['true', t('oui')], ['false', t('non')]]))}
    <div class="bloc"><b>${t('memoire')}</b><p>${esc(t('memoireTexte', v, tot))}</p><progress max="${tot}" value="${v}"></progress>${v ? btn('viderVues', confirme === 'vues' ? t('remettreSur') : t('remettre'), 'doux petit') : ''}</div>${mm ? `<div class="bloc"><p>${esc(t('masqueesTexte', mm))}</p>${btn('retablir', t('retablir'), 'doux petit')}</div>` : ''}${ecran === 'partie' || ecran === 'solo' ? btn('accueil', t('quitter'), 'doux large') : ''}`; }
  if (f.type === 'tour') {
    h = `<h2>${t('donnerMain')}</h2>` + G.equipes.map((e, i) =>
      btn('main', (i === G.main ? '✓ ' : '') + esc(nomEq(i)), 'large ' + (i === G.main ? 'or' : 'doux'), `data-v="${i}"`)
    ).join('');
  }
  if (f.type === 'score') { const e = G.equipes[f.i], b = G.cfg.base; h = `<h2>${esc(nomEq(f.i))}</h2><p class="gros">${montant(e.score)}</p><div class="rang centre">${[-5, -1, 1, 5].map(k => btn('ajout', (k > 0 ? '+' : '−') + montant(Math.abs(k * b)), 'doux', `data-v="${k * b}"`)).join('')}</div><label class="champ">${t('nom')}<input data-i="nomJeu" data-v="${f.i}" value="${esc(e.nom)}" maxlength="18" placeholder="${t('equipe')} ${f.i + 1}" enterkeyhint="done"></label>${G.phase === 'plateau' && G.main !== f.i ? btn('main', t('donnerMain'), 'doux large', `data-v="${f.i}"`) : ''}`; }
  if (f.type === 'edit') { const d = f.d; h = `<form data-f="edit"><h2>${esc(f.titre)}</h2><label class="champ">${t('question')}<textarea name="qf" rows="3">${esc(d.qf)}</textarea></label><label class="champ">${t('reponseChamp')}<input name="af" value="${esc(d.af)}" enterkeyhint="next"></label><label class="champ">${t('questionEn')}<textarea name="qe" rows="3">${esc(d.qe)}</textarea></label><label class="champ">${t('reponseEn')}<input name="ae" value="${esc(d.ae)}" enterkeyhint="done"></label>${f.mien ? `<div class="champ">${t('image')}${d.img ? `<img class="photo" src="${d.img}" alt="">` : ''}<div class="rang"><label class="btn doux petit">${t('choisirImage')}<input type="file" accept="image/*" data-i="photo" hidden></label>${d.img ? btn('sansPhoto', t('enleverImage'), 'doux petit', 'type="button"') : ''}</div></div>` : ''}<div class="rang fin2">${btn('fermerF', t('annuler'), 'doux', 'type="button"')}<button class="btn or">${t('enregistrer')}</button></div></form>`; }
  e.innerHTML = `<div class="feuille" role="dialog" aria-modal="true"><button class="x" data-a="fermerF" aria-label="${t('fermer')}">×</button>${h}</div>`; e.hidden = false;
}
let avisT; function avis(m) { const e = $('#avis'); e.textContent = m; e.hidden = false; clearTimeout(avisT); avisT = setTimeout(() => e.hidden = true, 2600); }
function fete() { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; const e = document.createElement('div'); e.className = 'confettis'; e.innerHTML = Array.from({ length: 70 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${[...COUL, '#ffcf5a'][i % 7]};animation-delay:${(Math.random() * .8).toFixed(2)}s;animation-duration:${(2 + Math.random() * 1.8).toFixed(2)}s;--x:${(Math.random() * 160 - 80).toFixed(0)}px"></i>`).join(''); document.body.append(e); setTimeout(() => e.remove(), 4800); }
function theme() { const h = document.documentElement.dataset.theme, s = reg.theme === 'sombre' || reg.theme === 'systeme' && (h ? h === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches); document.documentElement.dataset.mode = s ? 'sombre' : 'clair'; $('meta[name=theme-color]').content = s ? '#0c1233' : '#f1f3fc'; }
new MutationObserver(() => theme()).observe(document.documentElement, { attributeFilter: ['data-theme'] });
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', theme);

const demande = (cle, fn) => { if (confirme === cle) { confirme = null; fn(); } else { confirme = cle; feuilleActive ? feuille(feuilleActive) : rendre(true); setTimeout(() => { if (confirme === cle) { confirme = null; feuilleActive ? feuille(feuilleActive) : rendre(true); } }, 3500); } };
const sauvePrefs = () => ecrit('prefs', prefs);
const paire = v => v.split(',').map(Number);
function photo(f, fn) { const r = new FileReader(); r.onload = () => { const i = new Image(); i.onload = () => { const k = Math.min(1, 900 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = i.width * k; c.height = i.height * k; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); fn(c.toDataURL('image/jpeg', .72)); }; i.src = r.result; }; r.readAsDataURL(f); }
const lireForm = () => { const f = $('form[data-f=edit]'); if (f) for (const n of ['qf', 'af', 'qe', 'ae']) feuilleActive.d[n] = f.elements[n].value.trim(); };

const A = {
  langue: v => { if (v === 'deux') reg.deux = true; else { reg.deux = false; reg.lang = v; } ecrit('reglages', reg); lireForm(); rendre(true); },
  theme: v => { reg.theme = v; ecrit('reglages', reg); theme(); rendre(true); }, son: v => { reg.son = v === 'true'; ecrit('reglages', reg); son('juste'); rendre(true); },
  reglages: () => feuille({ type: 'reglages' }), fermerF: () => feuille(null),
  accueil: () => { arreterChrono(); taire(); if (S) clearTimeout(S.att); S = null; feuille(null); ecran = 'accueil'; if (G?.phase === 'fin') { G = null; efface('partie'); } rendre(); }, regles: () => { ecran = 'regles'; rendre(); }, miens: () => { ecran = 'miens'; rendre(); },
  mode: v => { apercu = null; modeChoisi = v; ecran = 'preparer'; rendre(); },
  reprendre: () => { ecran = 'partie'; if (G.q && ['buzz', 'repond'].includes(G.q.etape)) departChrono(); rendre(); }, abandon: () => demande('abandon', () => { G = null; efface('partie'); rendre(); }),
  emo: v => { const e = prefs.equipes[v]; let i = EMO.indexOf(e.emo); do { i = (i + 1) % EMO.length; } while (prefs.equipes.some((x, k) => k != v && x.emo === EMO[i])); e.emo = EMO[i]; sauvePrefs(); rendre(true); },
  eqPlus: () => { prefs.equipes.push({ nom: '', emo: EMO.find(x => !prefs.equipes.some(e => e.emo === x)) }); sauvePrefs(); rendre(true); }, eqMoins: v => { prefs.equipes.splice(v, 1); sauvePrefs(); rendre(true); },
  sujet: v => modifierSelection(prefs.sujets.includes(v) ? prefs.sujets.filter(x => x !== v) : [...prefs.sujets, v]),
  groupe: v => {
    const ss = disponibles(config()).filter(s => s[4] === v).map(s => s[0]);
    const autres = prefs.sujets.filter(c => !ss.includes(c));
    modifierSelection(ss.every(c => prefs.sujets.includes(c)) ? autres : autres.concat(ss));
  },
  sTous: () => modifierSelection(disponibles(config()).map(s => s[0])),
  sAucun: () => modifierSelection([]),
  sHasard: () => {
    apercu = tirageFiltre(poolActif(config()), besoinSujets() || 8);
    rendre(true);
  },
  niveau: v => { v = +v; const n = prefs.niveaux.includes(v) ? prefs.niveaux.filter(x => x !== v) : [...prefs.niveaux, v]; if (n.length) prefs.niveaux = n.sort(); sauvePrefs(); rendre(true); },
  lancer: () => commencer(), case: v => ouvrirCase(...paire(v)), buzz: v => buzzer(+v), juste: () => juger(true), faux: () => juger(false),
  personne: () => { arreterChrono(); taire(); G.q.etape = 'fin'; son('fin'); sauve(); rendre(true); }, fermerQ: fermerQuestion,
  repondre: v => { v = +v; if (ecran === 'solo') return repondreSolo(v); if (G.phase === 'finale') { const F = G.f; arreterChrono(); const ok = F.ch[v].ok; F.res = [ok ? 1 : 0]; F.elim = ok ? [] : [v]; F.etape = 'juger'; son(ok ? 'juste' : 'faux'); sauve(); return rendre(true); } juger(G.q.ch[v].ok, G.q.ch[v].ok ? null : v); },
  voirRep: () => { const Q = G?.q; if (!Q || Q.etape !== 'repond' || Q.ch || Q.vu) return; arreterChrono(); $('#chrono')?.remove(); Q.vu = true; sauve(); const b = $('[data-a=voirRep]'); b.insertAdjacentHTML('beforebegin', laReponse(banque.parId.get(Q.id))); b.remove(); $('.reponse').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, // sans tout redessiner : la musique continue
  jouerMedia, reMedia: () => { const q = enCours(), e = $('.media'); if (!q || !e) return; e.outerHTML = vMedia(q); if (attendLecture(q)) jouerMedia(); },
  changerQ: () => { // remplace la question par une question écrite du même sujet et du même niveau, sans pénalité
    arreterChrono(); const q = enCours();
    if (ecran === 'solo') { cachesPanne.add(q.id); suivanteSolo(); return rendre(true); }
    const Q = G.q, pris = new Set(G.plateau.flatMap(k => k.cases.map(x => x.id))), y = piger(banque, q.c, q.n, { ...ctx(pris), medias: false }); if (!y) return;
    delete vues[q.id]; ecrit('vues', vues); Object.assign(Q, { id: y.id, ch: null, vu: false, joue: false, temps: false, elimines: [] }); G.plateau[Q.i].cases[Q.j].id = y.id; montrer(); sauve(); rendre(true); },
  lire: () => lireVoix(banque.parId.get(ecran === 'solo' ? S.q : G.phase === 'finale' ? G.f.id : G.q.id)),
  masquer: v => { cachees.add(v); ecrit('cachees', [...cachees]); avis(t('masquee')); },
  corriger: v => { const q = banque.parId.get(v); feuille({ type: 'edit', id: v, titre: t('corriger'), d: { qf: q.qf, qe: q.qe, af: q.af, ae: q.ae } }); },
  misePas: v => { $('#mise').value = v; },
  choisirMain: () => feuille({ type: 'tour' }),
  ajuster: v => { if (G.phase !== 'fin') feuille({ type: 'score', i: +v }); }, ajout: v => { G.equipes[feuilleActive.i].score += +v; sauve(); rendre(true); }, main: v => { G.main = +v; sauve(); feuille(null); rendre(true); },
  mancheSuivante: () => reste() ? demande('mancheSuivante', () => { mancheSuivante(); rendre(); }) : (mancheSuivante(), rendre()), allerFinale: () => reste() ? demande('allerFinale', allerFinale) : allerFinale(), terminer: () => reste() ? demande('terminer', terminer) : terminer(),
  fMiser: () => { G.f.etape = 'mises'; sauve(); rendre(); }, fPret: () => { G.f.pret = true; rendre(); }, fReveler: () => { arreterChrono(); taire(); G.f.etape = 'juger'; sauve(); rendre(true); },
  fJuge: v => { const [i, k] = paire(v); G.f.res[i] = k; sauve(); rendre(true); }, fFin: finirFinale,
  revanche: () => { modeChoisi = G.mode; const c = G.cfg, e = G.equipes; if (c.sujets.length && !c.sujets.some(sujetDisponible)) return avis(t('videSujets')); G = { mode: G.mode, cfg: c, equipes: e.map(x => ({ nom: x.nom, emo: x.emo, score: 0 })), manche: 0, main: 0, cats: [], phase: 'plateau', q: null }; mancheSuivante(); rendre(); }, finAccueil: () => { G = null; efface('partie'); ecran = 'accueil'; rendre(); },
  rejouer: () => { modeChoisi = S.mode; commencerSolo(config(), S.pool); }, arreter: () => S.n ? finSolo() : A.accueil(), suivante: () => { if (S.vies <= 0) return finSolo(); suivanteSolo(); rendre(); }, montrerSolo: () => { S.montre = true; rendre(true); }, su: () => { S.n++; S.bons++; son('juste'); suivanteSolo(); rendre(); }, pasSu: () => { S.n++; suivanteSolo(); rendre(); },
  viderVues: () => demande('vues', () => { vues = {}; ecrit('vues', vues); rendre(true); }), retablir: () => { modifs = {}; cachees = new Set(); ecrit('modifs', modifs); ecrit('cachees', []); chargerBanque(); rendre(true); },
  mienPlus: () => { miens.push({ id: 'moi' + Date.now().toString(36), titre: '', qs: {} }); sauveMiens(); rendre(); const l = document.querySelectorAll('[data-i=titreMien]'); l[l.length - 1].focus(); }, mienMoins: v => demande('mien' + v, () => { prefs.sujets = prefs.sujets.filter(s => s !== miens[v].id); miens.splice(v, 1); sauveMiens(); rendre(true); }),
  mienQ: v => { const [x, n] = paire(v); feuille({ type: 'edit', mien: [x, n], titre: `${miens[x].titre || t('nouveauSujet')}, ${montant(n * 100)}`, d: { qf: '', qe: '', af: '', ae: '', ...miens[x].qs[n] } }); }, sansPhoto: () => { lireForm(); delete feuilleActive.d.img; feuille(feuilleActive); },
  exporter: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ jeopardyPro: 1, sujets: miens })], { type: 'application/json' })); a.download = 'mes-questions-jeopardy.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
};
document.addEventListener('click', e => {
  if (e.target.id === 'feuille') return feuille(null);
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  const a = b.dataset.a, v = b.dataset.v;
  if (a.startsWith('p_')) { const k = a.slice(2); apercu = null; prefs[k] = v === 'true' ? true : v === 'false' ? false : /^\d+$/.test(v) ? +v : v; sauvePrefs(); return rendre(true); }
  A[a]?.(v);
});
document.addEventListener('input', e => { const i = e.target.dataset.i, v = e.target.dataset.v; if (i === 'eq') { prefs.equipes[v].nom = e.target.value.trim(); sauvePrefs(); } if (i === 'nomJeu') { G.equipes[v].nom = e.target.value.trim(); sauve(); } if (i === 'titreMien') { miens[v].titre = e.target.value.trim(); sauveMiens(); } if (e.target.id === 'mise') e.target.value = e.target.value.replace(/\D/g, ''); });
document.addEventListener('change', e => { const i = e.target.dataset.i, f = e.target.files?.[0];
  if (i === 'nomJeu') rendre(true);
  if (i === 'photo' && f) { lireForm(); photo(f, d => { feuilleActive.d.img = d; feuille(feuilleActive); }); }
  if (i === 'importer' && f) f.text().then(x => { const d = JSON.parse(x); if (!d.jeopardyPro || !Array.isArray(d.sujets)) throw 0;
    for (const m of d.sujets) { const qs = {}; for (const n of [1, 2, 3, 4, 5]) { const q = m.qs?.[n]; if (q) qs[n] = { qf: String(q.qf || ''), qe: String(q.qe || ''), af: String(q.af || ''), ae: String(q.ae || ''), ...(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(q.img || '') ? { img: q.img } : {}) }; } miens.push({ id: 'moi' + Math.random().toString(36).slice(2, 10), titre: String(m.titre || '').slice(0, 30), qs }); }
    sauveMiens(); rendre(); avis(t('importe')); }).catch(() => avis(t('mauvaisFichier'))); });
document.addEventListener('submit', e => { e.preventDefault(); const f = e.target.dataset.f;
  if (f === 'miserF') { const v = Math.min(+e.target.dataset.max, Math.max(0, +$('#mise').value || 0));
    { const F = G.f; F.mises[F.i] = v; F.pret = false; F.i++; if (F.i >= G.equipes.length) { F.etape = 'question'; voir(F.id); son('ouvre'); lancerChrono(G.cfg.chrono ? 30 : 0, () => { son('fin'); F.temps = true; if (F.ch) { F.res = [0]; F.elim = []; F.etape = 'juger'; } sauve(); rendre(true); }); } sauve(); rendre(); } }
  if (f === 'edit') { lireForm(); const a = feuilleActive, d = a.d; if (!d.qf || !d.af) return avis(t('manqueQ'));
    if (a.mien) { const [x, n] = a.mien; const avant = miens[x].qs[n]; miens[x].qs[n] = d; if (!sauveMiens()) { miens[x].qs[n] = avant; sauveMiens(); return; } }
    else { const q = { qf: d.qf, af: d.af, qe: d.qe || d.qf, ae: d.ae || d.af }; if (a.id.startsWith('moi')) { const [m, n] = a.id.split('_'), mm = miens.find(x => x.id === m); Object.assign(mm.qs[n], q); sauveMiens(); } else { modifs[a.id] = q; ecrit('modifs', modifs); chargerBanque(); } avis(t('corrigee')); }
    feuille(null); rendre(true); } });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('#feuille').hidden) return feuille(null);
  if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey || !$('#feuille').hidden) return;
  const k = e.key.toUpperCase();
  if (ecran === 'partie' && G?.q) { const Q = G.q;
    if (Q.etape === 'buzz') { const i = TOUCHES.indexOf(k) >= 0 ? TOUCHES.indexOf(k) : /^[1-6]$/.test(k) ? +k - 1 : -1; if (i >= 0) { e.preventDefault(); return buzzer(i); } }
    if (Q.etape === 'repond' && Q.ch) { const i = 'ABCD'.indexOf(k); if (i >= 0 && k && !Q.elimines.includes(i)) return A.repondre(i); }
    if (Q.etape === 'repond' && !Q.ch && !Q.vu && e.key === 'Enter' && e.target === document.body) return A.voirRep();
    if (Q.etape === 'fin' && e.key === 'Enter' && e.target === document.body) return fermerQuestion(); }
  if (ecran === 'solo' && S && !S.fini && S.ch) { const i = /^[1-4]$/.test(k) ? +k - 1 : 'ABCD'.indexOf(k); if (k && i >= 0 && S.rep == null) return repondreSolo(i); if (e.key === 'Enter' && S.rep != null && S.mode !== 'chrono' && e.target === document.body) A.suivante(); }
});
// Clavier du téléphone : la hauteur utile suit le clavier et le champ actif reste visible
const vv = window.visualViewport;
const taille = () => { const r = document.documentElement.style; r.setProperty('--vh', (vv ? vv.height : innerHeight) + 'px'); r.setProperty('--vt', (vv ? vv.offsetTop : 0) + 'px'); };
const montreChamp = () => { const a = document.activeElement; if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName)) a.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
vv?.addEventListener('resize', () => { taille(); montreChamp(); }); vv?.addEventListener('scroll', taille); addEventListener('resize', taille); document.addEventListener('focusin', () => setTimeout(montreChamp, 280));

chargerBanque(); if (G && (!G.plateau || G.plateau.some(k => k.cases.some(x => x.id && !banque.parId.has(x.id))))) { G = null; efface('partie'); }
// Reprise d’une ancienne partie sans mise spéciale, en conservant les scores.
if (G?.q?.dd) {
  G.q.dd = false;
  G.q.mise = null;
  if (G.q.etape === 'mise') {
    G.q = null;
    G.phase = 'plateau';
  }
  sauve();
}
taille(); theme(); rendre();
if ('serviceWorker' in navigator && location.protocol === 'https:' && window.__SW__) navigator.serviceWorker.register('./sw.js').catch(() => {});
