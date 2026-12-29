// Una captura de los resultados: se leen sus letras en este aparato (letras/) y se ordenan en columnas para QC.lee. La imagen no sale de él.
const CAP = (() => {
  const PAIS = /^(ESP|FRA|ITA|POR|GBR|GER|NED|BEL|USA|JAM|SUI|IRL|POL|CZE|SVK|SLO|CRO|NOR|SWE|FIN|DEN|AUT|HUN|GRE|TUR|UKR|ROU|BUL|LTU|LAT|EST|LUX|MAR|ALG|TUN|CUB|BRA|ARG|COL|VEN|MEX|CAN|AUS|JPN|CHN|KEN|RSA|BOT|NGR|TTO|BAR|BAH|GRN|DOM|PUR|QAT|KSA|AND)$/;
  const T5 = /^(?:(\d{1,2})[:'h.])?(\d{1,2})[.,:](\d{2,3})(?:[a-zA-Z*]{0,2})$/, seg = s => { const m = T5.exec(s); if (!m) return null; const x = (m[1] ? +m[1] * 60 : 0) + +m[2] + +('0.' + m[3]); return x > 0 && (!m[1] || +m[2] < 60) ? Math.round(x * 1000) / 1000 : null; }, esT = s => (seg(s) || 0) >= 5;
  const NO = /^(dns|dnf|dq|dsq|np|ab|abd|desc|ret|nt|nm)$/i, LET = /^[\p{L}][\p{L}'’´.,-]*$/u, med = L => L.slice().sort((a, b) => a - b)[L.length >> 1] || 0;
  let W = null, tapa = 0;
  function guion(u) { return new Promise((ok, mal) => { if (window.Tesseract) return ok(); const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => { s.remove(); mal(Error('red')); }; document.head.appendChild(s); }); }
  async function obrero(av) {
    clearTimeout(tapa); if (W) return W; const b = new URL('letras/', document.baseURI).href; await guion(b + 'lector.js'); let mal = null;
    const w = Tesseract.createWorker('spa', 1, { workerPath: b + 'obrero.js', corePath: b + 'motor-simd-lstm.wasm.js', langPath: b.replace(/\/$/, ''), workerBlobURL: false, cacheMethod: 'none', logger: m => { if (m.status === 'recognizing text') av(m.progress); }, errorHandler: e => { if (mal) mal(Error('lector ' + e)); } });
    W = await Promise.race([w, new Promise((_, no) => { mal = no; setTimeout(() => no(Error('red')), 90000); })]); await W.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' }); return W;
  }
  const suelta = () => { clearTimeout(tapa); tapa = setTimeout(() => { if (W) { W.terminate(); W = null; } }, 60000); };
  async function abre(f) { try { return await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch (e) { const u = URL.createObjectURL(f), i = new Image(); i.src = u; try { await i.decode(); } finally { setTimeout(() => URL.revokeObjectURL(u), 1000); } return i; } }
  function lienzo(i, e) {   // en gris, letra oscura sobre claro
    const c = document.createElement('canvas'); c.width = Math.round(i.width * e); c.height = Math.round(i.height * e); const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height), a = d.data; let m = 0;
    for (let j = 0; j < a.length; j += 4) { const g = .3 * a[j] + .59 * a[j + 1] + .11 * a[j + 2]; a[j] = a[j + 1] = a[j + 2] = g; m += g; } if (m / (a.length / 4) < 115) for (let j = 0; j < a.length; j += 4) a[j] = a[j + 1] = a[j + 2] = 255 - a[j]; x.putImageData(d, 0, 0); return c;
  }
  // una palabra mal leída: «1ker» o «I1ker» → «Iker», «¿ÁLVARO» → «ÁLVARO», «0David» → «David»
  function limpia(s) { s = s.replace(/^[^\p{L}\d+-]+/u, '').replace(/[|\]\[»«_~=]+$/, ''); const m = /^([\dIl|]*\d[\dIl|]*)(\p{L}{3,}.*)$/u.exec(s); if (m && !/^\d+(m|mv|mts|metros|metres|ml|mh|er|st|nd|rd|th)$/i.test(s)) s = /1/.test(m[1]) && !/^[\p{Lu}][\p{Ll}]/u.test(m[2]) ? 'I' + m[2] : m[2]; return s; }
  async function lee1(i, e, av) {   // → renglones [{y, h, W:[{s, x0, x1}]}], en medidas de la imagen
    const w = await obrero(av), c = lienzo(i, e), r = await w.recognize(c, {}, { blocks: true }); c.width = c.height = 1; const F = [];
    (r.data.blocks || []).forEach(b => b.paragraphs.forEach(p => p.lines.forEach(l => { const X = []; l.words.forEach(q => { const b0 = q.bbox, an = (b0.x1 - b0.x0) / Math.max(1, q.text.length), s = limpia(q.text); if (!s) return; const o = { x0: b0.x0 / e, x1: b0.x1 / e, h: (b0.y1 - b0.y0) / e, y: (b0.y0 + b0.y1) / 2 / e }, m = /^(\d)(\d\d[.,]\d\d)$/.exec(s); if (m) { X.push(Object.assign({ s: m[1] }, o, { x1: o.x0 + an / e }), Object.assign({ s: m[2] }, o, { x0: o.x0 + an * 1.5 / e })); return; } X.push(Object.assign({ s }, o)); }); if (X.length) F.push({ y: med(X.map(q => q.y)), h: med(X.map(q => q.h)), W: X }); })));
    return F.sort((a, b) => a.y - b.y);
  }
  // ---------- las columnas ----------
  const celdas = f => { const C = []; f.W.forEach(w => { const c = C[C.length - 1]; if (c && w.x0 - c.x1 < f.h * 1.15 && !/^\d/.test(w.s) && !/^\d+$/.test(c.W[c.W.length - 1].s) && !esT(c.W[c.W.length - 1].s)) { c.W.push(w); c.x1 = w.x1; } else C.push({ x0: w.x0, x1: w.x1, W: [w] }); }); return C; };
  const letras = c => c.W.filter(w => LET.test(w.s) && !NO.test(w.s)).map(w => w.s).join('').length;
  const clubDe = (C, cn, K, y) => { const k = (K || []).find(z => z.k === 'clu'), L = C.filter(c => c !== cn && (!cn || c.x0 > cn.x1) && letras(c) > 3); if (k) L.sort((a, b) => Math.abs(a.x0 - k.x0) - Math.abs(b.x0 - k.x0)); return L[0] ? L[0].W.map(w => w.s).join(' ').replace(/[\s·:.,-]*(calle|lane|carrer|carril|cll?)[.:\s]*\d*$/i, '').replace(/[\s·:,-]+$/, '').slice(0, 60) : ''; };
  function tabla(F, cual, titulo) {   // → renglones de título y de atletas
    let K = null; const O = [], hz = med(F.map(f => f.h));
    F.forEach(f => {
      const q = f.W.map(w => cual(w.s)); if (q.includes('n') && new Set(q.filter(Boolean)).size > 1 && !f.W.some(w => /\d/.test(w.s))) { K = f.W.map((w, i) => ({ k: q[i], x0: w.x0, x1: w.x1, c: (w.x0 + w.x1) / 2 })).filter(k => k.k); O.push({ cab: K }); return; }
      const C = celdas(f), tx = f.W.map(w => w.s).join(' '), kn = K && K.find(k => k.k === 'n'); let N = C.filter(c => letras(c) > 3); if (kn) N.sort((a, b) => Math.abs(a.x0 - kn.x0) - Math.abs(b.x0 - kn.x0)); const cn = N[0], ti = titulo(tx);
      const T = f.W.filter(w => esT(w.s) && (!cn || w.x0 > cn.x0)), no = f.W.find(w => NO.test(w.s) && (!cn || w.x0 > cn.x1)), I = f.W.filter(w => /^\d{1,4}[.ºª)]?$/.test(w.s)).map(w => ({ v: parseInt(w.s, 10), c: (w.x0 + w.x1) / 2, iz: !cn || w.x0 < cn.x0 }));
      const calle = /(?:calle|cll?|lane|carrer|carril)[.:\s]*(\d)\b/i.exec(tx), u = O[O.length - 1];
      if (cn && !ti && !(calle && !T.length && u && u.N) && (T.length || no || I.some(z => z.iz))) { let P = cn.W.filter(w => LET.test(w.s)).map(w => w.s); if (P.length > 2 && PAIS.test(P[P.length - 1])) P.pop(); O.push({ N: P, T: T.map(w => ({ t: seg(w.s), c: (w.x0 + w.x1) / 2 })), no: no ? no.s.toUpperCase() : '', club: clubDe(C, cn, K), I, K, y: f.y, h: f.h, cal: calle ? +calle[1] : 0, tr: (f.W.find(w => /^0[.,]\d{3}$/.test(w.s)) || { s: '' }).s.replace('.', ',') }); return; }
      if (u && u.N && !ti && f.y - u.y < hz * 3.2) { if (calle && !u.cal) u.cal = +calle[1]; if (!u.club) u.club = clubDe(C, null, null); return; }   // debajo del nombre: el club, la calle
      O.push({ tx, W: f.W, y: f.y, h: f.h, ti });
    });
    // sin tiempo ni nadie parecido alrededor, no es un atleta
    const R = O.filter(o => o.N), conT = R.filter(o => o.T.length || o.no).length; if (conT > 1) R.forEach(o => { if (!o.T.length && !o.no && o.N.length < 2) o.fuera = 1; }); let G = []; const cierra = () => { if (G.length) reparte(G, conT > 0); G = []; }; O.forEach(o => { if (o.N) { if (!o.fuera) G.push(o); } else cierra(); }); cierra(); return O.filter(o => !o.fuera);
  }
  function grupos(L, d) { const G = []; L.sort((a, b) => a.c - b.c).forEach(z => { const g = G[G.length - 1]; if (g && z.c - g.c < d) { g.L.push(z); g.c = z.c; } else G.push({ c: z.c, L: [z] }); }); G.forEach(g => { g.c = med(g.L.map(z => z.c)); }); return G; }
  const cerca = (K, c, ks) => { let b = null, d = 1e9; (K || []).forEach(k => { const x = Math.max(0, k.x0 - c, c - k.x1); if (x < d) { d = x; b = k; } }); return b && ks.includes(b.k) ? b.k : ''; };
  function reparte(R, conT) {   // qué columna es el puesto, la calle, la marca y las mejores marcas
    const K = R[0].K, h = med(R.map(o => o.h)), n = R.length, tit = K && K.some(k => ['res', 'pb', 'sb'].includes(k.k));
    const TT = grupos(R.flatMap((o, r) => o.T.map(z => ({ c: z.c, v: z.t, r }))), h * 2.2).filter(g => g.L.length >= Math.max(1, n * .3)); TT.forEach(g => { g.k = tit ? cerca(K, g.c, ['res', 'pb', 'sb', 'ant']) : ''; });
    if (!TT.some(g => g.k === 'res')) { const S = TT.filter(g => !g.k).map(g => { const L = g.L.slice().sort((a, b) => a.r - b.r); return { g, m: L.filter((z, i) => i && z.v < L[i - 1].v - .001).length / L.length }; }).sort((a, b) => a.m - b.m || a.g.c - b.g.c)[0]; if (S && !(tit && K.every(k => k.k !== 'res'))) S.g.k = 'res'; }
    const II = grupos(R.flatMap((o, r) => o.I.map(z => ({ c: z.c, v: z.v, r, iz: z.iz }))), h * 1.4).filter(g => g.L.length >= Math.max(1, n * .4)); II.forEach(g => { const L = g.L.slice().sort((a, b) => a.r - b.r); g.sec = L.filter(z => z.v === z.r + 1).length / L.length; g.cal = L.filter(z => z.v >= 1 && z.v <= 10).length === L.length && new Set(L.map(z => z.v)).size > L.length * .7; g.k = K ? cerca(K, g.c, ['pos', 'cal', 'dor']) : ''; });
    const pre = K && K.some(k => k.k === 'cal'); if (!II.some(g => g.k === 'pos')) { const g = II.filter(q => !q.k && q.sec > .6)[0]; if (g && (conT || II.filter(q => q.cal).length > 1)) g.k = 'pos'; } if (!II.some(g => g.k === 'cal') && !pre) { const g = II.find(q => !q.k && q.cal); if (g) g.k = 'cal'; }
    const de = (G, k, r) => { const g = G.find(q => q.k === k), z = g && g.L.find(q => q.r === r); return z ? z.v : null; }; R.forEach((o, r) => { o.pos = de(II, 'pos', r); if (!o.cal) { const c = de(II, 'cal', r); o.cal = c >= 1 && c <= 24 ? c : 0; } ['res', 'pb', 'sb'].forEach(k => { o[k] = de(TT, k, r); }); });
  }
  const llave = s => pel(s).split('').sort().join(''), pel = s => s.normalize('NFD').replace(/[^\p{L}]/gu, '').toLowerCase();
  function junta(A, B) {   // dos lecturas de la misma imagen: lo que no coincide se elige por el orden de llegada, y se señala
    const R = A.filter(o => o.N), Q = B.filter(o => o.N); R.forEach(o => { const z = Q.slice().sort((a, b) => Math.abs(a.y - o.y) - Math.abs(b.y - o.y))[0]; o.z = z && Math.abs(z.y - o.y) < o.h * .9 ? z : null; });
    Q.forEach(q => { if (!R.some(o => o.z === q) && q.res) { let i = A.findIndex(o => (o.y || 0) > q.y); if (i < 0) i = A.length; q.z = q; A.splice(i, 0, q); } });
    A.forEach(o => { if (!o.N) return; const z = o.z; if (!z) { if (o.res) o.du = 1; return; } if (z === o) { o.du = 1; return; } if (pel(o.N.join('')) === pel(z.N.join('')) ? z.N.length > o.N.length : z.N.length > o.N.length && o.N.join('').length < z.N.join('').length) o.N = z.N; ['cal', 'pos', 'tr', 'no', 'pb', 'sb', 'club'].forEach(k => { if (!o[k] && z[k]) o[k] = z[k]; }); if (o.cal && z.cal && o.cal !== z.cal) o.dc = z.cal; if (o.res !== z.res) { o.du = 1; o.L = [o.res, z.res].filter(Boolean); } });
    let G = []; const fin = () => {
      if (G.length > 1) {
        const V = G.map(o => o.L || (o.res ? [o.res] : [])); G.forEach((o, i) => { if (!o.L) return; const a = Math.max(0, ...V.slice(0, i).filter(v => v.length === 1).map(v => v[0])), b = Math.min(1e9, ...V.slice(i + 1).filter(v => v.length === 1).map(v => v[0])), ok = o.L.filter(x => x >= a && x <= b); o.res = ok[0] || o.L[0]; });
        const S = G.filter(o => o.res); S.forEach((o, i) => { const a = S[i - 1], b = S[i + 1]; if ((a && o.res < a.res && !(S[i - 2] && a.res > o.res && S[i - 2].res <= o.res && b && b.res >= o.res)) || (b && o.res > b.res && !(a && b.res < a.res))) o.du = 1; });
        // calles: la repetida se arregla con la otra lectura; si falta una sola de las seguidas, es esa
        G.forEach(o => { if (o.dc && G.some(q => q !== o && q.cal === o.cal) && !G.some(q => q.cal === o.dc)) o.cal = o.dc; }); const C = G.map(o => o.cal).filter(Boolean), sin = G.filter(o => !o.cal), m = G.length; if (sin.length === 1 && m > 4 && new Set(C).size === m - 1 && Math.max(...C) <= Math.max(m, 8)) { const L = []; for (let k = 1; k <= m; k++) if (!C.includes(k)) L.push(k); if (L.length === 1) sin[0].cal = L[0]; }
      } G = [];
    }; A.forEach(o => { if (o.N) G.push(o); else fin(); }); fin(); return A;
  }
  // lo mismo que sale de un PDF, con columnas fijas, para que QC.lee ponga la prueba, la ronda, el viento y los nombres
  function hoja(A) {
    let y = 0; const L = [], pon = (W, h) => { y += 20; L.push({ y, h: h || 10, W, tx: W.map((w, k) => (k && w.x0 - W[k - 1].x1 > 13 ? '  ' : k ? ' ' : '') + w.s).join('') }); }, X = { pos: 0, cal: 40, n: 80, res: 700, pb: 780, sb: 860, tr: 940 }, ce = (k, s) => ({ s: String(s), x0: X[k], x1: X[k] + 30, h: 10 }), DU = new Set(), CL = new Map(); let cab = 0;
    A.forEach(o => {
      if (o.cab) return; if (!o.N) { let x = 0; if (o.ti) cab = 0; pon(o.W.map(w => { const r = { s: w.s, x0: x, x1: x + w.s.length * 5, h: 10 }; x = r.x1 + 4; return r; })); return; }
      if (!cab) { cab = 1; pon([ce('pos', 'Puesto'), ce('cal', 'Calle'), ce('n', 'Nombre'), ce('res', 'Resultado'), ce('pb', 'PB'), ce('sb', 'SB'), ce('tr', 'TR')]); }
      const W = []; if (o.pos) W.push(ce('pos', o.pos)); if (o.cal) W.push(ce('cal', o.cal)); let x = X.n; o.N.forEach(s => { W.push({ s, x0: x, x1: x + s.length * 5, h: 10 }); x += s.length * 5 + 3; }); ['res', 'pb', 'sb'].forEach(k => { if (o[k]) { const t = o[k], m = Math.floor(t / 60); W.push(ce(k, m ? m + ':' + (t - m * 60).toFixed(2).padStart(5, '0') : t.toFixed(2))); } }); if (!o.res && o.no) W.push(ce('res', o.no)); if (o.tr) W.push(ce('tr', o.tr)); const k = llave(o.N.join('')); if (o.du) DU.add(k); if (o.club) CL.set(k, o.club); pon(W);
    }); return { L, DU, CL };
  }
  async function lineas(FF, cual, titulo, av) {   // → { H, le, DU } como QC.lineas
    const H = [], DU = new Set(), CL = new Map(); let le = 0; try {
      for (let k = 0; k < FF.length; k++) {
        const i = await abre(FF[k]); let e = Math.min(3, 2200 / i.width); if (i.width * e * i.height * e > 1.4e7) e = Math.sqrt(1.4e7 / i.width / i.height); const p = q => av((k + q) / FF.length), a = await lee1(i, e, q => p(q / 2)), b = await lee1(i, e * .7, q => p(.5 + q / 2)); if (i.close) i.close();
        const A = tabla(a, cual, titulo), B = tabla(b, cual, titulo), n = Z => Z.filter(o => o.N).length, h = hoja(n(A) >= n(B) ? junta(A, B) : junta(B, A)); H.push(h.L); h.DU.forEach(d => DU.add(d)); h.CL.forEach((v, q) => CL.set(q, v)); le += h.L.reduce((s, f) => s + f.tx.length, 0);
      }
    } finally { suelta(); } return { H, le, DU, CL, cap: 1 };
  }
  return { lineas, llave, limpia, seg };
})();
