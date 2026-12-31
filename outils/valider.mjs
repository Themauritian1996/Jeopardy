// node valider.mjs [code ...] : vérifie le format, les fuites de réponse et les doublons
import fs from 'fs';import path from 'path';
const D=path.dirname(new URL(import.meta.url).pathname)+'/..';
const S=JSON.parse(fs.readFileSync(D+'/sujets.json','utf8'));
const only=process.argv.slice(2);
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’']/g,' ').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const stop=new Set('le la les l un une des du de d the a an of and et en au aux to in on for his her saint'.split(' '));
const words=s=>norm(s).split(' ').filter(w=>w.length>3&&!stop.has(w));
let err=0,tot=0;const all=[];
for(const [c] of S){ const f=`${D}/banque/${c}.txt`; if(!fs.existsSync(f)){ if(!only.length||only.includes(c)){console.log(`${c}: absent`);err++} continue}
  const L=fs.readFileSync(f,'utf8').split('\n').filter(x=>x.trim()); const n={};const show=!only.length||only.includes(c);
  const e=m=>{ if(show){console.log(`${c}: ${m}`);err++} };
  const ans={},kinds={};
  L.forEach((l,i)=>{ const p=l.split('|').map(x=>x.trim()); const at=`l.${i+1}`;
    if(p.length!==6) return e(`${at} ${p.length} champs: ${l.slice(0,60)}`);
    const [lv,k,qf,qe,af,ae]=p; if(!/^[1-5F]$/.test(lv)) e(`${at} niveau ${lv}`); if(!/^[HWGVNLODABEM]$/.test(k)) e(`${at} type ${k}`);
    n[lv]=(n[lv]||0)+1; kinds[k]=(kinds[k]||0)+1; if(p.some(x=>!x)) e(`${at} champ vide`);
    for(const [q,a,g] of [[qf,af,'FR'],[qe,ae,'EN'],[qf,ae,'FR/en'],[qe,af,'EN/fr']]){ const nq=' '+norm(q)+' ';
      const main=a.replace(/\(.*?\)/g,''); const hit=words(main).filter(w=>nq.includes(' '+w+' ')||nq.includes(' '+w+'s ')); if(hit.length) e(`${at} fuite ${g} « ${hit} » dans : ${q.slice(0,90)} => ${a}`); }
    const wc=qf.split(/\s+/).length; if(wc>38) e(`${at} indice long (${wc} mots)`); if(wc<6) e(`${at} indice court`);
    if(af.length>70||ae.length>70) e(`${at} réponse longue: ${af}`);
    if(/[.]$/.test(af)&&!/\.[A-ZÉ]\.$|Jr\.$|etc\.$|C\.$/.test(af)) e(`${at} point final: ${af}`);
    const na=norm(ae.replace(/\(.*?\)/g,'')).replace(/^(the|a|an) /,''); (ans[na]??=[]).push(i+1);
    all.push({c,i:i+1,lv,k,qf,qe,af,ae,na,w:new Set(words(qe))}); tot++; });
  for(const v of ['1','2','3','4','5']) if(n[v]!==20) e(`niveau ${v}: ${n[v]||0}/20`); if(n.F!==3) e(`finales: ${n.F||0}/3`);
  for(const a in ans) if(ans[a].length>2) e(`réponse répétée ${ans[a].length}x: ${a} (l.${ans[a]})`);
  if(show) console.log(`${c}: ${L.length} lignes, types ${JSON.stringify(kinds)}`);
}
const by={};for(const q of all)(by[q.na]??=[]).push(q);
for(const a in by){const g=by[a];for(let i=0;i<g.length;i++)for(let j=i+1;j<g.length;j++){const x=g[i],y=g[j];if(only.length&&!only.includes(x.c)&&!only.includes(y.c))continue;const inter=[...x.w].filter(w=>y.w.has(w)).length;const r=inter/Math.min(x.w.size,y.w.size||1);if(r>=.34||(x.c===y.c&&r>=.28)){console.log(`DOUBLON ${x.c}:${x.i} / ${y.c}:${y.i} [${a}] ${r.toFixed(2)}\n   ${x.qf}\n   ${y.qf}`);err++}}}
console.log(`total ${tot} questions, ${err} remarque(s)`);

// Questions avec média : niveau|type|sujet|indice FR|indice EN|réponse FR|réponse EN|média|leurres facultatifs
{ let e2=0,n2=0;const dit=m=>{console.log(m);e2++},codes=new Set(S.map(s=>s[0]));
for(const [c] of JSON.parse(fs.readFileSync(D+'/medias.json','utf8')).collections){const n={};fs.readFileSync(`${D}/banque/${c}.txt`,'utf8').trim().split('\n').forEach((l,i)=>{const p=l.split('|').map(x=>x.trim()),at=`${c}:${i+1}`;n2++;
 if(p.length<8||p.length>9)return dit(`${at} ${p.length} champs`);const [lv,k,s,qf,qe,af,ae,m,x]=p;n[lv]=(n[lv]||0)+1;if(!/^[1-5]$/.test(lv)||!/^[HWGVNLODABEM]$/.test(k)||!codes.has(s))dit(`${at} niveau, type ou sujet`);
 if(!/^(drap|carte|img|son|yt):.+/.test(m)||m.startsWith('yt:')&&!/^yt:[\w-]{11}@\d+$/.test(m))dit(`${at} média ${m}`);
 if(/^(drap|carte):/.test(m)){const [t,z]=m.split(':');if(!fs.existsSync(`${D}/medias/${t==='drap'?'drapeaux':'cartes'}/${z}.svg`))dit(`${at} fichier absent ${m}`)}
 if(x&&(x.split(';').length!==3||x.split(';').some(z=>!z.trim())))dit(`${at} leurres ${x}`);
 for(const [q,a,g] of [[qf,af,'FR'],[qe,ae,'EN'],[qf,ae,'FR/en'],[qe,af,'EN/fr']]){const nq=' '+norm(q)+' ',hit=words(a.replace(/\(.*?\)/g,'')).filter(w=>nq.includes(' '+w+' ')||nq.includes(' '+w+'s '));if(hit.length)dit(`${at} fuite ${g} « ${hit} » dans : ${q} => ${a}`)}
 if(qf.split(/\s+/).length>30)dit(`${at} indice long`)});
 if([1,2,3,4,5].some(v=>(n[v]||0)<3))dit(`${c} niveaux ${JSON.stringify(n)}`)}
console.log(`médias ${n2} questions, ${e2} remarque(s)`)}
