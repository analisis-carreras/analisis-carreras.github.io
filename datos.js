// Análisis de Carreras y Técnica · los datos, en este aparato (IndexedDB). Nada sale de aquí hasta que se comparte.
window.CM_CLAVE = 'ac-';   // lo que la cámara deja a medias, con nombre propio
const R = { vista: 'tests', car: { v: 1, L: [] }, ats: { v: 1, L: [], sig: 1 }, meta: {}, L: [], tests: {}, cfg: 1, yo: false, tsg: { ver: 'var' }, tv: {}, sel: '', gid: '' };
R.hoy = (d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date());

const BD = (() => {
  let p = null;
  const abre = () => p || (p = new Promise((s, n) => {
    const q = indexedDB.open('analisis-carreras', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('kv');
    q.onsuccess = () => { q.result.onversionchange = () => { q.result.close(); p = null; }; q.result.onclose = () => { p = null; }; s(q.result); };
    q.onerror = () => { p = null; n(q.error); };
  }));
  // lee y escribe en la misma operación: dos pestañas abiertas no se pisan
  const haz = async (modo, k, fn) => { const d = await abre(); return new Promise((s, n) => {
    const t = d.transaction('kv', modo), st = t.objectStore('kv'), q = st.get(k); let r;
    q.onsuccess = () => { try { r = fn ? fn(q.result) : q.result; if (fn) st.put(r, k); } catch (e) { t.abort(); n(e); } };
    t.oncomplete = () => s(r); t.onerror = () => n(t.error); t.onabort = () => n(t.error || new Error('no se ha guardado'));
  }); };
  return { lee: k => haz('readonly', k), cambia: (k, fn) => haz('readwrite', k, fn), borra: async () => { const d = await abre(); return new Promise((s, n) => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').clear(); t.oncomplete = () => s(); t.onerror = () => n(t.error); }); } };
})();

const carL = () => R.car.L;
const carCarga = () => {};
// al corregir una carrera a mano: si los pasos de alguien siguen igual, se quedan sus apoyos; si han cambiado los tiempos de paso, se vuelven a repartir; si se han tocado los pasos, manda lo escrito
function pasQueda(v, c) {
  if (!v || !c || !c.filas) return; const N = x => { const q = parseFloat(String(x == null ? '' : x).replace(',', '.')); return q > 0 ? q : null; }, ti = (f, C) => C.P.map((m, i) => (f.t || [])[i] || (i === C.P.length - 1 && f.of) || null), S = (p, C) => JSON.stringify(C.P.map((m, i) => [m, N((p || [])[i])]).filter(q => q[1]));
  c.filas.forEach(f => { const o = (v.filas || []).find(q => q.id === f.id); if (o && o.club && !f.club) f.club = o.club; if (f.pa || !o || !o.pa || S(o.p, v) !== S(f.p, c)) return; f.pa = o.pa; const T = ti(f, c); if (JSON.stringify([v.P, ti(o, v)]) !== JSON.stringify([c.P, T])) f.p = PM.parciales(o.pa.A.map(t => ({ t: t / 1000 })), T, .25).par.map(x => x == null ? '' : String(x).replace('.', ',')); });
}
// con los apoyos contados y solo la marca final no hay pasos por parcial: el total, la longitud y la frecuencia medias
function pasTot(f, m) {
  if (!f || !f.pa || !f.pa.A || (f.p || []).some(x => parseFloat(String(x == null ? '' : x).replace(',', '.')) > 0)) return null; const t = parseFloat(String(f.of == null || f.of === '' ? (f.t || []).slice(-1)[0] : f.of).replace(',', '.')); if (!(t > 0) || !(m > 0)) return null;
  const n = PM.parciales(f.pa.A.map(x => ({ t: x / 1000 })), [t], .25).acu[0]; return n > 0 ? { n, lon: m / n, fre: n / t } : null;
}
async function carPon(fn) {
  R.car = await BD.cambia('carreras', o => ({ v: 1, L: fn(((o && o.L) || []).slice()), t: Date.now() })); rehaz(); guardaFijo();
}
async function atsPon(fn) { R.ats = await BD.cambia('atletas', o => fn(o && Array.isArray(o.L) ? o : { v: 1, L: [], sig: 1 })); rehaz(); }
async function metaPon(x) { R.meta = await BD.cambia('meta', o => Object.assign({}, o, x)); }
let pedido = 0;
function guardaFijo() { if (pedido++) return; try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* sin permiso: sigue igual */ } }

// ---------- los atletas salen de los nombres de las carreras ----------
// Cada uno tiene un número fijo («Atleta 1») desde que se marca como propio. Es lo único que verá quien lleve la base común.
const clave = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ·]+/g, ' ').trim();
const idAt = k => 'a' + cmH(k) + cmH(k.split('').reverse().join(''));
const TIPOT = { s150: 1, s300: 1, s350: 1, s600: 1, p30: 1, l30: 1 };
function itemC(c, f) {   // la carrera de una persona, con la forma que entiende el informe individual
  const P = c.P || [], fT = x => x > 0 ? TS.fT(x) : '', of = f.of > 0 ? f.of : null, extra = { gr: c.id, vid: c.vid || '', calle: f.calle || '', tr: f.tr || '', alt: f.alt || '' };
  if (f.ap) extra.ap = f.ap;
  if (c.tipo !== 'compe') {
    if (!TIPOT[c.tipo]) return null; const S = TS.SERIES[c.tipo]; let t = (f.t || []).slice(), u = 0;
    if (c.tipo === 'l30') t = t.map(x => { if (u == null || x == null) { u = null; return null; } const d = x - u; u = x; return d; });
    return { id: c.id, tipo: c.tipo, sec: 'carrera', dia: c.dia, est: 'ok', obs: '', d: Object.assign(extra, S ? { fmt: 'acu' } : { sup: 'Pista', sis: 'Vídeo' }, { t: t.map(fT), p: f.p || [] }) };
  }
  let Q = null, tr = 0; const ig = (a, b) => Math.abs(a - b) < 0.01;
  for (const x of TS.esVallas(c.prueba) ? [0] : [P[0], 10, 20, 50, 100, 200]) { const q = TS.puntos({ prueba: c.prueba, tramo: x }); if (q.length <= 40 && P.every(m => q.some(z => ig(z, m)))) { Q = q; tr = x; break; } }
  if (!Q) return null; const de = (a, m) => { const i = P.findIndex(z => ig(z, m)); return i < 0 || !a ? null : a[i]; }, t = Q.map(m => de(f.t, m)), fin = of || t[t.length - 1]; if (!(fin > 0) && !t.some(x => x > 0)) return null;
  const p = Q.length === P.length && (f.p || []).some(Boolean) ? f.p : [];
  return { id: c.id, tipo: 'compe', sec: 'compe', dia: c.dia, est: 'ok', obs: '', d: Object.assign(extra, { prueba: c.prueba, tramo: tr, compe: c.compe || '', ronda: c.ronda || '', lugar: c.lugar || '', viento: c.viento || '', t: t.map(fT), marca: fin > 0 ? fT(fin) : '', pasos: p.length > 0, p, at: [], ref: c.sx === 'H' || c.sx === 'M' ? c.sx : undefined }) };
}
function rehaz() {
  const M = new Map(), T = {}, dueno = {}; R.ats.L.forEach(a => { [clave(a.n)].concat(a.al || []).forEach(k => { dueno[k] = a; }); });
  carL().filter(c => !c.ej).forEach(c => (c.filas || []).forEach(f => {
    const k = clave(f.n); if (!k) return; const d = dueno[k], id = d ? d.id : idAt(k); let x = M.get(id);
    if (!x) M.set(id, x = { id, nombre: d ? d.n : f.n, activo: true, mio: d && d.mio ? 1 : 0, men: d && d.men ? 1 : 0, num: d && d.num || 0, sx: '', C: [] });
    x.C.push({ c, f }); if (c.sx) x.sx = c.sx; const it = itemC(c, f); if (it) (T[id] || (T[id] = [])).push(it);
  }));
  ((R.tec || {}).L || []).forEach(A => { const k = clave(A.at); if (!k) return; const d = dueno[k], id = d ? d.id : idAt(k); if (!M.has(id)) M.set(id, { id, nombre: d ? d.n : A.at, activo: true, mio: d && d.mio ? 1 : 0, men: d && d.men ? 1 : 0, num: d && d.num || 0, sx: '', C: [] }); });   // quien solo tiene análisis de técnica
  R.ats.L.forEach(a => { if (a.mio && !M.has(a.id)) M.set(a.id, { id: a.id, nombre: a.n, activo: true, mio: 1, men: a.men ? 1 : 0, num: a.num || 0, sx: '', C: [] }); });
  R.L = [...M.values()].sort((a, b) => b.mio - a.mio || a.nombre.localeCompare(b.nombre, 'es')); R.tests = T;
}
// cambia algo de una persona (propia, menor, nombre); la primera vez se crea su ficha
const atPon = (id, x) => atsPon(o => {
  const L = o.L.slice(), i = L.findIndex(a => a.id === id), v = R.L.find(a => a.id === id); let a = i >= 0 ? Object.assign({}, L[i]) : { id, n: v ? v.nombre : 'Atleta', al: [clave(v ? v.nombre : '')].filter(Boolean) }, sig = o.sig || 1;
  if (x.n && x.n !== a.n) a.al = [...new Set((a.al || []).concat([clave(a.n)]))]; a = Object.assign(a, x); if (a.mio && !a.num) a.num = sig++;
  if (i >= 0) L[i] = a; else L.push(a); return { v: 1, L, sig };
});
const atJunta = (id, otro) => atsPon(o => {   // dos nombres escritos distinto, la misma persona
  const v = R.L.find(a => a.id === id), w = R.L.find(a => a.id === otro); if (!v || !w) return o; let sig = o.sig || 1; const L = o.L.filter(a => a.id !== id && a.id !== otro), A = o.L.find(a => a.id === id) || {}, B = o.L.find(a => a.id === otro) || {}, k = [clave(v.nombre), clave(w.nombre)].concat(A.al || [], B.al || [], v.C.map(q => clave(q.f.n)), w.C.map(q => clave(q.f.n)));
  const a = { id, n: v.nombre, al: [...new Set(k)], mio: A.mio || B.mio ? 1 : 0, men: A.men || B.men ? 1 : 0, num: Math.min(A.num || Infinity, B.num || Infinity) }; if (A.tc || B.tc) a.tc = A.tc || B.tc; if (!isFinite(a.num)) a.num = a.mio ? sig++ : 0; return { v: 1, L: L.concat([a]), sig };
});

// ---------- un archivo que llega de fuera: solo pasa lo que se conoce, con su forma ----------
const txS = (v, n) => typeof v === 'string' || typeof v === 'number' ? String(v).replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, n) : '';
const nuS = (v, a, b) => { const x = typeof v === 'number' ? v : NaN; return isFinite(x) && x >= a && x <= b ? x : null; };
function sana(c) {
  if (!c || typeof c !== 'object' || !Array.isArray(c.P) || !Array.isArray(c.filas)) return null; const P = c.P.map(x => nuS(x, 1, 10000)); if (!P.length || P.length > 60 || P.some((x, i) => x == null || (i && x <= P[i - 1]))) return null;
  const id = txS(c.id, 40); if (!/^[\w-]{3,40}$/.test(id) || !/^\d{4}-\d\d-\d\d$/.test(c.dia || '') || !(parseFloat(c.prueba) > 0)) return null;
  const vid = txS(c.vid, 400), ids = new Set(), F = c.filas.slice(0, 24).map((f, i) => {
    if (!f || typeof f !== 'object') return null; const n = txS(f.n, 80).trim(); if (!n) return null; let fid = txS(f.id, 40); if (!/^[\w-]{1,40}$/.test(fid) || ids.has(fid)) fid = 'x' + id.slice(0, 20) + '_' + i; ids.add(fid);
    const o = { id: fid, n, calle: txS(f.calle, 4), tr: txS(f.tr, 8), of: nuS(f.of, .5, 36000), t: P.map((_, j) => nuS((f.t || [])[j], .2, 36000)), pb: nuS(f.pb, .5, 36000), sb: nuS(f.sb, .5, 36000), pb2: nuS(f.pb2, .5, 36000), ant: nuS(f.ant, .5, 36000), alt: nuS(f.alt, 80, 230) };
    if (Array.isArray(f.p) && f.p.some(Boolean)) o.p = P.map((_, j) => txS(f.p[j], 8)); if (f.ap && typeof f.ap === 'object') { const a = {}; Object.keys(f.ap).slice(0, 40).forEach(k => { if (/^[a-z][a-z0-9]{1,3}$/.test(k)) { const v = txS(f.ap[k], 60); if (v) a[k] = v; } }); if (Object.keys(a).length) o.ap = a; } if (f.pa && Array.isArray(f.pa.A)) { const A = f.pa.A.slice(0, 2500).map(x => nuS(x, 0, 6e5)); if (A.length > 3 && !A.some((x, i) => x == null || (i && x <= A[i - 1]))) o.pa = { tr: f.pa.tr === 'D' || f.pa.tr === 'I' ? f.pa.tr : '', A }; } return o;
  }).filter(Boolean); if (!F.length) return null;
  const o = { id, tipo: c.tipo === 'compe' || c.tipo === 'serie' || TIPOT[c.tipo] ? c.tipo : 'compe', prueba: txS(c.prueba, 30), dia: c.dia, an: c.an ? 1 : 0, sx: c.sx === 'H' || c.sx === 'M' ? c.sx : '', P, filas: F, vid: /^https:\/\/[^\s"'<>]+$/.test(vid) ? vid : '', tm: nuS(c.tm, 0, 9e15) || Date.now(), cub: c.cub === 1 || c.cub === 2 ? c.cub : 0 };
  [['compe', 80], ['ronda', 60], ['lugar', 80], ['viento', 12], ['hora', 5], ['obs', 600], ['med', 160], ['nivel', 20], ['cat', 20]].forEach(([k, n]) => { o[k] = txS(c[k], n); }); if (c.ej) o.ej = 1; if (o.tipo === 'serie' && nuS(c.rep, 1, 60)) o.rep = Math.round(c.rep); return o;
}
// un análisis de técnica que llega en una copia: igual, solo lo que se conoce
function sanaT(A) {
  if (!A || typeof A !== 'object' || !/^t[a-z0-9]{4,30}$/.test(A.id || '') || !/^\d{4}-\d\d-\d\d$/.test(A.dia || '') || !A.v || typeof A.v !== 'object' || !Array.isArray(A.mo)) return null;
  const v = A.v, w = nuS(v.w, 16, 9000), h = nuS(v.h, 16, 9000), T = x => nuS(x, -10, 36000), en = (x, L, d) => L.includes(x) ? x : d; if (!w || !h) return null; const vi = nuS(v.k, .005, 1) || 1, o = { id: A.id, t: nuS(A.t, 0, 9e15) || Date.now(), tm: nuS(A.tm, 0, 9e15) || Date.now(), dia: A.dia, tit: txS(A.tit, 60), at: txS(A.at, 80), pru: en(A.pru, ['carrera', 'vallas', 'salida', 'otra'], 'otra'), vis: en(A.vis, ['lat', 'fro', 'esp'], 'lat'), dir: A.dir === -1 ? -1 : 1, v: { n: txS(v.n, 160), s: nuS(v.s, 0, 1e11) || 0, ty: /^video\/[\w.+-]{1,30}$/.test(v.ty || '') ? v.ty : '', w, h, N: nuS(v.N, 1, 1e7) || 1, dur: nuS(v.dur, 0, 36000) || 0, k: vi, fps: nuS(v.fps, 1, 2000) || 30 }, cero: T(A.cero), fin: T(A.fin), ap: [], mo: [], obs: txS(String(A.obs || '').replace(/\n/g, '\u2028'), 1500).replace(/\u2028/g, '\n') };
  if (/^v[a-z0-9]{4,40}$/.test(v.de || '')) o.v.de = v.de; if (v.du) o.v.du = 1; if (A.fija) o.fija = 1; (Array.isArray(A.ap) ? A.ap : []).slice(0, 400).forEach(x => { const a = x && T(x.a), b = x && T(x.b); if (a != null && b != null && b > a) { const z = { p: en(x.p, ['I', 'D'], ''), a, b }, q = PSM.pto(x.q); if (q) { z.q = q; if (x.qa) z.qa = 1; } o.ap.push(z); } });
  if (Array.isArray(A.foc)) o.foc = A.foc.slice(0, 20).map(q => q && T(q.t) != null ? { t: q.t, x: nuS(q.x, 0, 1) || 0, y: nuS(q.y, 0, 1) || 0 } : null).filter(Boolean); const ids = new Set();
  A.mo.slice(0, 200).forEach(m => { if (!m || T(m.t) == null || !/^[a-z0-9]{2,12}$/.test(m.id || '') || ids.has(m.id)) return; ids.add(m.id); const q = { id: m.id, t: m.t, nom: txS(m.nom, 40), tx: txS(m.tx, 240), s: nuS(m.s, 1, 60) || 3, f: [] }; if (m.fo) q.fo = 1; if (m.vw && nuS(m.vw.z, 1, 8)) q.vw = { z: m.vw.z, x: nuS(m.vw.x, -1, 2) || 0, y: nuS(m.vw.y, -1, 2) || 0 };
    (Array.isArray(m.f) ? m.f : []).slice(0, 100).forEach(f => { if (!f || !['ang', 'inc', 'dis', 'fle', 'lap', 'lin', 'cir', 'tex', 'cue'].includes(f.k) || !Array.isArray(f.p)) return; const p = f.p.slice(0, 3000).map(z => Array.isArray(z) && nuS(z[0], 0, 1) != null && nuS(z[1], 0, 1) != null ? [z[0], z[1]] : null); if (!p.length || p.includes(null)) return; if (f.k === 'cue') { const c = CUE.sana(f, p); if (c) q.f.push(c); return; } const g = { k: f.k, c: Math.round(nuS(f.c, 0, 5) || 0), p }; if (f.nom) g.nom = txS(f.nom, 30); if (f.tx) g.tx = txS(f.tx, 90); if (nuS(f.m, .01, 500)) g.m = f.m; q.f.push(g); }); o.mo.push(q); }); const sq = KIN.sana(A.sq); if (sq) o.sq = sq; const cp = CMP.sana(A.cp, A.id); if (cp) o.cp = cp; if (A.dirM) o.dirM = 1; if (A.mod) o.mod = 1; SER.sana(A, o); AUT.sana(A, o); PSM.sana(A, o); const cu = CUE.sanaV(A.cu); if (cu) o.cu = cu; return o;
}
// lo que se comparte de una carrera, con los nombres como se elija
function carFuera(c, noms) {
  const o = JSON.parse(JSON.stringify(c)); delete o.ej; const fin = f => f.of || (f.t || [])[(f.t || []).length - 1] || 1e9, O = o.filas.slice().sort((a, b) => fin(a) - fin(b));
  if (noms !== 'com') { O.forEach((f, i) => { f.n = noms === 'cor' ? INF.inicial(f.n) : 'Atleta ' + ('ABCDEFGHIJKLMNOPQRSTUVWX'[i] || i + 1); f.id = 'x' + o.id.slice(0, 20) + '_' + i; if (noms === 'sin') { delete f.alt; delete f.pb; delete f.sb; delete f.pb2; } }); o.obs = ''; if (noms === 'sin') o.vid = ''; } return o;
}
// la misma carrera, para verla en 3D en «Visualiza tu carrera». Va detrás de la almohadilla: esa parte de la dirección no sale del aparato. Con inicial y apellido, sin observaciones ni vídeo
const recreable = c => !window.AC_PRUEBA && c && c.tipo !== 'serie' && ['60 m', '100 m', '200 m', '400 m', '800 m', '100 m vallas', '110 m vallas', '400 m vallas'].includes(c.prueba) && (c.filas || []).some(f => f.of || (f.t || [])[(c.P || []).length - 1]);
function enlaceV(c) { const o = carFuera(c, 'cor'), q = { app: 'analisis-de-carreras', v: 1, carreras: [{ prueba: o.prueba, sx: o.sx || INF.sxDe(o.prueba) || '', compe: o.compe, ronda: o.ronda, lugar: o.lugar, dia: o.dia, viento: o.viento, cub: o.cub, P: o.P, filas: o.filas.map(f => ({ n: f.n, calle: f.calle, of: f.of, t: f.t, p: f.p })) }] }; let s = ''; new TextEncoder().encode(JSON.stringify(q)).forEach(b => { s += String.fromCharCode(b); }); return 'https://paufm400.github.io/app/visualiza/#c=' + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
const archivo = x => new Blob([JSON.stringify(Object.assign({ app: 'analisis-de-carreras', v: 1, t: Date.now() }, x))], { type: 'text/plain' });
function leeArchivo(tx) {   // → { tipo, L, mal, ats, informe } o { error }
  let j; try { j = JSON.parse(tx.replace(/^\ufeff/, '')); } catch (e) { return { error: 'Ese archivo no es de esta app.' }; } if (!j || j.app !== 'analisis-de-carreras' || !Array.isArray(j.carreras)) return { error: 'Ese archivo no es de esta app.' }; if (j.v > 1) return { error: 'Ese archivo es de una versión más nueva: cierra la app y vuelve a abrirla.' };
  const L = j.carreras.slice(0, 20000).map(sana), bien = L.filter(Boolean); if (!bien.length && j.tipo !== 'copia') return { error: 'No he encontrado ninguna carrera en ese archivo.' };
  const A = j.atletas && Array.isArray(j.atletas.L) ? j.atletas.L.slice(0, 5000).map(a => a && /^a[a-z0-9]{2,30}$/.test(a.id || '') && txS(a.n, 80).trim() ? { id: a.id, n: txS(a.n, 80).trim(), al: (Array.isArray(a.al) ? a.al : []).slice(0, 20).map(k => clave(txS(k, 80))).filter(Boolean), mio: a.mio ? 1 : 0, men: a.men ? 1 : 0, num: nuS(a.num, 0, 1e6) || 0 } : null).filter(Boolean) : [];
  return { tipo: j.tipo === 'copia' ? 'copia' : 'carrera', L: bien, mal: L.length - bien.length, ats: A, tec: j.tipo === 'copia' && Array.isArray(j.tecnica) ? j.tecnica.slice(0, 5000).map(sanaT).filter(Boolean) : [], informe: j.informe && typeof j.informe === 'object' ? j.informe : null, t: nuS(j.t, 0, 9e15) };
}
async function mete(Q) {   // junta sin borrar nada: de cada carrera se queda la última versión
  const m = { nuevas: 0, cambiadas: 0, iguales: 0 };
  await carPon(L => { const I = new Map(L.map(c => [c.id, c])); m.nuevas = m.cambiadas = m.iguales = 0; Q.L.forEach(c => { const y = I.get(c.id); if (!y) { m.nuevas++; I.set(c.id, c); } else if (Q.tipo === 'carrera' || (c.tm || 0) > (y.tm || 0)) { m.cambiadas++; I.set(c.id, c); } else m.iguales++; }); return [...I.values()]; });
  if (Q.ats.length) await atsPon(o => { const I = new Map(o.L.map(a => [a.id, a])), usados = new Set(o.L.map(a => a.num).filter(Boolean)); let sig = o.sig || 1; Q.ats.forEach(a => { const y = I.get(a.id); if (y) { I.set(a.id, Object.assign({}, y, { al: [...new Set((y.al || []).concat(a.al))], mio: y.mio || a.mio, men: y.men || a.men, num: y.num || (a.num && !usados.has(a.num) ? a.num : 0) })); } else { if (a.num && usados.has(a.num)) a = Object.assign({}, a, { num: 0 }); I.set(a.id, a); } const z = I.get(a.id); if (z.num) usados.add(z.num); }); const L = [...I.values()]; L.forEach(a => { if (a.num >= sig) sig = a.num + 1; }); L.forEach((a, i) => { if (a.mio && !a.num) L[i] = Object.assign({}, a, { num: sig++ }); }); return { v: 1, L, sig }; });
  if (Q.tec && Q.tec.length) { m.tec = 0; await tecPon(L => { const I = new Map(L.map(a => [a.id, a])); m.tec = 0; Q.tec.forEach(a => { const y = I.get(a.id); if (!y || (a.tm || 0) > (y.tm || 0)) { I.set(a.id, a); m.tec++; } }); return [...I.values()]; }); rehaz(); }
  return m;
}
