// node outils/cartes.mjs <dossier node_modules> : copie les drapeaux (flag-icons, licence MIT) et dessine les silhouettes (Natural Earth, domaine public)
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
const N = path.resolve(process.argv[2]) + '/', rq = createRequire(N + 'x.js'), R = new URL('..', import.meta.url).pathname;
const { feature } = rq('topojson-client'), { geoAzimuthalEqualArea, geoPath, geoCentroid, geoArea, geoDistance } = rq('d3-geo');
const M = fs.readFileSync(R + 'banque/dra.txt', 'utf8').trim().split('\n').map(l => l.split('|').pop().split(':'));
fs.mkdirSync(R + 'medias/drapeaux', { recursive: true }); fs.mkdirSync(R + 'medias/cartes', { recursive: true });
for (const [t, c] of M) if (t === 'drap') fs.copyFileSync(`${N}flag-icons/flags/4x3/${c}.svg`, `${R}medias/drapeaux/${c}.svg`);
const ISO = { it: 380, au: 36, fr: 250, ca: 124, cl: 152, jp: 392, is: 352, br: 76, nz: 554, mx: 484, mg: 450, fi: 246, vn: 704, no: 578, cu: 192, pa: 591, lk: 144, pt: 620, hr: 191, mn: 496, th: 764, gm: 270, ht: 332, la: 418, mz: 508, si: 705 };
const W = JSON.parse(fs.readFileSync(N + 'world-atlas/countries-50m.json')), F = feature(W, W.objects.countries).features;
for (const [t, c] of M) if (t === 'carte') {
  const f = F.find(x => +x.id === ISO[c]); if (!f) throw c;
  let ps = (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).map(co => ({ co, a: geoArea({ type: 'Polygon', coordinates: co }), m: geoCentroid({ type: 'Polygon', coordinates: co }) })).sort((a, b) => b.a - a.a);
  const max = { fr: .17, no: .16, cl: .5, pt: .12, nz: .25, ca: 1, au: .6 }[c] ?? .35; // garde le territoire principal et ses îles proches
  ps = ps.filter(p => geoDistance(p.m, ps[0].m) < max && p.a > ps[0].a * .0004);
  const g = { type: 'MultiPolygon', coordinates: ps.map(p => p.co) }, [x, y] = geoCentroid(g);
  const pr = geoAzimuthalEqualArea().rotate([-x, -y]).fitExtent([[20, 20], [580, 430]], g), d = geoPath(pr).digits(1)(g);
  fs.writeFileSync(`${R}medias/cartes/${c}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 450"><rect width="600" height="450" rx="18" fill="#dfe8ff"/><path d="${d}" fill="#2438a8" stroke="#0c1233" stroke-width="1.5" stroke-linejoin="round"/></svg>`);
}
fs.writeFileSync(R + 'medias/LICENCE-drapeaux.txt', 'Drapeaux : flag-icons, licence MIT, Copyright (c) Panayiotis Lipiridis.\n\n' + fs.readFileSync(N + 'flag-icons/LICENSE', 'utf8') + '\nCartes : Natural Earth, domaine public (via world-atlas).\n');
