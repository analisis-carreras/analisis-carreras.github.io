// Pasos con vídeo · la cuenta entera: seguir a cada atleta de parada en parada, mirar sus piernas en todas las fotos y pasar los apoyos al motor (pas_motor.js).
// Trabaja a unas 30 fotos por segundo de tiempo real, vaya el vídeo como vaya. «i» es siempre el número de esas fotos; seg(i), los segundos desde la luz de la pistola.
const PC = (() => {
  const { pon, une, vuelta, esc, lim, dis } = PS, UNO = [1, 0, 0, 0, 1, 0], CHICO = 55, canal = typeof document === 'undefined' ? null : new MessageChannel(), cola = [], suelta = () => canal ? new Promise(s => { cola.push(s); canal.port2.postMessage(0); }) : new Promise(s => setTimeout(s, 0));   // deja respirar a la pantalla (con setTimeout, en una pestaña tapada iría a paso de tortuga)
  if (canal) canal.port1.onmessage = () => { const s = cola.shift(); if (s) s(); };
  const mitad = L => { const s = L.slice().sort((a, b) => a - b); return s.length ? s[s.length >> 1] : null; };

  // o: { V: el vídeo (PV), S: el modelo { mira, an, al }, fino: el que sigue por la silueta (pas_segm.js) o una función que lo da, si se usa, gun: segundo del vídeo en que sale la luz, k: tiempo real por segundo de vídeo, foto(im, w, h): copia una foto, mira2: guarda en cada parada lo que dice cada seguimiento, para el banco }
  function crea(o) {
    const { V, S } = o, W = V.W, H = V.H, k = o.k || 1, pts = V.pts, fr = (V.N - 1) / Math.max(1e-6, pts[V.N - 1] - pts[0]) / k, p = Math.max(1, Math.round(fr / 30)), hz = fr / p;
    let g0 = 0; for (let n = 0; n < V.N; n++) if (Math.abs(pts[n] - o.gun) < Math.abs(pts[g0] - o.gun)) g0 = n;
    const N = []; for (let n = g0 % p; n < V.N; n += p) N.push(n); const z0 = (g0 - g0 % p) / p, seg = i => (pts[N[i]] - o.gun) * k, K = Math.max(2, Math.round(hz / 8)), PRE = Math.min(z0, Math.max(2 * K, Math.ceil(.47 * hz)));
    const J = { V, S, W, H, k, N, z0, seg, hz, K, G: {}, P: {}, F: {}, hasta: z0 - PRE - 1, T: [], R: [], para: false, n: N.length, de: t => lim(z0 + Math.round(t * hz), 0, N.length - 1) };
    let gr = null, ant = null; const copia = o.foto || ((im, w, h) => { const c = PS.lienzo(w, h); c.getContext('2d', { willReadFrequently: true }).drawImage(im, 0, 0, w, h); return c; });

    // leer hasta la foto b: cómo se ha movido la cámara en todas, y una de cada dos guardada para seguir a los atletas
    J.lee = async (b, dice) => {
      b = Math.min(b, N.length - 1); if (b <= J.hasta) return true; const I = [], de = J.hasta + 1, otra = !gr && J.G[J.hasta] ? 1 : 0; for (let i = de - otra; i <= b; i++) I.push(i); let q = 0;
      return V.recorre(I.map(i => N[i]), async (n, f) => {
        const i = I[q++], g = PS.gris(f.im, W, H); if (i < de) { gr = g; return !J.para; } const c = gr ? PS.camara(gr, g, ant) : null; if (c) ant = [c.u, c.v]; J.G[i] = c ? une(J.G[i - 1], vuelta(c.m)) : UNO; gr = g; J.hasta = i;
        if (!((i - z0) % 2)) { const im = copia(f.im, W, H); J.P[i] = PS.peque(im, W, H); J.F[i] = im; } if (dice) dice(q / I.length); if (!(q % 6)) await suelta(); return !J.para;
      });
    };
    // las fotos que se habían soltado (al volver atrás o al retomar otro día)
    J.trae = async (a, b) => { const I = []; for (let i = Math.max(z0 - PRE, a); i <= Math.min(b, J.hasta); i++) if (!((i - z0) % 2) && !J.P[i]) I.push(i); let q = 0; return !I.length || V.recorre(I.map(i => N[i]), async (n, f) => { const i = I[q++], im = copia(f.im, W, H); J.P[i] = PS.peque(im, W, H); J.F[i] = im; if (!(q % 6)) await suelta(); return !J.para; }); };
    J.olvida = i => { for (const m of [J.P, J.F]) for (const x in m) if (+x < i) { if (m === J.F && m[x].close) m[x].close(); delete m[x]; } };
    const pares = (a, b) => { const I = []; for (let i = a; i <= b; i += 2) if (J.P[i]) I.push(i); return I; }, alto = u => u.h * esc(J.G[u.i]), suelo = u => pon(J.G[u.i], u.x, u.y);

    // alguien tocado en la foto i: qué cuerpo es. h: lo que se espera que mida
    J.toca = async (i, x, y, h) => { const c = J.F[i] ? await PS.toma(S, J.F[i], W, H, x, y, h) : null; return { i, t: seg(i), x: c ? c.x : x, y: c ? c.y : y, h: c ? c.h : h || null, v: c ? c.v : 0, P: c ? c.P : null }; };
    // los que no se distinguen miden como los demás en ese momento
    J.altos = X => { const L = Object.values(X).filter(Boolean), m = mitad(L.filter(u => u.v > .3).map(u => u.h)) || mitad(L.map(u => u.h).filter(Boolean)) || H * .15; L.forEach(u => { if (!u.h || (u.v <= .3 && m < 95)) u.h = m; }); return X; };

    // cuánto mide cada uno en esta parada. De lejos solo se les sigue por el movimiento, y la cámara no dice si se acercan o se alejan: se mide su cuerpo, y a quien no se le ve bien se le pone lo que ha cambiado el grupo
    J.mide = async (X, i) => {
      const L = Object.values(X).filter(u => u && u.h && u.x > 0 && u.y > 0 && u.x < W && u.y < H); if (!L.length || !J.F[i]) return; const Z = [.6, .8, 1.05, 1.4, 1.85], V = L.flatMap(u => Z.map(z => [u.x, u.y + u.h * z * .03, u.h * z * 1.25])), B = await PS.mira(S, J.F[i], W, H, V), Q = [];
      L.forEach((u, q) => { let m = null; Z.forEach((z, c) => { const b = B[q * Z.length + c], e = Math.abs(Math.log(b.h / (u.h * z))), d = dis([b.x, b.y], [u.x, u.y]) / b.h, n = b.v - e * .8 - d * .5; if (b.v > .25 && e < .3 && d < .4 && (!m || n > m.n)) m = { n, l: Math.log(b.h / u.h) }; }); Q.push(m); });
      const S1 = Q.filter(Boolean).map(m => m.l), g = S1.length ? PM.mediana(S1) : 0; L.forEach((u, q) => { const m = Q[q]; u.h *= Math.exp(m && Math.abs(m.l - g) < .3 ? (m.l + g) / 2 : g); });
    };
    const op = o2 => ({ S, foto: i => J.F[i], ...o2 }), arma = (a, b) => { const I = pares(a, b), M = PS.memoria(I, seg, J.G, J.P, K), cer = i => I.reduce((m, x, q) => Math.abs(x - i) < Math.abs(I[m] - i) ? q : m, 0); return { I, M, cer }; };
    // de la parada n hacia delante, hasta la foto ib: dónde acaba cada uno. Es lo que se propone al entrenador
    J.delante = async (n, ib, cada) => {
      const T = J.T[n], ia = T.i; J.S[n] = { col: { ...J.col }, L: { ...J.L } }; if (!await J.lee(Math.min(N.length - 1, ib + 2 * K)) || !await J.trae(ia - 2 * K, ib + 2 * K)) return null; ib = Math.min(ib, J.hasta - ((J.hasta - z0) % 2 + 2) % 2); const { I, M, cer } = arma(ia - 2 * K, ib + 2 * K), ya = J.R[n - 1] || {};
      // a qué velocidad llega cada uno, en alturas por segundo. Todos corren hacia el mismo lado y casi igual de deprisa: el que se sale de lo que hace el grupo, o no se sabe, coge la del grupo
      const VE = {}; Object.entries(T.X).forEach(([id, u]) => { if (!u) return; const Y = alto(u), L = (J.L[id] || []).filter(q => q[2] < u.t - 1e-6 && q[2] > u.t - .6), u0 = n ? J.T[n - 1].X[id] : null, X = suelo(u); let v = null; if (L.length > 4) v = [(X[0] - L[0][0]) / (u.t - L[0][2]) / Y, (X[1] - L[0][1]) / (u.t - L[0][2]) / Y]; else if (u0) { const Q = suelo(u0); v = [(X[0] - Q[0]) / (u.t - u0.t) / Y, (X[1] - Q[1]) / (u.t - u0.t) / Y]; } if (v) VE[id] = v; });
      const vg = [0, 1].map(q => mitad(Object.values(VE).map(v => v[q]))), raro = v => Math.hypot(v[0] - vg[0], v[1] - vg[1]) > .3 * Math.hypot(...vg) + .6;
      const A = Object.entries(T.X).filter(([, u]) => u).map(([id, u]) => {
        const v0 = VE[id], mal = n && vg[0] != null && (!v0 || raro(v0)), vv = mal ? vg : v0, j = cer(ia), col = PS.tinte(J.P[I[j]], M.ve(j), u.x, u.y, u.h), Y = alto(u), c0 = J.col[id], L0 = (J.L[id] || []).filter(q => q[2] < seg(ia) - 1e-6 && q[2] > seg(ia) - .9), u0 = J.T.slice(0, n).map(q => q.X[id]).filter(Boolean).pop(), r = u0 && u.t - u0.t > .8 ? lim(Math.log(Y / alto(u0)) / (u.t - u0.t), -.12, .12) * .5 : 0;
        J.col[id] = c0 ? c0.map((v, q) => v === v ? (col[q] === col[q] ? v * .7 + col[q] * .3 : v) : col[q]) : col; return { id, j, x: u.x, y: u.y, h: u.h, col: J.col[id], alt: t => Y * Math.exp(r * (t - u.t)), L0: mal ? [] : L0, v: vv ? vv.map(q => q * Y) : undefined };
      });
      const R = A.length ? await PS.rastro(M, A, 1, cer(ib), op({ cada: async (j, pos) => { if (cada) cada((I[j] - ia) / Math.max(1, ib - ia), I[j], pos); await suelta(); return !J.para; } })) : []; if (!R) return null; const X = {}, tb = seg(ib), g = vuelta(J.G[ib]); J.D[n] = {};
      R.forEach(r => { J.D[n][r.id] = r.R; const u = r.R[r.R.length - 1], L = r.L, q = L[L.length - 1]; if (!q) return; let vx = 0, vy = 0; const z = L.filter(w => w[2] > q[2] - .5), w0 = z[0]; if (z.length > 3) { vx = (q[0] - w0[0]) / (q[2] - w0[2]); vy = (q[1] - w0[1]) / (q[2] - w0[2]); } const e = tb - q[2], [x, y] = pon(g, q[0] + vx * e, q[1] + vy * e); X[r.id] = { i: ib, t: tb, x, y, h: u && u.v ? u.h * esc(J.G[u.i]) * esc(g) : T.X[r.id].h * esc(J.G[ia]) * esc(g), v: u ? u.v : 0, P: u && u.i === ib && u.b ? u.b.P : null, hueco: e, k: r.k }; });
      const fin = typeof o.fino === 'function' ? await o.fino() : o.fino; if (fin && mitad(Object.values(T.X).filter(Boolean).map(u => u.h)) >= CHICO) { if (!await fino(fin, n, ib, X, cada)) return null; } else J.D[n].solo = 1;
      await J.mide(X, ib);
      // lo que no está claro: hace rato que no se le ve, o dos van al mismo sitio
      const E = Object.entries(X); E.forEach(([id, u]) => { u.duda = u.hueco > .2 || u.x < 0 || u.y < 0 || u.x > W || u.y > H || u.dos || E.some(([z, v]) => z !== id && Math.abs(v.x - u.x) < .22 * u.h && Math.abs(v.y - u.y) < .3 * u.h) ? 1 : 0; }); J.T[n + 1] = { i: ib, t: tb, X, pro: 1 }; return J.T[n + 1];
    };
    // lo mismo por la silueta (pas_segm.js), que se equivoca menos. Lo del movimiento no sobra: si los dos no están de acuerdo, se avisa, y si la silueta pierde a alguien, vale lo otro
    const cerca = (a, b, m) => a && b && dis([a.x, a.y], [b.x, b.y]) < m * b.h, fotos = (a, b, d) => { const I = pares(a, b).filter(i => J.F[i]); return d < 0 ? I.reverse() : I; };
    // de lejos (menos de CHICO puntos de alto en la foto de 1280) la silueta no se distingue: ese tramo se sigue solo por el movimiento, que ahí acierta más
    const fino = async (S2, n, ib, X, cada) => {
      const GU = {}; for (const id in X) GU[id] = new Map((J.D[n][id] || []).map(c => [c.i, c])); const guia = (id, i) => GU[id].get(i);
      const T = J.T[n], ids = Object.keys(X), I = fotos(T.i, ib, 1), Y = J.E[n] || {}, A = ids.map(id => { const u = T.X[id], e = Y[id]; return { id, x: u.x, y: u.y, h: u.h, e: e && !u.mano && e.sc > 0 && dis([e.x, e.y], [u.x, u.y]) < .15 * u.h ? { ...e, h: u.h } : null }; });
      const Z = await PSG.sigue(S2, i => J.F[i], W, H, I, A, async (q, E) => { if (cada) cada(q / Math.max(1, I.length - 1), I[q], () => E.map(s => ({ id: s.id, x: s.e.x, y: s.e.y, h: s.e.h, ve: s.e.sc > 0 }))); await suelta(); return !J.para; }, guia); if (!Z) return false; J.E[n + 1] = {}; delete J.E[n - 2];
      // ¿quién manda si no están de acuerdo? La silueta, salvo que no sea de fiar: ha perdido al atleta, ya empieza en otro sitio, cae encima de otro que los dos tienen claro,
      // pega un salto de una foto a la siguiente (nadie corre así: se ha ido con otro) o se queda atrás clavada en algo quieto. Lo mismo que hace SAMURAI con su filtro de movimiento, pero contra el otro seguimiento. Medido en el MD 27
      const fi2 = {}; ids.forEach(id => { const s = Z[id], u = s.R[s.R.length - 1]; if (u && u.i === I[I.length - 1]) fi2[id] = u; J.E[n + 1][id] = s.e; }); const claro = ids.filter(id => fi2[id] && dis([fi2[id].x, fi2[id].y], [X[id].x, X[id].y]) < .35 * X[id].h), sobre = (id, c) => claro.some(z => z !== id && Math.abs(c.x - fi2[z].x) < .2 * X[z].h && Math.abs(c.y - fi2[z].y) < .25 * X[z].h);
      ids.forEach(id => {
        const u = fi2[id], x = X[id], si = claro.includes(id), L = Z[id].R, o1 = T.X[id]; let fia = !!u, salto = 0; x.dos = si ? 0 : 1;
        if (u && !si) {
          const Q = L.map(c => [c.i, ...pon(J.G[c.i], c.x, c.y)]), Y = alto(x), V = [1, 2].map(z => PM.mediana(Q.slice(1).map((q, k) => (q[z] - Q[k][z]) / (q[0] - Q[k][0])))); Q.forEach((q, k) => { if (k) { const p = Q[k - 1], n = q[0] - p[0]; salto = Math.max(salto, Math.hypot(q[1] - p[1] - V[0] * n, q[2] - p[2] - V[1] * n) / Y); } });   // lo que se aparta, de una foto a la siguiente, de su propio paso
          const ini = L[0].i === T.i && !cerca(L[0], o1, .5), lejos = dis([u.x, u.y], [x.x, x.y]) > 5.8 * x.h; fia = !(ini || salto > .7 || lejos || (sobre(id, u) && !sobre(id, x)));
        }
        if (o.mira2) x.q = { v: [x.x, x.y], s: u ? [u.x, u.y, u.sc] : null, si, fia, salto: +salto.toFixed(2), so: u && sobre(id, u) ? 1 : 0, sv: sobre(id, x) ? 1 : 0 }; if (!fia) return; x.x = u.x; x.y = u.y; x.hueco = 0; x.v = Math.max(x.v, .5); J.D[n][id] = Object.assign(L.map(lleva), { fino: 1, otro: si ? J.D[n][id] : null });
      }); return true;
    };
    const lleva = c => ({ i: c.i, t: seg(c.i), x: c.x, y: c.y, h: c.h, v: 0, X: pon(J.G[c.i], c.x, c.y) });   // v: 0, el alto no sale de aquí: la silueta puede ser solo un trozo del cuerpo, y de parada en parada se iría encogiendo
    // con las dos paradas ya confirmadas: hacia atrás desde la segunda, y se juntan los dos caminos
    J.atras = async (n, cada) => {
      const T = J.T[n], U = J.T[n + 1]; if (!await J.trae(T.i - 2 * K, U.i + 2 * K)) return false; const { I, M, cer } = arma(T.i - 2 * K, U.i + 2 * K), A = Object.keys(U.X).filter(id => U.X[id] && T.X[id]).map(id => {
        const a = T.X[id], b = U.X[id], ya = Math.log(alto(a)), yb = Math.log(alto(b)), alt = t => { const w = lim((t - a.t) / (b.t - a.t), 0, 1); return Math.exp(ya * (1 - w) + yb * w); }, j = cer(b.i), cb = PS.tinte(J.P[I[j]], M.ve(j), b.x, b.y, b.h), col = J.col[id].map((v, q) => v === v ? (cb[q] === cb[q] ? (v + cb[q]) / 2 : v) : cb[q]);
        const L = J.T.map(q => q.X[id]).filter(Boolean).slice(-3).map(u => [u.t, ...suelo(u), 1]); let v; if (L.length > 1) { const c = PS.curva(L), q0 = c(b.t - .11), q1 = c(b.t - .01); v = [(q1[0] - q0[0]) / .1, (q1[1] - q0[1]) / .1]; } return { id, j, x: b.x, y: b.y, h: b.h, col, v, alt };
      });
      // por la silueta: si no se ha corregido, el camino de ida ya acaba donde toca; si no, se vuelve hacia atrás de las dos maneras y vale la que mejor toca con la ida
      const fin = (J.D[n] || {}).solo ? null : typeof o.fino === 'function' ? await o.fino() : o.fino, ida = id => (J.D[n] || {})[id] || [], ok = id => { const L = ida(id); return L.fino && cerca(L[L.length - 1], U.X[id], .15); }, mal = fin ? A.filter(a => !ok(a.id)) : []; let Z = null;
      if (mal.length) { const I = fotos(T.i, U.i, -1); Z = await PSG.sigue(fin, i => J.F[i], W, H, I, mal.map(a => ({ id: a.id, x: a.x, y: a.y, h: a.h })), async q => { if (cada) cada(q / I.length); await suelta(); return !J.para; }); if (!Z) return false; }
      const B = A.length && (!fin || mal.length) ? await PS.rastro(M, A, -1, cer(T.i), op({ cada: async j => { if (cada) cada((U.i - I[j]) / Math.max(1, U.i - T.i)); await suelta(); return !J.para; } })) : A.map(() => ({ R: [] })); if (!B) return false; J.R[n] = {};
      A.forEach((a, q) => { const f = ((J.D[n] || {})[a.id] || []).filter(c => c.i > T.i && c.i < U.i), dentro = R => R.slice().reverse().filter(c => c.i > T.i && c.i < U.i), b2 = Z && Z[a.id] ? dentro(Z[a.id].R.map(lleva)) : null; let b = dentro(B[q].R), j = PS.junta(f, b, a.alt); if (b2) { const j2 = PS.junta(f, b2, a.alt); if (j2.t != null && j2.d < j.d) { b = b2; j = j2; } } const va = fin && ok(a.id), R = va || j.t == null ? f : [...f.filter(c => c.t <= j.t), ...b.filter(c => c.t > j.t)]; J.R[n][a.id] = { R: R.map(c => ({ i: c.i, t: c.t, x: c.x, y: c.y, h: c.v ? c.h : a.alt(c.t) / esc(J.G[c.i]), v: c.v })), d: va ? 0 : j.d, t: va ? null : j.t }; });
      // por dónde venía cada uno, para que el tramo siguiente arranque ya lanzado. Cada seguimiento guarda su propio rastro: no miden el centro del cuerpo igual
      A.forEach(a => { const o2 = fin && ok(a.id) && ida(a.id).otro, R = (o2 ? o2.filter(c => c.i > T.i && c.i < U.i) : J.R[n][a.id].R).slice(-14); J.L[a.id] = R.map(c => { const X = suelo(c); return [X[0], X[1], c.t, c.v ? 1 : .4]; }); }); return true;
    };
    J.col = {}; J.L = {}; J.D = []; J.S = []; J.E = {};
    J.primera = (i, X) => { J.T = [{ i, t: seg(i), X }]; J.R = []; J.D = []; J.S = []; J.L = {}; J.col = {}; J.E = {}; };
    // se corrige la parada m: lo calculado a partir de ella no vale
    J.vuelve = m => { for (const q in J.E) if (+q > m) delete J.E[q]; if (J.S[m]) J.col = { ...J.S[m].col }; if (m && J.S[m - 1]) J.L = { ...J.S[m - 1].L }; J.T.length = m + 1; J.D.length = Math.min(J.D.length, m); J.S.length = Math.min(J.S.length, m); J.R.length = Math.min(J.R.length, Math.max(0, m - 1)); };
    // lo hecho hasta la parada m, para seguir otro día; y al revés
    const pun = u => u && { i: u.i, t: u.t, x: u.x, y: u.y, h: u.h, v: u.v };
    J.guarda = m => ({ N: N.length, z0, hasta: J.hasta, G: J.G, col: J.S[m] ? J.S[m].col : J.col, L: J.L, T: J.T.slice(0, m + 1).map(q => ({ i: q.i, t: q.t, X: Object.fromEntries(Object.entries(q.X).map(([id, u]) => [id, pun(u)])) })), R: J.R.slice(0, m) });
    J.retoma = o => { if (!o || o.N !== N.length || o.z0 !== z0) return false; J.hasta = o.hasta; J.G = o.G; J.col = o.col; J.L = o.L; J.T = o.T; J.R = o.R; J.D = []; J.S = []; J.E = {}; gr = ant = null; return true; };

    // ---------- la segunda mirada: las piernas de todos, en todas las fotos ----------
    // fin: { id: último segundo que interesa }. Devuelve { id: [muestras] }
    J.piernas = async (fin, cada) => {
      const C = {}, id0 = Object.keys(J.T[0].X); for (const id of id0) { const m = new Map(); J.R.forEach(r => r[id] && r[id].R.forEach(c => m.set(c.i, c))); J.T.forEach(t => { const u = t.X[id]; if (u) m.set(u.i, u); }); const L = [...m.values()].sort((a, b) => a.i - b.i); if (L.length > 1) C[id] = L; }
      // dónde está en la foto i: recta entre donde se le ha visto antes y después
      const en = (L, i, hu) => { let a = 0, b = L.length - 1; if (i < L[0].i || i > L[b].i) return null; while (b - a > 1) { const m = (a + b) >> 1; if (L[m].i <= i) a = m; else b = m; } const u = L[a], v = L[b]; if ((v.i - u.i) / hz > hu) return null; const g = vuelta(J.G[i]), z = esc(g), P = c => { const X = suelo(c); return pon(g, X[0], X[1]); }, w = v.i === u.i ? 0 : (i - u.i) / (v.i - u.i), p1 = P(u), q1 = P(v); return [p1[0] + (q1[0] - p1[0]) * w, p1[1] + (q1[1] - p1[1]) * w, alto(u) * z * (1 - w) + alto(v) * z * w]; };
      const E = {}, SU = {}; let ult = 0; for (const id in C) { E[id] = new Map(); const L = C[id]; for (let i = Math.max(z0, L[0].i); i <= L[L.length - 1].i; i++) { if (fin && fin[id] != null && seg(i) > fin[id] + .9) break; const e = en(L, i, 1.2); if (e) { E[id].set(i, e); ult = Math.max(ult, i); } } SU[id] = suave(E[id]); }
      const O = {}, SI = {}, DE = [7, 10, 13].map(x => Math.max(1, Math.round(x * hz / 30))), q0 = Math.max(0, z0 - PRE), I = []; for (let i = q0; i <= Math.min(N.length - 1, ult + DE[2]); i++) I.push(i); await J.lee(I[I.length - 1]); Object.keys(C).forEach(id => { O[id] = []; });
      const qm = Math.min(V.q, 3), lc = PS.lienzo(Math.round(W * qm), Math.round(H * qm)), xc = lc.getContext('2d', { willReadFrequently: true }); let n = 0, vuelo = []; const l0 = S.al || 256;
      await V.recorre(I.map(i => N[i]), async (nf, f) => {
        const i = I[n++]; xc.drawImage(f.im, 0, 0, lc.width, lc.height);
        silueta(J, SU, SI, i, lc, qm, DE); const Q = []; for (const id in E) { const e = E[id].get(i); if (e) Q.push([id, e]); }
        if (Q.length && i >= z0) {
          // cada cuerpo se recorta de la foto buena, con sitio para volver a encuadrarlo
          Q.forEach(q0 => { const e = q0[1], l = Math.min(e[2] * 2.3, Math.max(W, H)), ox = Math.max(0, e[0] - l / 2), oy = Math.max(0, e[1] - l / 2), w = Math.min(W, e[0] + l / 2) - ox, h = Math.min(H, e[1] + l / 2) - oy; if (!(w > 8 && h > 8)) return; const q = Math.min(qm, l0 * 2.4 / l), c = PS.lienzo(Math.max(2, Math.round(w * q)), Math.max(2, Math.round(h * q))); c.getContext('2d', { willReadFrequently: true }).drawImage(lc, ox * qm, oy * qm, w * qm, h * qm, 0, 0, c.width, c.height); q0[2] = { im: c, q: c.width / w, ox, oy, w, h }; });
          const Q2 = Q.filter(q => q[2]); if (Q2.length) { const tar = (async () => { const B = await otra(Q2); B.forEach((b, z) => O[Q2[z][0]].push({ i, t: seg(i), e: Q2[z][1], b })); })(); vuelo.push(tar); tar.finally(() => { vuelo = vuelo.filter(x => x !== tar); }); if (vuelo.length >= (S.vuelo || 2)) await Promise.race(vuelo); }
        }
        if (cada && !(n % 4)) { cada(n / I.length); await suelta(); } return !J.para;
      }); await Promise.all(vuelo); if (J.para) return null;
      async function otra(Q) {
        const B = await PS.mira(S, null, W, H, Q.map(([, e, r]) => [e[0], e[1] + e[2] * .03, e[2] * 1.25, r])), R = []; B.forEach((b, z) => { const e = Q[z][1], d = Math.hypot(b.x - e[0], b.y - e[1]), l = Math.abs(Math.log(b.h / e[2])); if (b.v > .3 && l < .4 && (d > .1 * e[2] || l > .15) && d < .35 * e[2]) R.push(z); });
        if (R.length) { const M = await PS.mira(S, null, W, H, R.map(z => [B[z].x, B[z].y + B[z].h * .03, B[z].h * 1.25, Q[z][2]])); M.forEach((b, q) => { if (b.v >= B[R[q]].v - .03) B[R[q]] = b; }); } return B;
      }
      const M = {}, ID = {}; for (const id in O) { ID[id] = new Map(); O[id].forEach(b => { if (!ID[id].has(b.i)) ID[id].set(b.i, b); }); } for (const id in O) { O[id].sort((a, b) => a.i - b.i); M[id] = O[id].map(c => {
        const h = c.e[2]; let tapa = 0, x = 0; for (const z in O) if (z !== id) { const r = ID[z].get(c.i); if (!r) continue; if (Math.abs(r.b.x - c.b.x) < .25 * h && Math.abs(r.b.y - c.b.y) < .45 * h && r.b.v > c.b.v) tapa = 1; if (Math.abs(r.e[0] - c.e[0]) < .35 * h && Math.abs(r.e[1] - c.e[1]) < .5 * h) x = 1; }
        return { t: c.t, i: c.i, x, s: PM.ondas(c.b.q, h).map(v => Math.round(v * 1e3) / 1e3), w: Math.round(Math.max(.05, c.b.pi) * (tapa ? .4 : 1) * 1e3) / 1e3, d: (SI[id] || {})[c.i] || null, e: c.e.map(v => Math.round(v * 10) / 10) }; }); }
      return M;
    };
    // el camino alisado de un atleta (una curva por las 14 fotos de cada lado), para que el recorte no baile
    function suave(E) {
      const O = new Map(), L = [...E].map(([i, e]) => { const X = pon(J.G[i], e[0], e[1]); return [i, X[0], X[1], Math.log(e[2] * esc(J.G[i]))]; }); let a = 0;
      L.forEach(([i]) => { while (L[a][0] < i - 14) a++; const S = [0, 0, 0, 0, 0], B = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (let q = a; q < L.length && L[q][0] <= i + 14; q++) { const u = L[q][0] - i, w = Math.exp(-((u / 7) ** 2)) ** 2; let z = w; for (let e = 0; e < 5; e++) { S[e] += z; if (e < 3) for (let c = 0; c < 3; c++) B[c][e] += z * L[q][c + 1]; z *= u; } }
        const m = [[S[0] + 1e-6, S[1], S[2]], [S[1], S[2] + 1e-6, S[3]], [S[2], S[3], S[4] + 1e-6]], det = A => A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]), D = det(m), v = B.map(b => det([[b[0], m[0][1], m[0][2]], [b[1], m[1][1], m[1][2]], [b[2], m[2][1], m[2][2]]]) / D), g = vuelta(J.G[i]), q = pon(g, v[0], v[1]); O.set(i, [q[0], q[1], Math.exp(v[2]) * esc(g)]); });
      return O;
    }
    return J;
  }

  // ---------- la silueta en movimiento de las piernas ----------
  // De cada atleta y foto, un cuadro de 48×48 (una altura de lado) con la cadera arriba; se compara con lo que había en ese mismo sitio del suelo unas fotos antes y después: lo que cambia es el atleta.
  const NB = 48, IT = 7; let la = null, xa = null; const guar = new Map();
  function silueta(J, SU, SI, j, lc, q, DE) {
    const ids = Object.keys(SU), of = [0, ...DE, ...DE.map(x => -x)], Z = []; if (!la) { la = PS.lienzo(NB * IT, NB * 10); xa = la.getContext('2d', { willReadFrequently: true }); } if (la.height < NB * ids.length) la.height = NB * ids.length; xa.setTransform(1, 0, 0, 1, 0, 0); xa.fillStyle = '#000'; xa.fillRect(0, 0, la.width, la.height);
    // esta foto, vista en el recuadro que tendrá (o tuvo) cada atleta en la foto i = j - d
    ids.forEach((id, f) => of.forEach((d, c) => {
      const i = j - d, e = SU[id].get(i); if (!e || !J.G[i] || !J.G[j]) return; const [x, y, h] = e, g = NB / h, A = une(vuelta(J.G[i]), J.G[j]);   // A: de la foto j a la foto i
      const a = g * A[0] / q, b = g * A[1] / q, u = g * (A[2] - (x - h / 2)), m = g * A[3] / q, n = g * A[4] / q, v = g * (A[5] - (y - h * .35)), X = c * NB, Y = f * NB;
      const iv = vuelta([a, b, u, m, n, v]), es = [[0, 0], [NB, 0], [0, NB], [NB, NB]].map(z => pon(iv, z[0], z[1])), x0 = Math.max(0, Math.floor(Math.min(...es.map(z => z[0]))) - 2), y0 = Math.max(0, Math.floor(Math.min(...es.map(z => z[1]))) - 2), x1 = Math.min(lc.width, Math.ceil(Math.max(...es.map(z => z[0]))) + 2), y1 = Math.min(lc.height, Math.ceil(Math.max(...es.map(z => z[1]))) + 2); if (x1 - x0 < 2 || y1 - y0 < 2) return;
      xa.setTransform(1, 0, 0, 1, 0, 0); xa.save(); xa.beginPath(); xa.rect(X, Y, NB, NB); xa.clip(); xa.setTransform(a, m, b, n, X + u, Y + v); xa.drawImage(lc, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0); xa.restore(); Z.push([id, i, c, X, Y]);
    })); if (!Z.length) return; const D = xa.getImageData(0, 0, la.width, NB * ids.length).data, w = la.width;
    for (const [id, i, c, X, Y] of Z) { const u = new Float32Array(NB * NB * 3); for (let y = 0, o = 0; y < NB; y++) for (let x = 0, k = ((Y + y) * w + X) * 4; x < NB; x++, o++, k += 4) { u[o] = D[k]; u[o + NN] = D[k + 1]; u[o + 2 * NN] = D[k + 2]; } const cl = id + ':' + i; let R = guar.get(cl); if (!R) guar.set(cl, R = { id, i, T: [] }); R.T[c] = borra(u); }
    // las que ya tienen todos sus momentos (el último es la foto i + el mayor salto)
    for (const [cl, R] of guar) if (R.i + DE[2] <= j) { guar.delete(cl); const s = acaba(R.T); if (s) (SI[R.id] = SI[R.id] || {})[R.i] = s; }
  }
  const NN = NB * NB, MA = NB - 1, tb = new Float32Array(NN), t0 = new Float32Array(NN), t1 = new Float32Array(NN);   // de trabajo: se usan miles de veces por carrera
  function borra(u) {   // cada punto con sus vecinos (1-2-1 a lo ancho y a lo alto)
    const n = u.length / NN, r = new Float32Array(u.length), t = tb; for (let k = 0; k < n; k++) {
      const o = k * NN; for (let y = 0, i = 0; y < NB; y++) { const f = o + y * NB; t[i++] = (u[f] + 2 * u[f] + u[f + 1]) / 4; for (let x = 1; x < MA; x++, i++) t[i] = (u[f + x - 1] + 2 * u[f + x] + u[f + x + 1]) / 4; t[i++] = (u[f + MA - 1] + 2 * u[f + MA] + u[f + MA]) / 4; }
      for (let y = 0, i = 0; y < NB; y++) { const a = y ? -NB : 0, b = y < MA ? NB : 0; for (let x = 0; x < NB; x++, i++) r[o + i] = (t[i + a] + 2 * t[i] + t[i + b]) / 4; }
    } return r;
  }
  // cuánto se sale A de lo que había en b en ese punto y sus ocho vecinos, sumando los tres colores
  function sale(A, b) {
    const r = new Float32Array(NN); for (let k = 0; k < 3; k++) {
      const o = k * NN; for (let y = 0, i = 0; y < NB; y++) for (let x = 0; x < NB; x++, i++) { const v = b[o + i], u = x ? b[o + i - 1] : v, w = x < MA ? b[o + i + 1] : v; let m = v < u ? v : u, z = v > u ? v : u; if (w < m) m = w; if (w > z) z = w; t0[i] = m; t1[i] = z; }
      for (let y = 0, i = 0; y < NB; y++) { const p = y ? -NB : 0, q = y < MA ? NB : 0; for (let x = 0; x < NB; x++, i++) { let m = t0[i], z = t1[i], v = t0[i + p]; if (v < m) m = v; v = t0[i + q]; if (v < m) m = v; v = t1[i + p]; if (v > z) z = v; v = t1[i + q]; if (v > z) z = v; const a = A[o + i], d = a - z, e = m - a; if (d > 0) r[i] += d; else if (e > 0) r[i] += e; } }
    } return r;
  }
  function acaba(T) {
    const A = T[0], nn = NN; if (!A) return null; const lado = [[1, 2, 3], [4, 5, 6]].map(L => {
      const Q = L.map(c => T[c]).filter(Boolean).map(b => sale(A, b)); if (!Q.length) return null;
      const r = new Float32Array(nn); for (let i = 0; i < nn; i++) { if (Q.length > 2) { const a = Q[0][i], b = Q[1][i], c = Q[2][i]; r[i] = Math.max(Math.min(a, b), Math.min(Math.max(a, b), c)); } else r[i] = Math.min(...Q.map(q => q[i])); } return r; }).filter(Boolean); if (!lado.length) return null;
    let E = lado[0]; if (lado[1]) { E = new Float32Array(nn); for (let i = 0; i < nn; i++) E[i] = Math.min(lado[0][i], lado[1][i]); } E = borra(E); const O = new Array(144).fill(0); for (let y = 0; y < NB; y++) for (let x = 0; x < NB; x++) O[(y >> 2) * 12 + (x >> 2)] += E[y * NB + x] / 16; let s = 0; for (let i = 0; i < 144; i++) { O[i] = Math.sqrt(O[i]); s += O[i] * O[i]; } s = Math.sqrt(s) + 1e-6; return O.map(v => Math.min(255, Math.floor(v / s * 600)));
  }

  // las muestras de un atleta, en pasos. T: los segundos de cada parcial; tras: la pierna de atrás en los tacos, si se sabe
  function cuenta(M, T, o) {
    o = o || {}; const { L, A } = PM.todo(M, o.tras), P = PM.parciales(A, T, o.r || .25), du = []; L.forEach(t => (t.du || []).forEach(q => { if (q.a != null && q.b - q.a > 1.2) du.push({ a: q.a, b: q.b, m: q.margen }); else if (q.k) du.push({ a: q.t - 1, b: q.t + 1, m: q.margen, k: q.k }); })); return { A, P, du, q: L.length ? L.reduce((s, t) => s + t.q * (t.t1 - t.t0), 0) / L.reduce((s, t) => s + t.t1 - t.t0, 0) : 0 };
  }
  // cuándo pasa otro atleta por delante y le tapa las piernas un segundo o más: ahí el motor puede seguir el ritmo del otro, así que el parcial va con «?»
  function tapado(M, id) {
    const P = new Map(), O = []; for (const z in M) if (z !== id) M[z].forEach(m => { const L = P.get(m.i); if (L) L.push(m.e); else P.set(m.i, [m.e]); });
    (M[id] || []).forEach(m => {
      const [x, y, h] = m.e, x0 = x - .2 * h, x1 = x + .2 * h, y0 = y + .02 * h, y1 = y + h / 2;   // sus piernas; el de delante es el que tiene los pies más abajo en la imagen
      if (!(P.get(m.i) || []).some(([u, v, k]) => v + k / 2 > y1 + .02 * h && Math.max(0, Math.min(x1, u + .15 * k) - Math.max(x0, u - .15 * k)) * Math.max(0, Math.min(y1, v + k / 2) - Math.max(y0, v - k / 2)) > .35 * (x1 - x0) * (y1 - y0))) return;
      const u = O[O.length - 1]; if (u && m.t - u.b < .2) u.b = m.t; else O.push({ a: m.t, b: m.t, tapa: 1 });
    }); return O.filter(o => o.b - o.a >= 1);
  }
  return { crea, cuenta, tapado };
})();
if (typeof module !== 'undefined') module.exports = PC;
