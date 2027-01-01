// Técnica · el informe automático de cada atleta de un vídeo con trípode: las pisadas, las fotos del kinograma o del paso de valla y los puntos del cuerpo, propuestos por la app.
// Se queda como propuesta (A.aut = {t}) hasta que quien entrena la repasa (A.aut.ok). Nunca toca un análisis con apoyos, fotos o momentos puestos a mano. Todo se hace en el aparato.
const AUT = (() => {
  // ---------- las pisadas: lo único que no es fondo y está quieto es el pie que pisa ----------
  // F: la franja del suelo en cada fotograma, dos planos de w × h seguidos (luz y color); f: fotogramas por segundo de verdad; H: el alto del cuerpo, sin la cabeza, en píxeles de la franja
  // → [{x, y, a, b, n}]: dónde pisa, el primer fotograma en el suelo, el primero ya en el aire y cuántos puntos lo dicen; u, los dos extremos de la suela
  function pisadas(F, w, h, f, H, U = 20) {   // U: cuánto tiene que destacar un borde
    const N = F.length, n = w * h * 2, Lm = Math.max(3, Math.round(.045 * f)), B = new Uint8Array(n), O = []; if (N < 8) return O;
    { const K = [], m = Math.min(61, N), v = new Uint8Array(m); for (let i = 0; i < m; i++) K.push(F[Math.round(i * (N - 1) / (m - 1))]); for (let i = 0; i < n; i++) { for (let j = 0; j < m; j++) v[j] = K[j][i]; v.sort(); B[i] = v[m >> 1]; } }
    // los ratos en que un borde que no es del fondo no se mueve: R[0], bordes de pie; R[1], tumbados. Hacen falta los dos: un borde solo puede resbalar a lo largo de sí mismo y parecer quieto
    const R = [[], []];
    for (const e of [0, 1]) {
      const D = e ? w : 1, s = new Int32Array(n).fill(-1), r = new Float32Array(n), fa = new Uint8Array(n), fin = (p, z) => { if (s[p] >= 0 && z - s[p] >= Lm && z - s[p] < .45 * f) R[e].push([p % w, (p / w | 0) % h, s[p], z]); s[p] = -1; fa[p] = 0; };
      for (let t = 0; t < N; t++) { const I = F[t]; for (let c = 0; c < 2; c++) for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        const p = (c * h + y) * w + x, g = I[p + D] - I[p - D], d = Math.abs(g - B[p + D] + B[p - D]), q = Math.abs(g);
        if (s[p] >= 0) { if (d > U * .6 && q > U * .6 && Math.abs(g - r[p]) < Math.max(11, .35 * Math.abs(r[p]))) { r[p] += (g - r[p]) * .2; fa[p] = 0; continue; } if (!fa[p]) { fa[p] = 1; continue; } fin(p, t - 1); }
        if (d > U && q > U) { s[p] = t; r[p] = g; fa[p] = 0; }
      } } for (let p = 0; p < n; p++) if (s[p] >= 0) fin(p, N);
    }
    const cw = Math.max(2, Math.round(.025 * H)), W = Math.ceil(w / cw), W1 = W + 1, k = Math.max(1, Math.round(.11 * H / cw)), pc = (L, z) => { const m = L.length; return m ? L.sort((c, d) => c - d)[Math.min(m - 1, Math.max(0, z < .5 ? Math.max(2, Math.floor(z * m)) : m - 1 - Math.max(2, Math.floor((1 - z) * m))))] : null; };
    for (let vez = 0; vez < 16; vez++) {
      const G = R.map(V => { const g = new Float32Array(W1 * N); V.forEach(r => { const x = (r[0] / cw | 0) + 1; for (let t = r[2]; t < r[3]; t++) g[t * W1 + x]++; }); for (let t = 0; t < N; t++) for (let x = 1; x <= W; x++) g[t * W1 + x] += g[t * W1 + x - 1]; return g; }), en = (e, t, x) => G[e][t * W1 + Math.min(W, x + k + 1)] - G[e][t * W1 + Math.max(0, x - k)];
      let m = 0, X = 0, T = 0; for (let t = 0; t < N; t++) for (let x = 0; x < W; x++) { const c = Math.sqrt(en(0, t, x) * en(1, t, x)); if (c > m) { m = c; X = x; T = t; } } if (m < (U < 20 ? 4 : 6) || (O.length && m < .1 * O[0].n)) break;
      const P = t => Math.min(en(0, t, X) / en(0, T, X), en(1, t, X) / en(1, T, X)); let a = T, b = T; while (a > 0 && P(a - 1) >= .3) a--; while (b < N - 1 && P(b + 1) >= .15) b++;
      // los extremos, con los puntos de la suela que antes y que más tarde están quietos: el talón se levanta antes que la punta
      const x = (X + .5) * cw, M = R[1].filter(r => Math.abs(r[0] - x) <= .13 * H && r[2] <= b && r[3] >= a).map(r => r[1]).sort((c, d) => c - d), y = M[Math.floor(M.length * .9)], E = [0, 1].map(e => R[e].filter(r => Math.abs(r[0] - x) <= .2 * H && r[1] > y - .075 * H && r[2] <= b && r[3] >= a)), a2 = E.map(L => pc(L.map(r => r[2]), .08)).filter(v => v != null), b2 = E.map(L => pc(L.map(r => r[3]), .93)).filter(v => v != null);
      O.push({ x, y, a: a2.length ? Math.max(...a2) : a, b: b2.length ? Math.max(...b2) : b + 1, n: m, u: [pc(E.flat().map(r => r[0]), .03), pc(E.flat().map(r => r[0]), .97)] }); R.forEach((V, e) => { R[e] = V.filter(r => !(Math.abs(r[0] - x) <= .32 * H && r[2] <= b + 1 && r[3] >= a - 1)); });
    }
    return O.sort((a, c) => a.a - c.a);
  }

  // ---------- cuentas ----------
  const mi = L => { const V = L.slice().sort((a, b) => a - b); return V.length ? V[V.length >> 1] : 0; }, dis = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), med = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  function curva(Q, gr) {   // Q: [[t, v]] → la recta o la parábola que mejor pasa, sin los puntos que se van
    const aj = V => { const t0 = V.reduce((a, q) => a + q[0], 0) / V.length, n = V.length > gr + 1 ? gr + 1 : Math.min(2, V.length), G = Array.from({ length: n }, () => new Array(n + 1).fill(0)); V.forEach(q => { const u = q[0] - t0, p = [1, u, u * u]; for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) G[i][j] += p[i] * p[j]; G[i][n] += p[i] * q[1]; } }); for (let i = 0; i < n; i++) { let p = i; for (let j = i + 1; j < n; j++) if (Math.abs(G[j][i]) > Math.abs(G[p][i])) p = j; [G[i], G[p]] = [G[p], G[i]]; if (Math.abs(G[i][i]) < 1e-12) return () => V[0][1]; for (let j = 0; j < n; j++) if (j !== i) { const f = G[j][i] / G[i][i]; for (let l = i; l <= n; l++) G[j][l] -= f * G[i][l]; } } const c = G.map((f, i) => f[n] / f[i]), r = t => { const u = t - t0; return c[0] + (c[1] || 0) * u + (c[2] || 0) * u * u; }; r.c = c; r.t0 = t0; return r; };
    if (Q.length < 2) return () => Q.length ? Q[0][1] : 0; let V = Q, f = aj(V); for (let i = 0; i < 2; i++) { const e = V.map(q => Math.abs(q[1] - f(q[0]))), m = Math.max(3, mi(e) * 3.5), Z = V.filter((_, j) => e[j] <= m); if (Z.length === V.length || Z.length < 4) break; V = Z; f = aj(V); } return f;
  }
  const visible = () => document.visibilityState !== 'hidden' ? Promise.resolve() : new Promise(s => { const f = () => { if (document.visibilityState !== 'hidden') { document.removeEventListener('visibilitychange', f); s(); } }; document.addEventListener('visibilitychange', f); });
  class Para extends Error { }
  const amano = A => !A.aut && ((A.ap || []).length > 0 || KIN.hay(A) || A.mo.length > 0), pend = A => !A.aut && !amano(A);

  // los fotogramas de i0 a i1, por orden y sin buscarlos uno a uno → falso si no se puede así. fn(número, imagen, píxeles de la imagen por cada uno del vídeo)
  async function seguidas(L, i0, i1, salto, fn) {
    let V = null; try {
      V = await PV.abre(L.file); if (V.modo !== 'directo' || V.N !== L.N) return false; for (let i = i0; i <= i1; i++) if (Math.abs(V.pts[i] - V.pts[0] - L.pts[i] + L.pts[0]) > L.R.dt * .4) return false;
      const Q = []; for (let i = i0; i <= i1; i += salto) Q.push(i); let n = 0; await V.recorre(Q, async (i, f) => { n++; await fn(i, f.im, f.q * V.W / L.w); }); return n === Q.length && V.modo === 'directo';
    } catch (e) { if (e instanceof Para) throw e; return false; } finally { if (V) V.cierra(); }
  }

  // ---------- un atleta ----------
  // L: el vídeo abierto; al(parte de 0 a 1); sigue(): falso si han dado a parar → {ap, sq, mo, fotos: [{k, t, b}], dir, faltan} o un texto con lo que ha fallado
  async function uno(A, L, al, sigue) {
    const D = await CUE.carga(), W = L.w, H0 = L.h, k = A.v.k || 1, fps = A.v.fps || 30, ir = async (i, bien) => { await visible(); if (!sigue()) throw new Para(); await L.va(i, bien ? 0 : 1); return L.t(); }; if (fps < 50) return 'Para ver las pisadas hace falta un vídeo a 60 fotogramas por segundo o más, mejor a 240.'; if (A.vis !== 'lat') return 'Solo sirve con el vídeo grabado de lado.';
    L.trozo(A.se.a, A.se.b); const [i0, i1] = L.r, fo = (A.foc || []).filter(q => q.t >= A.se.a - .01 && q.t <= A.se.b + .01), fx = fo.length > 2 ? curva(fo.map(q => [q.t, q.x * W]), 2) : null, fy = fo.length ? mi(fo.map(q => q.y)) * H0 : H0 / 2; let hx = fx, alto = 0;
    const cad = P => med(P[23], P[24]), hom = P => med(P[11], P[12]), largo = P => dis(hom(P), cad(P)) + Math.max(dis(P[23], P[25]), dis(P[24], P[26])) + Math.max(dis(P[25], P[27]), dis(P[26], P[28])), P0 = [];
    function mira(t) {   // el cuerpo de quien corre en lo que se ve ahora
      const x = hx ? hx(t) : null, cerca = V => V.map(P => [x == null ? -largo(P) : Math.abs(cad(P)[0] - x), P]).sort((a, b) => a[0] - b[0])[0], vale = q => q && (x == null || q[0] < (alto ? alto * .45 : W * .17)) ? q[1] : null; let P = null;
      if (alto) P = vale(cerca(CUE.mirada(D, L.v, W, H0, { x, y: cy(t), l: alto * 1.75 }))); if (!P && x != null && !alto) P = vale(cerca(CUE.mirada(D, L.v, W, H0, { x, y: fy, l: Math.min(W, H0) * .8 }))); if (!P) P = vale(cerca(CUE.mirada(D, L.v, W, H0, null))); if (P) P0.push([t, P]); return P;
    }
    let cy = () => fy; const rehaz = () => { if (P0.length < 3) return; hx = curva(P0.map(q => [q[0], cad(q[1])[0]]), P0.length > 6 ? 2 : 1); cy = curva(P0.map(q => [q[0], cad(q[1])[1]]), 1); alto = 1.08 * mi(P0.map(q => largo(q[1]))); };
    // 1 · dónde va el cuerpo, cuánto mide y dónde está el suelo
    const ta = fo.length > 3 ? fo[0].t : A.se.a + (A.se.b - A.se.a) * .12, tz = fo.length > 3 ? fo[fo.length - 1].t : A.se.b - (A.se.b - A.se.a) * .12, O9 = [4, 2, 6, 3, 5, 1, 7, 0, 8]; for (let j = 0; j < 9; j++) { mira(await ir(L.cerca(ta + (tz - ta) * O9[j] / 8))); al(.12 * (j + 1) / 9); }
    if (P0.length < 4) return 'No veo bien el cuerpo en esta pasada.'; rehaz(); const V9 = P0.map(q => q[1]).filter(P => dis(hom(P), cad(P)) > alto * .15), bajo = V9.map(P => Math.max(...[27, 28, 29, 30, 31, 32].map(i => P[i][1]))).sort((a, b) => a - b), suelo = bajo[Math.floor(bajo.length * .7)], dir = Math.sign(hx(tz) - hx(ta)) || A.dir || 1; if (alto < 60) return 'El cuerpo se ve muy pequeño: acerca la cámara.';
    // 2 · las pisadas, en todos los fotogramas
    const g = Math.min(1, 210 / alto), y0 = Math.max(0, suelo - alto * .27), y1 = Math.min(H0, suelo + alto * .13), w = Math.round(W * g), h = Math.max(12, Math.round((y1 - y0) * g)), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }), F = [], I = [], salto = Math.max(1, Math.ceil((i1 - i0) / 900));
    const guarda = (t, i, im, z) => { x.drawImage(im, 0, y0 * z, W * z, (y1 - y0) * z, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, n = w * h, u = new Uint8Array(n * 2); for (let j = 0, k = 0; j < n; j++, k += 4) { const r = d[k], v = d[k + 1], a = d[k + 2]; u[j] = (r * 3 + v * 6 + a) / 10; u[n + j] = 128 + (r - a) / 2; } F.push(u); I.push(i); if (!(I.length % 6)) al(.12 + .5 * (t - A.se.a) / (A.se.b - A.se.a)); };
    // todas las fotos del trozo, leídas seguidas del archivo: pedírselas de una en una al reproductor tarda varias veces más. Si este navegador no puede, o las horas no cuadran, de una en una
    if (!await seguidas(L, i0, i1, salto, async (i, im, z) => { await visible(); if (!sigue()) throw new Para(); guarda(L.pts[i], i, im, z); })) { F.length = I.length = 0; for (let i = i0; i <= i1; i += salto) { const t = await ir(i); if (I.length && L.i <= I[I.length - 1]) continue; guarda(t, L.i, L.v, 1); } }
    const T = j => L.pts[I[Math.min(I.length - 1, Math.max(0, j))]], pone = q => ({ u: q.u.map(v => v / g), x: q.x / g, y: q.y / g + y0, i: I[q.a], j: I[Math.min(I.length - 1, q.b)], a: T(q.a), b: T(q.b), n: q.n, bor: q.a < 2 || q.b > I.length - 2 }); let C = pisadas(F, w, h, fps / salto, alto * g).map(pone);
    C = C.filter(q => !q.bor && q.b > q.a && (q.b - q.a) * k < .32 && Math.abs(q.x - hx((q.a + q.b) / 2)) < alto * .42); if (C.length > 2) { const m = mi(C.map(q => q.y)); C = C.filter(q => Math.abs(q.y - m) < alto * .13); }
    for (let j = 1; j < C.length;) { const p = C[j - 1], q = C[j]; if ((q.x - p.x) * dir < alto * .45 || q.a <= p.b) C.splice(p.n < q.n ? j - 1 : j, 1), j = Math.max(1, j - 1); else j++; } if (C.length < 2) return 'No distingo las pisadas. Hace falta el trípode quieto y que se vean los pies.';
    // cuántos pasos hay entre dos pisadas: el vuelo de un paso no llega a 0,21 s. Si falta alguna, se busca mejor en su sitio (una zapatilla del color de la pista destaca poco)
    const V = A.ref && A.ref.k === 'valla' && A.ref.m > 0 ? A.ref.p.slice().sort((a, b) => b[1] - a[1])[0][0] * W : null, salta = (p, q) => V != null && (V - p.x) * dir > 0 && (q.x - V) * dir > 0, tc = mi(C.map(q => q.b - q.a)), pasos = (p, q) => { if (salta(p, q)) return 1; let n = 1; while (n < 6 && ((q.a - p.a) / n - tc) * k > .21) n++; return n; };
    function busca2(X, ta, tb) {   // en un trozo de la franja: alrededor de X, de ta a tb
      const xa = Math.max(0, Math.round((X - alto * .55) * g)), xb = Math.min(w, Math.round((X + alto * .55) * g)), v = xb - xa, m = w * h; if (v < 12) return null; const f0 = F.map(u => { const o = new Uint8Array(v * h * 2); for (let y = 0; y < h; y++) { o.set(u.subarray(y * w + xa, y * w + xb), y * v); o.set(u.subarray(m + y * w + xa, m + y * w + xb), (h + y) * v); } return o; });
      return pisadas(f0, v, h, fps / salto, alto * g, 11).map(q => pone(Object.assign(q, { x: q.x + xa, u: q.u.map(z => z + xa) }))).filter(q => !q.bor && q.a > ta && q.b < tb && q.b > q.a && (q.b - q.a) > tc * .55 && (q.b - q.a) < tc * 1.6 && Math.abs(q.x - hx((q.a + q.b) / 2)) < alto * .4 && Math.abs(q.y - mi(C.map(z => z.y))) < alto * .13).sort((a, b) => b.n - a.n)[0] || null;
    }
    { const N1 = []; for (let j = 0; j < C.length - 1; j++) { const p = C[j], q = C[j + 1], n = pasos(p, q); for (let u = 1; u < n; u++) { const z = busca2(p.x + (q.x - p.x) * u / n, p.b, q.a); if (z && !N1.some(y => Math.abs(y.x - z.x) < alto * .4)) N1.push(z); } } const per = C.length > 1 ? mi(C.slice(1).map((q, j) => (q.a - C[j].a) / pasos(C[j], q))) : 0, D1 = mi(C.slice(1).filter((q, j) => !salta(C[j], q)).map((q, j) => (q.x - C[C.indexOf(q) - 1].x) / pasos(C[C.indexOf(q) - 1], q))); if (per && D1) for (const [p, s] of [[C[0], -1], [C[C.length - 1], 1]]) { const X = p.x + s * D1; if (X > 0 && X < W) { const z = busca2(X, s < 0 ? -1 : p.b, s < 0 ? p.a : 1e9); if (z) N1.push(z); } } C = C.concat(N1).sort((a, b) => a.a - b.a); }
    if (V != null) {   // a los lados de la valla se sabe cuánto mide la imagen: la batida no pasa de unos 2,7 m ni la caída de 2
      const e = SER.escala(A), j = C.findIndex((q, i) => C[i + 1] && salta(q, C[i + 1])), lej = (q, m) => !q || Math.abs(q.x - V) * e > m; let p = j < 0 ? C.filter(q => (V - q.x) * dir > 0).pop() : C[j], q = j < 0 ? C.find(z => (z.x - V) * dir > 0) : C[j + 1]; const M = [];
      if (lej(p, 2.75)) { const z = busca2(V - dir * 2 / e, p ? p.b : -1, q ? q.a : 1e9); if (z) M.push(p = z); } if (lej(q, 2.1)) { const z = busca2(V + dir * 1.25 / e, p ? p.b : -1, q ? q.a : 1e9); if (z) M.push(q = z); } C = C.concat(M).sort((a, b) => a.a - b.a); if (lej(p, 2.9)) return 'No distingo la pisada de la batida.'; if (lej(q, 2.3)) return 'No distingo la pisada de la caída.';
    } F.length = 0; al(.64);
    // qué pie es cada una: lo dicen todas a la vez, alternando
    const pv = V == null ? -1 : C.findIndex((q, j) => C[j + 1] && salta(q, C[j + 1])); let nu = 0, vo = 0; C.forEach((q, j) => { if (j) nu += pasos(C[j - 1], q); q.nu = nu; });
    for (let j = 0; j < C.length; j++) { const q = C[j], P = mira(await ir(L.cerca((q.a + q.b) / 2))); al(.64 + .1 * (j + 1) / C.length); if (!P) continue; const d = i => Math.min(dis(P[i], [q.x, q.y]), dis(P[i + 2], [q.x, q.y]), dis(P[i + 4], [q.x, q.y])), z = d(28) - d(27); if (Math.abs(z) > alto * .05) vo += (z > 0 ? 1 : -1) * (q.nu % 2 ? -1 : 1); }
    rehaz(); C.forEach(q => { q.p = !vo ? '' : (vo > 0) === (q.nu % 2 === 0) ? 'I' : 'D'; }); const seg = j => C[j] && C[j + 1] && C[j + 1].nu === C[j].nu + 1, an = i => Math.max(i0, i - 1);
    // 3 · qué fotograma es cada foto
    const S = {}, cruza = (X, a, z, f) => { for (let i = a; i <= z; i++) if ((f(L.pts[i]) - X) * dir >= 0) return i; return null; }, sobre = q => { const i = cruza(q.x, q.i, q.j - 1, hx); return i == null ? Math.round(q.i + (q.j - q.i) * .42) : Math.max(q.i + 1, i); };
    async function vuelo(p, q, n) { const Q = []; for (let j = 0; j <= n; j++) { const i = Math.round(p.j + (q.i - p.j) * j / n); if (Q.length && Q[Q.length - 1].i >= i) continue; const P = mira(await ir(i)); if (P) Q.push({ i: L.i, t: L.t(), P }); } return Q; }
    const pasa = (Q, f) => { for (let j = 1; j < Q.length; j++) { const u = f(Q[j - 1].P), v = f(Q[j].P); if (u < 0 && v >= 0) return Math.round(Q[j - 1].i + (Q[j].i - Q[j - 1].i) * u / (u - v)); } return null; };
    let kk = '', pie = '';
    if (V != null) {
      if (pv < 0) return 'No veo las dos pisadas de los lados de la valla.'; kk = 'val'; const p = C[pv], q = C[pv + 1]; if (pv && seg(pv - 1)) S.v1 = sobre(C[pv - 1]); S.v2 = p.i; S.v9 = sobre(p); S.v3 = an(p.j); S.v7 = q.i; S.v0 = an(q.j); if (C[pv + 2] && C[pv + 2].nu === q.nu + 1) S.v8 = C[pv + 2].i;
      const Q = await vuelo(p, q, 12), v5 = cruza(V, p.j, q.i, hx); rehaz(); S.v5 = v5 == null ? Math.round(p.j + (q.i - p.j) * .6) : v5; const v4 = pasa(Q, P => Math.max((P[27][0] - V) * dir, (P[28][0] - V) * dir)); S.v4 = v4 != null && v4 < S.v5 ? v4 : Math.round(p.j + (S.v5 - p.j) * .55);
    } else {
      kk = 'kin'; let m = -1, me = 1e9; for (const n of [2, 1]) { C.forEach((q, j) => { if (!seg(j) || (n === 2 && !seg(j + 1))) return; const e = Math.abs((q.x + C[j + n].x) / 2 - W / 2); if (e < me) { me = e; m = j; } }); if (m >= 0) break; } if (m < 0) return 'No veo dos pisadas seguidas.'; pie = C[m].p; S.a1 = an(C[m].j);
      for (const [j, l] of [[m, 'a'], [m + 1, 'b']]) {
        if (!seg(j)) break; const p = C[j], q = C[j + 1], Q = await vuelo(p, q, 12), n = q.i - p.j, en = r => Math.round(p.j + n * r), cu = Q.length > 5 ? curva(Q.map(z => [z.t, cad(z.P)[1]]), 2) : null, ve = cu && cu.c[2] > 0 ? L.cerca(cu.t0 - cu.c[1] / 2 / cu.c[2]) : null; al(.74 + (l === 'a' ? .04 : .08));
        const at = P => (P[27][0] - P[28][0]) * dir < 0 ? [25, 27] : [26, 28], a2 = ve != null && ve > en(.3) && ve < en(.7) ? ve : en(.47), sup = Q.filter(z => z.i >= a2 - 1), a6 = pasa(sup, P => { const [r, o] = at(P); return P[r][1] - P[o][1]; }), a3 = pasa(sup, P => (P[at(P)[0]][0] - cad(P)[0]) * dir), s = l; S[s + 2] = a2; S[s + 6] = Math.max(a2 + 1, a6 != null ? a6 : en(.55)); S[s + 3] = Math.max(S[s + 6] + 1, Math.min(q.i - 1, a3 != null ? a3 : en(.8))); S[s + 4] = q.i; S[s + 5] = sobre(q); S[l === 'a' ? 'b1' : 'c1'] = an(q.j);
      } rehaz();
    }
    // 4 · las fotos y los puntos del cuerpo
    // mandan las pisadas: si el vuelo dura menos fotogramas que fotos lleva, sobran fotos y no se mueve el toque
    const fij = new Set(['a1', 'a4', 'b1', 'b4', 'c1', 'v2', 'v3', 'v7', 'v0', 'v8']), O1 = KIN.SQ[kk].L.filter(s => S[s.id] != null), Z = []; O1.forEach((s, j) => { const i = S[s.id], u = Z.length ? S[Z[Z.length - 1].id] : -1, v = O1.slice(j + 1).find(z => fij.has(z.id)); if (i > u && (fij.has(s.id) || !v || i < S[v.id])) Z.push(s); });
    const B = { id: A.id, v: A.v, vis: A.vis, dir, ref: A.ref, fija: 1, mo: [], ap: C.map(q => ({ p: q.p, a: q.a, b: q.b, q: [Math.min(1, Math.max(0, (dir > 0 ? q.u[1] : q.u[0]) / W)), Math.min(1, Math.max(0, q.y / H0))], qa: 1 })), sq: { [kk]: { f: {}, c: [], y: null, s: Math.min(1.3, Math.max(.15, alto * (kk === 'val' ? 1.75 : 1.5) / Math.min(W, H0))), p: pie } } }, q = B.sq[kk], fotos = [], sin = []; 
    const suela = (f, z) => {   // la punta del pie que pisa, donde acaba la suela
      const X = dir > 0 ? z.u[1] : z.u[0], e = n => dis([f.p[n][0] * W, f.p[n][1] * H0], [X, z.y]), n = e(5) <= e(8) ? 5 : 8; const m = Math.min(e(5), e(8)), cla = m < alto * .3 && m < .65 * Math.max(e(5), e(8)); if (m > alto * .45) return; f.p[n] = [Math.min(1, Math.max(0, X / W)), Math.min(1, Math.max(0, (z.y - alto * .012) / H0))]; if (!cla) f.d = [...new Set((f.d || []).concat(n))].sort((u, v) => u - v); else if (f.d) { f.d = f.d.filter(v => v !== n); if (!f.d.length) delete f.d; }
    };
    const t0 = L.pts[Math.min(...Z.map(s => S[s.id]))], t1 = L.pts[Math.max(...Z.map(s => S[s.id]))], u01 = v => Math.min(1, Math.max(0, v)); for (let j = 0; j < 8; j++) { const t = t0 + (t1 - t0) * j / 7; q.c.push({ t, x: u01(hx(t) / W), y: u01(cy(t) / H0) }); } q.y = u01(cy((t0 + t1) / 2) / H0 + alto * (kk === 'val' ? -.02 : .02) / H0);
    for (let j = 0; j < Z.length; j++) {
      const s = Z[j], i = S[s.id]; await ir(i, 1); const t = L.t(), e = Math.min(1, 1920 / Math.max(W, H0)), l = document.createElement('canvas'); l.width = Math.round(W * e); l.height = Math.round(H0 * e); l.getContext('2d').drawImage(L.v, 0, 0, l.width, l.height); q.f[s.id] = { t };
      const b = await new Promise(r => l.toBlob(r, 'image/jpeg', .9)); if (b) fotos.push({ k: 'k' + kk + s.id, t, b }); const r = await CUE.busca(l, l.width, l.height, { x: hx(t) * e, y: cy(t) * e, l: alto * 1.45 * e }); if (r) { let m = KIN.moEn(B, t); if (!m) B.mo.push(m = CUE.momF(t)); const f = CUE.hazCue(r, 'lat', l.width, l.height), z = C.find(z => i >= z.i && i < z.j); if (z) suela(f, z); CUE.mete(m, f); } else sin.push(s.nom); al(.82 + .18 * (j + 1) / Z.length);
    }
    CUE.lados(B, kk); return { hue: C.some((q, j) => j && q.nu > C[j - 1].nu + 1) ? 1 : 0, ap: B.ap, mo: B.mo, sq: B.sq, dir, fotos, sin, faltan: KIN.SQ[kk].L.length - Z.length, cor: O1.length > Z.length, kk };
  }

  // ---------- todos los de un vídeo, con la pantalla de espera ----------
  let W0 = null;   // {el, para}
  const q$ = s => W0 && W0.el.querySelector(s), pct = v => { const i = q$('.sr-pr i'); if (i) i.style.width = Math.round(v * 100) + '%'; }, di = (t, s) => { const b = q$('[data-r=t]'), e = q$('[data-r=s]'); if (b) b.textContent = t; if (e && s != null) e.textContent = s; };
  function abre(t) { if (W0) return false; const el = document.createElement('div'); el.className = 'au-v'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', t); el.innerHTML = '<div class="au-c"><div class="au-m"></div><h2 data-r="t" role="status">' + esc(t) + '</h2><div class="sr-pr"><i></i></div><p data-r="s"></p><button type="button" class="btn sec" data-r="p">Parar</button></div>'; document.body.appendChild(el); W0 = { el, para: 0 }; q$('[data-r=p]').onclick = () => { W0.para = 1; di('Parando…', ''); }; try { navigator.wakeLock.request('screen').then(v => { if (W0) W0.vela = v; else v.release(); }, () => {}); } catch (e) { /* sigue */ } return true; }
  function cierra() { if (!W0) return; if (W0.vela) W0.vela.release().catch(() => {}); W0.el.remove(); W0 = null; }
  function acaba(t, L, bot) { if (!W0) return; if (W0.vela) W0.vela.release().catch(() => {}); W0.vela = null; q$('.au-c').innerHTML = '<h2 role="status">' + t + '</h2>' + (L.length ? '<ul class="au-l">' + L.map(x => '<li><b>' + esc(x[0]) + '</b><span>' + esc(x[1]) + '</span></li>').join('') + '</ul>' : '') + (bot ? '<button type="button" class="btn" data-r="e">' + bot[0] + '</button>' : '') + '<button type="button" class="btn sec" data-r="x">' + (bot ? 'Cerrar' : 'Ver los análisis') + '</button>'; if (bot) q$('[data-r=e]').onclick = bot[1]; const x = q$('[data-r=x]'); x.onclick = () => { cierra(); pintar(); }; x.focus({ preventScroll: true }); }
  const nomA = (A, i) => A.at || 'Pasada ' + (A.se && A.se.n || i + 1);
  async function todos(sid, ids) {
    const G = SER.de(sid).filter(A => ids ? ids.includes(A.id) : pend(A)); if (!G.length) return aviso('No queda ninguno por preparar'); let f = null; try { f = await SER.arch(G[0]); } catch (e) { /* se pide */ } if (!f) { R.sPide = sid; R.sAut = ids || 1; aviso('Elige otra vez el vídeo: ' + G[0].v.n); $('tecs0').click(); return; }
    if (!abre('Abriendo el vídeo…')) return; const O = []; let L = null, hechos = 0;
    try {
      L = await TC.lector(f, q$('.au-m'), () => {}); if (L.w < 32) throw new Error('formato'); di('Preparando…', CUE_LISTO() ? '' : 'La primera vez baja 22 MB. El vídeo no sale de tu aparato.'); await CUE.carga(); const t0 = Date.now();
      for (let j = 0; j < G.length; j++) {
        if (W0.para) break; const A0 = G[j], n = nomA(A0, j); di(n + ' · ' + (j + 1) + ' de ' + G.length, 'Deja la app abierta.'); const al = v => { pct((j + v) / G.length); const s = (Date.now() - t0) / 1000 / (j + v) * (G.length - j - v); if (j + v > .3) di(n + ' · ' + (j + 1) + ' de ' + G.length, 'Quedan ' + (s < 55 ? Math.max(5, Math.ceil(s / 5) * 5) + ' s' : Math.ceil(s / 60) + ' min') + ' más o menos. Deja la app abierta.'); };
        let r; try { r = await uno(A0, L, al, () => W0 && !W0.para); } catch (e) { if (e instanceof Para) break; if (/red|fetch|import|load|network/i.test(String(e && e.message))) throw e; r = 'No he podido con esta pasada.'; }
        if (typeof r === 'string') { O.push([n, r]); continue; } if (!tecDe(A0.id)) continue;
        for (const x of R.tb.filter(y => y.a === A0.id && y.q === 'k')) await tbQuita(x.id); let cabe = true; for (const x of r.fotos) if (!await tbPon(A0.id, 'k', x.k, x.b, { ft: x.t })) cabe = false;
        await tecPon(Q => Q.map(a => a.id === A0.id ? Object.assign({}, a, { ap: r.ap, mo: r.mo, sq: r.sq, dir: r.dir, aut: { t: Date.now() }, tm: Date.now() }) : a)); hechos++; const du = r.mo.filter(m => (CUE.deMo(m) || {}).d).length;
        O.push([n, r.fotos.length + ' fotos y ' + corre(r.ap.length, 'pisada', 'pisadas') + (r.faltan ? '; ' + (r.faltan === 1 ? 'falta 1 foto' : 'faltan ' + r.faltan + ' fotos') + (r.cor ? ': el vuelo es muy corto para los fotogramas de este vídeo' : ': no se ven todas las pisadas') : '') + (du ? '. Puntos por revisar en ' + corre(du, 'foto', 'fotos') : '') + (cabe ? '' : '. No cabe en el aparato: haz el informe ahora') + '.']);
      }
      acaba(W0.para ? 'Parado. ' + corre(hechos, 'atleta preparado', 'atletas preparados') : hechos === G.length ? 'Todo preparado' : corre(hechos, 'preparado', 'preparados') + ' de ' + G.length, O);
    } catch (e) { acaba(/formato/.test(String(e && e.message)) ? 'No puedo abrir este vídeo' : /red|fetch|import|load|network/i.test(String(e && e.message)) ? 'La primera vez hace falta conexión' : 'No he podido prepararlos', O.length ? O : [['', /formato/.test(String(e && e.message)) ? 'El aparato no entiende el formato.' : 'Prueba otra vez. Si sigue igual, puedes hacerlo a mano en cada atleta.']]); }
    finally { if (L) L.cierra(); CUE.suelta(); }
  }
  const CUE_LISTO = () => !!R.meta.tecCu;

  // ---------- todos los informes a la vez ----------
  async function informes(sid) {
    const G = SER.de(sid).filter(hecho); if (!G.length || !abre('Creando los informes…')) return; const F = [], O = [], ya = new Set();
    for (let j = 0; j < G.length; j++) { if (W0.para) break; const A = G[j], n = nomA(A, j); di(n + ' · ' + (j + 1) + ' de ' + G.length, ''); pct(j / G.length); try { const r = await tecPDFhaz(A), m = ya.has(r.n) ? r.n.replace(/\.pdf$/, ' pasada ' + A.se.n + '.pdf') : r.n; ya.add(m); F.push({ f: new File([r.b], m, { type: 'application/pdf' }) }); O.push([n, corre(r.hojas, 'hoja', 'hojas') + (A.aut && !A.aut.ok ? ', sin repasar' : '')]); } catch (e) { O.push([n, /red|lib|fetch|load/i.test(String(e && e.message)) ? 'La primera vez hace falta conexión.' : 'No se ha podido crear.']); } await new Promise(s => setTimeout(s, 0)); }
    const jun = KIN.juntas(F.map(x => x.f)); acaba(corre(F.length, 'informe listo', 'informes listos'), O, F.length ? [(jun ? 'Compartir ' : 'Bajar ') + (F.length > 1 ? 'los ' + F.length + (jun ? '' : ' en un zip') : 'el informe'), () => F.length > 1 ? KIN.enviaTodas(F, limpiaN('Informes de tecnica ' + G[0].dia)) : tecEnvia(F[0].f)] : null);
  }
  async function envia(sid) {   // cada informe repasado, a la ficha de su atleta
    const G = SER.de(sid).filter(hecho), si = G.filter(A => !NB.sin(A) && NB.quien(A.at)); if (!si.length || !confirm('¿Enviar ' + (si.length === 1 ? 'el informe de ' + si[0].at : si.length + ' informes') + '? Cada atleta verá el suyo en su app.') || !abre('Enviando los informes…')) return; const O = []; let n = 0;
    for (let j = 0; j < si.length; j++) { if (W0.para) break; const A = si[j]; di(nomA(A, j) + ' · ' + (j + 1) + ' de ' + si.length, 'Deja la app abierta.'); pct(j / si.length); try { await NB.manda(A, NB.quien(A.at)); n++; O.push([nomA(A, j), 'En su ficha.']); } catch (e) { O.push([nomA(A, j), NB.mal(e)]); } }
    G.filter(A => !si.includes(A)).forEach((A, j) => O.push([nomA(A, j), NB.sin(A) ? 'No enviado: falta repasarlo.' : 'No enviado: no encuentro a esta persona en tu grupo. Hazlo desde su análisis.'])); acaba(corre(n, 'informe enviado', 'informes enviados'), O);
  }
  const hecho = A => !!(A.ap.length || KIN.hay(A) || moOrd(A).length || SER.vel(A));

  // ---------- en las pantallas ----------
  function botones(G) {   // en la lista de un vídeo
    const p = G.filter(pend).length, h = G.filter(hecho).length, s = G.filter(A => A.aut && !A.aut.ok).length; if (G[0].vis !== 'lat') return ''; const inf = h && (!p || G.some(A => A.aut || amano(A)));
    return '<div class="card"><h2>Informes</h2><p class="mut">' + (p ? 'La app busca las pisadas de cada atleta, saca las fotos ' + (G[0].ref && G[0].ref.k === 'valla' ? 'del paso de valla' : 'del kinograma') + ' y pone los puntos del cuerpo. Tarda alrededor de medio minuto por atleta, según el aparato.' : s ? 'Están preparados. ' + (s === 1 ? 'Queda 1 por repasar' : 'Quedan ' + s + ' por repasar') + ': entra en cada atleta y mira si las fotos son las buenas.' : 'Todo repasado.') + '</p>' + (p ? '<button class="btn au-b" data-act="tecAuT">Preparar ' + (p === 1 ? 'el informe de 1 atleta' : 'los informes de ' + p + ' atletas') + '</button>' : '') + (inf ? '<button class="btn au-b' + (p ? ' sec' : '') + '" data-act="tecAuI">Informes en PDF, ' + (h === 1 ? 'el que hay' : 'los ' + h) + '</button>' : '') + NB.lote(G) + '</div>';
  }
  const estado = A => A.aut ? A.aut.ok ? 'repasado' : 'por repasar' : '';
  function aviso1(A) {   // en la ficha
    if (!A.aut || A.aut.ok) return ''; const k = KIN.nF(A, 'val') ? 'val' : 'kin', du = A.mo.filter(m => (CUE.deMo(m) || {}).d).length;
    return '<div class="card au-p"><h2>Propuesto por la app</h2><p class="mut">Nadie ha repasado las fotos ni las pisadas.' + (du ? ' En ' + corre(du, 'foto', 'fotos') + ' hay puntos del cuerpo con «?».' : '') + '</p><div class="acc2b"><button class="btn sec" data-act="tecKE" data-arg="' + k + '">Repasar las fotos</button><button class="btn sec" data-act="tecAuOk">Está bien</button></div></div>';
  }
  const nota = A => A.aut && !A.aut.ok ? ['Las pisadas, las fotos y los puntos del cuerpo los ha propuesto la app y nadie los ha repasado. Una pisada puede bailar unos fotogramas.'] : A.aut ? ['Las pisadas, las fotos y los puntos del cuerpo los ha propuesto la app y se han repasado.'] : [];
  async function acc(a) {
    if (a === 'tecAuT') return todos(R.sid); if (a === 'tecAuI') return informes(R.sid);
    if (a === 'tecAuOk') { const id = R.tid; await tecPon(L => L.map(A => A.id === id && A.aut ? Object.assign({}, A, { aut: Object.assign({}, A.aut, { ok: 1 }), tm: Date.now() }) : A)); aviso('Repasado'); return pintar(); }
  }
  const sana = (A, o) => { const u = A.aut; if (u && typeof u === 'object') { o.aut = { t: nuS(u.t, 0, 9e15) || Date.now() }; if (u.ok) o.aut.ok = 1; } };
  return { hecho, envia, pisadas, curva, uno, todos, informes, botones, estado, aviso1, nota, acc, sana, pend, abierto: () => !!W0 };
})();
