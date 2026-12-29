// Pasos con vídeo · las cuentas. De los puntos de las piernas en cada fotograma a los pasos con decimales en cada parcial.
// Cómo funciona: al correr, la separación entre las dos piernas (tobillos y rodillas, en vertical y en horizontal) sube y baja como una onda, una vuelta
// cada dos pasos. Su fase dice en qué punto del paso va cada atleta en cualquier instante, también entre dos fotogramas. Los desfases entre cada onda y el
// apoyo real se midieron con capturas 3D públicas de velocistas (AthleticsPose, Suzuki y otros, 2025); aquí solo están esos números.
const PM = (() => {
  const PI = Math.PI;
  // las cuatro ondas, siempre «derecha menos izquierda»: tobillo en alto, tobillo de lado, rodilla en alto, rodilla de lado. Desfase en pasos: lanzado y saliendo de tacos
  // V: la versión de estas cuentas. BASE: los números con los que sale de fábrica; ajusta() los cambia por los que mejor aciertan con las carreras ya revisadas (pas_mejora.js)
  const V = 1, BASE = { MAX: [-.065, .335, -.48, .455], ACE: [-.24, .21, -.73, .28], AMP: [.41, .62, .15, .38], PES: [1, .6, 1, .6], PRI: .63, MU: 9, TOPE: -6, SIL: .8, CLA: .7, SUA: .06, BAS: .6, ANC: .3, FI0: 0, FI1: .4, FIM: .04 };
  let MAX, ACE, AMP, PES, PRI, MU, TOPE, SIL, CLA, SUA, BAS, ANC, FI0, FI1, FIM, pP; const PAR = [[0, 0], [0, 2], [2, 2], [1, 1], [1, 3], [3, 3]], ajusta = o => { ({ MAX, ACE, AMP, PES, PRI, MU, TOPE, SIL, CLA, SUA, BAS, ANC, FI0, FI1, FIM } = Object.assign({}, BASE, o)); pP = PAR.map(([a, b]) => PES[a] * PES[b] * (a === b ? 1 : 2)); }; ajusta();
  const c = (r, i) => [r, i], mas = (a, b) => [a[0] + b[0], a[1] + b[1]], por = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], giro = a => [Math.cos(a), Math.sin(a)], mod2 = a => a[0] * a[0] + a[1] * a[1];
  const mediana = L => { if (!L.length) return null; const s = L.slice().sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const lim = (x, a, b) => Math.min(b, Math.max(a, x));

  // una muestra: los puntos {hR,kR,aR,hL,kL,aL} en píxeles y la altura del cuerpo → las cuatro ondas
  const ondas = (q, h) => [(q.aR[1] - q.aL[1]) / h, (q.aR[0] - q.aL[0]) / h, (q.kR[1] - q.kL[1]) / h, (q.kR[0] - q.kL[0]) / h];
  // desfases en el instante t (tS: cuándo empieza a correr, si sale de tacos)
  const desf = (t, tS) => { const k = tS == null ? 1 : lim((t - tS - 1.2) / 2.3, 0, 1); return MAX.map((m, i) => ACE[i] + (m - ACE[i]) * k); };

  function resuelve(A, B) {   // sistema pequeño (Gauss con pivote): A n×n, B n×m
    const n = A.length, m = B[0].length;
    for (let i = 0; i < n; i++) {
      let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; if (Math.abs(A[p][i]) < 1e-9) return null;
      if (p !== i) { [A[p], A[i]] = [A[i], A[p]]; [B[p], B[i]] = [B[i], B[p]]; }
      for (let r = 0; r < n; r++) if (r !== i) { const f = A[r][i] / A[i][i]; if (!f) continue; for (let k = i; k < n; k++) A[r][k] -= f * A[i][k]; for (let k = 0; k < m; k++) B[r][k] -= f * B[i][k]; }
    }
    return B.map((f, i) => f.map(x => x / A[i][i]));
  }
  // onda de frecuencia f (Hz) que mejor pasa por las muestras alrededor de tc: [complejo por señal], lo que explica (0-1) y cuánto dato hay
  const oA = new Float64Array(16), oB = new Float64Array(24), oS = new Float64Array(12), ob = new Float64Array(4);   // siempre los mismos: se llama miles de veces por atleta
  function onda(T, X, W, tc, f, sg, i0, i1, recta) {   // X: las señales seguidas, ns por muestra: { n: cuántas, d: los números }
    const ns = X.n, D = X.d, w = 2 * PI * f, nb = recta ? 4 : 3; let sw = 0; oA.fill(0); oB.fill(0); oS.fill(0); ob[2] = 1;
    for (let i = i0; i < i1; i++) {
      const u = T[i] - tc, g = W[i] * Math.exp(-u * u / (2 * sg * sg)); if (g < 1e-4) continue; const x = i * ns; ob[0] = Math.cos(w * u); ob[1] = Math.sin(w * u); ob[3] = u; sw += g;
      for (let p = 0; p < nb; p++) { const h = g * ob[p]; for (let q = 0; q < nb; q++) oA[p * 4 + q] += h * ob[q]; for (let s = 0; s < ns; s++) oB[p * 6 + s] += h * D[x + s]; }
      for (let s = 0; s < ns; s++) { const v = D[x + s], h = g * v; oS[s] += h; oS[6 + s] += h * v; }
    }
    if (sw < 1.5) return null; const A = [], B = []; for (let p = 0; p < nb; p++) { A.push(Array.from(oA.subarray(p * 4, p * 4 + nb))); B.push(Array.from(oB.subarray(p * 6, p * 6 + ns))); } const R = resuelve(A, B); if (!R) return null;
    const Z = [], ex = []; for (let s = 0; s < ns; s++) { Z.push(c(R[0][s], -R[1][s])); const S1 = oS[s], tot = oS[6 + s] - S1 * S1 / sw; let e = 0; for (let p = 0; p < nb; p++) e += R[p][s] * oB[p * 6 + s]; ex.push([lim(e - S1 * S1 / sw, 0, Math.max(0, tot)), Math.max(1e-12, tot)]); }
    return { Z, ex, sw };
  }
  // lo mismo que onda() sin recta, para todas las frecuencias F (a pasos iguales) de una vez: lo que no cambia con la frecuencia se suma una sola vez
  function barre(T, X, W, tc, F, sg, i0, i1) {
    const ns = X.n, D = X.d, m = i1 - i0, G = [], C = [], S = [], CD = [], SD = [], U = []; let sw = 0; const S1 = new Array(ns).fill(0), S2 = new Array(ns).fill(0), df = 2 * PI * (F[1] - F[0]), w0 = 2 * PI * F[0];
    for (let i = i0; i < i1; i++) { const u = T[i] - tc, g = W[i] * Math.exp(-u * u / (2 * sg * sg)); if (g < 1e-4) continue; sw += g; G.push(g); U.push(i * ns); C.push(Math.cos(w0 * u)); S.push(Math.sin(w0 * u)); CD.push(Math.cos(df * u)); SD.push(Math.sin(df * u)); for (let s = 0; s < ns; s++) { const v = D[i * ns + s], h = g * v; S1[s] += h; S2[s] += h * v; } }
    if (sw < 1.5) return F.map(() => null); const n = G.length, tot = S1.map((a, s) => S2[s] - a * a / sw);
    return F.map(() => {
      oB.fill(0); let cc = 0, cs = 0, ss = 0, c1 = 0, s1 = 0; for (let k = 0; k < n; k++) { const a = C[k], b = S[k], gc = G[k] * a, gs = G[k] * b, x = U[k]; cc += gc * a; cs += gc * b; ss += gs * b; c1 += gc; s1 += gs; for (let s = 0; s < ns; s++) { const v = D[x + s]; oB[s] += gc * v; oB[6 + s] += gs * v; } C[k] = a * CD[k] - b * SD[k]; S[k] = b * CD[k] + a * SD[k]; }
      const B = [Array.from(oB.subarray(0, ns)), Array.from(oB.subarray(6, 6 + ns)), S1.slice()], R = resuelve([[cc, cs, c1], [cs, ss, s1], [c1, s1, sw]], B); if (!R) return null;
      const Z = [], ex = []; for (let s = 0; s < ns; s++) { Z.push(c(R[0][s], -R[1][s])); const e = R[0][s] * oB[s] + R[1][s] * oB[6 + s] + R[2][s] * S1[s]; ex.push([lim(e - S1[s] * S1[s] / sw, 0, Math.max(0, tot[s])), Math.max(1e-12, tot[s])]); } return { Z, ex, sw };
    });
  }
  const plano = L => { const n = L[0].length, d = new Float64Array(L.length * n); for (let i = 0; i < L.length; i++) for (let s = 0; s < n; s++) d[i * n + s] = L[i][s]; return { n, d }; };

  // la silueta de las piernas en movimiento (m.d: un cuadrito de números por foto) se repite a cada paso, aunque de lejos no se distingan tobillos y rodillas.
  // Da el ritmo (P: cuánto se repite a cada frecuencia) y cuánto avanza la fase de un instante a otro (Z); en qué punto del paso va lo dicen las piernas donde se ven
  function silueta(M, G, F, sg) {
    const N = M.length, n = (M.find(m => m.d) || { d: [] }).d.length, T = M.map(m => m.t), D = new Float32Array(N * n), hay = M.map(m => m.d ? 1 : 0), A = new Float64Array(n); if (!n) return null;
    // se quita lo que no cambia (la media de medio segundo a cada lado)
    let a = 0, b = 0, k = 0; for (let i = 0; i < N; i++) { while (b < N && T[b] <= T[i] + .4) { if (hay[b]) { const d = M[b].d; for (let q = 0; q < n; q++) A[q] += d[q]; k++; } b++; } while (T[a] < T[i] - .4) { if (hay[a]) { const d = M[a].d; for (let q = 0; q < n; q++) A[q] -= d[q]; k--; } a++; } if (hay[i]) { const d = M[i].d; let e = 0; for (let q = 0; q < n; q++) { const v = d[q] - A[q] / k; D[i * n + q] = v; e += v * v; } e = Math.sqrt(e) || 1; for (let q = 0; q < n; q++) D[i * n + q] /= e; } }
    const L = 2.6 * sg, P = [], I = []; let i0 = 0, i1 = 0; const nf = F.length, fa = F[0], fb = F[1] - F[0]; let an = 1; { let j = 0; for (let i = 0; i < N; i++) { while (j < N && T[j] <= T[i] + 2 * L + 1e-6) j++; an = Math.max(an, j - i + 1); } }
    // potencia a cada frecuencia, con los parecidos entre fotos: suma de w·w·parecido·cos(diferencia de fase). El coseno solo depende de cuánto tiempo separa las dos fotos,
    // y en un vídeo eso se repite: se suman juntas las parejas igual de separadas (gr: a qué grupo va cada una) y el coseno se saca una vez por grupo
    const cer = new Float64Array(N * an).fill(NaN), gr = new Int32Array(N * an), de = new Map(), CO = [], Ji = new Int32Array(N), Jw = new Float64Array(N); let su = new Float64Array(256);
    const pareja = (i, j, k) => { let v = 0; const x = i * n, y = j * n; for (let q = 0; q < n; q++) v += D[x + q] * D[y + q]; cer[k] = v; const s = T[j] - T[i], cl = Math.round(s * 1e9); let g = de.get(cl); if (g == null) { de.set(cl, g = CO.length); const d = 2 * PI * s, cd = Math.cos(d * fb), sd = Math.sin(d * fb), o = new Float64Array(nf); let c1 = Math.cos(d * fa), s1 = Math.sin(d * fa); for (let f = 0; f < nf; f++) { o[f] = c1; const c2 = c1 * cd - s1 * sd; s1 = s1 * cd + c1 * sd; c1 = c2; } CO.push(o); if (g >= su.length) { const m = new Float64Array(su.length * 2); m.set(su); su = m; } } gr[k] = g; return v; };
    G.forEach(t => { while (i0 < N && T[i0] < t - L) i0++; while (i1 < N && T[i1] <= t + L) i1++; const J = []; let sw = 0; for (let i = i0; i < i1; i++) if (hay[i]) { const u = (T[i] - t) / sg, w = Math.exp(-.5 * u * u); Ji[J.length] = i; Jw[J.length] = w; J.push([i, w]); sw += w; } I.push(J); if (sw < 5) { P.push(null); return; }
      const nj = J.length; let h0 = 0; su.fill(0); for (let x = 0; x < nj; x++) { const wx = Jw[x], ix = Ji[x], o = ix * an - ix; h0 += wx * wx; for (let y = x + 1; y < nj; y++) { const g = 2 * wx * Jw[y]; if (g < 1e-3) continue; const k = o + Ji[y]; let v = cer[k]; if (v !== v) v = pareja(ix, Ji[y], k); su[gr[k]] += g * v; } }
      const h = new Array(nf).fill(h0); for (let g = 0; g < CO.length; g++) { const v = su[g]; if (v) { const o = CO[g]; for (let f = 0; f < nf; f++) h[f] += v * o[f]; } } P.push(h.map(v => Math.max(0, 2 * v / (sw * sw)))); });
    const Z = (i, f) => { const J = I[i]; if (!P[i]) return null; const z = new Float32Array(2 * n); let sw = 0; J.forEach(([m, w]) => { const e = 2 * PI * f * (T[m] - G[i]), c1 = w * Math.cos(e), s1 = -w * Math.sin(e), x = m * n; sw += w; for (let q = 0; q < n; q++) { const v = D[x + q]; z[q] += c1 * v; z[n + q] += s1 * v; } }); for (let q = 0; q < 2 * n; q++) z[q] /= sw; return z; };
    return { P, Z, n };
  }
  const enr = x => x - Math.round(x);
  // la fase del paso de punta a punta, uniendo tres cosas: lo que dicen las piernas (H: ángulo y fuerza), lo que avanza la silueta (Z) y el ritmo (fr).
  // Se resuelve mirando a la vez hacia delante y hacia atrás; donde no se ven las piernas se prueba con un paso más y uno menos y se queda lo que mejor cuadra
  function hilo(G, fr, H, Z, dt, S0) {
    const N = G.length, n = Z.find(z => z) ? Z.find(z => z).length / 2 : 0, luz = Z.map(z => z ? 2 * Math.sqrt(z.reduce((a, v) => a + v * v, 0)) : 0), pr = fr.map((f, i) => i ? (f + fr[i - 1]) / 2 * dt : 0);
    const molde = (S, sg) => { // fase de la silueta en cada instante, comparada con el molde de los segundos de alrededor (sin contarse a sí misma ni a las pegadas)
      const R = Math.round(3 * sg / dt), n2 = 2 * n, mo = new Float64Array(n2), pe = new Float64Array(R + 1).map((_, k) => Math.exp(-.5 * Math.pow(k * dt / sg, 2))), giros = Z.map((z, i) => { if (!z) return null; const c1 = Math.cos(2 * PI * S[i]), s1 = Math.sin(2 * PI * S[i]), y = new Float32Array(2 * n); for (let q = 0; q < n; q++) { y[q] = z[q] * c1 + z[n + q] * s1; y[n + q] = z[n + q] * c1 - z[q] * s1; } return y; });
      return Z.map((z, i) => { if (!z) return [0, 0]; mo.fill(0); const m = mo; let sw = 0, u = null, wu = 0; for (let j = Math.max(0, i - R); j <= Math.min(N - 1, i + R); j++) { const y = giros[j]; if (!y || Math.abs(i - j) * dt < .75) continue; const w = pe[Math.abs(i - j)]; sw += w; if (!u) { u = y; wu = w; continue; } for (let q = 0; q < n2; q++) m[q] += wu * u[q] + w * y[q]; u = null; } if (u) for (let q = 0; q < n2; q++) m[q] += wu * u[q]; if (!sw) return [0, 0]; let a = 0, b = 0, l = 0; for (let q = 0; q < n; q++) { a += z[q] * m[q] + z[n + q] * m[n + q]; b += z[n + q] * m[q] - z[q] * m[n + q]; l += m[q] * m[q] + m[n + q] * m[n + q]; } return [Math.atan2(b, a) / (2 * PI), 2 * Math.hypot(a, b) / (Math.sqrt(l) + 1e-9)]; });
    };
    const alisa = (S, Y) => { // resuelve la cadena: cada dato tira hacia su fase y el ritmo une cada instante con el siguiente
      const d = new Float64Array(N), r = new Float64Array(N), e = new Float64Array(N); for (let i = 0; i < N; i++) { const [h, w] = H[i], [y, v] = Y[i], a = S[i] + enr(h - S[i]), b = S[i] + enr(y - S[i]); d[i] = w + v + 1e-6; r[i] = w * a + v * b + 1e-6 * S[i]; }
      for (let i = 1; i < N; i++) { d[i] += MU; d[i - 1] += MU; e[i] = -MU; r[i] += MU * pr[i]; r[i - 1] -= MU * pr[i]; } for (let i = 1; i < N; i++) { const f = e[i] / d[i - 1]; d[i] -= f * e[i]; r[i] -= f * r[i - 1]; } const O = new Array(N); for (let i = N - 1; i >= 0; i--) O[i] = (r[i] - (i < N - 1 ? e[i + 1] * O[i + 1] : 0)) / d[i]; return O;
    };
    const nota = (S, Y) => { let s = 0; for (let i = 0; i < N; i++) { s += H[i][1] * Math.cos(2 * PI * (H[i][0] - S[i])) + Y[i][1] * Math.cos(2 * PI * (Y[i][0] - S[i])); if (i) s -= MU * 2 * PI * PI * Math.pow(S[i] - S[i - 1] - pr[i], 2); } return s; };
    const lima = (S, v) => { let Y; for (let k = 0; k < v; k++) { Y = molde(S, k < 2 ? 1 : 1.6).map(([a, b]) => [a, b * SIL]); S = alisa(S, Y); } return { S, n: nota(S, Y) }; };
    if (S0) return lima(S0, 3);
    // de salida: el ritmo sumado, corrigiendo poco a poco con lo que dicen las piernas
    let S = [], a = null; for (let i = 0; i < N; i++) { const p = a == null ? H[i][0] : a + pr[i]; a = p + enr(H[i][0] - p) * Math.min(.6, H[i][1] * .8); S.push(a); } let B = lima(S, 4);
    const flojo = []; for (let i = 0; i < N; i++) if (H[i][1] < .22) { const j = i; while (i < N && H[i][1] < .22) i++; if ((i - j) * dt >= 1.2 && j > 0 && i < N) flojo.push([j, i]); }
    const du = []; flojo.forEach(([x, y]) => { let m = [B]; [-1, 1].forEach(k => { const Q = B.S.map((v, i) => v + k * lim((i - x) / (y - x), 0, 1)); m.push(lima(Q, 3)); }); m.sort((p, q) => q.n - p.n); if (m[0] !== B) B = m[0]; du.push({ a: G[x], b: G[y], margen: m[0].n - m[1].n }); });
    return { S: B.S, du };
  }
  // ¿sobra o falta un paso entre a y b? Se prueba a meterlo y a quitarlo en cada sitio y se mide cuánto empeora (o mejora) lo que se ve alrededor
  function encaje(G, fr, H, Z, dt, S, a, b) {
    const O = [], L = Math.round(5 / dt), w = Math.round(1.1 / dt), N = G.length; for (let c = Math.max(w, a); c <= Math.min(N - 1 - w, b); c += Math.round(.8 / dt)) { const i = Math.max(0, c - L), j = Math.min(N, c + L), q = X => X.slice(i, j), B = hilo(q(G), q(fr), q(H), q(Z), dt, q(S)); [-1, 1].forEach(k => { const R = hilo(q(G), q(fr), q(H), q(Z), dt, q(S).map((v, n) => v + k * lim((n + i - c + w) / (2 * w), 0, 1))); O.push({ c, t: G[c], k, d: R.n - B.n }); }); }
    return O.sort((p, q) => q.d - p.d);
  }

  // un tramo seguido de muestras → la fase, en pasos, en cada instante
  function tramo(M, o) {
    const VAC = [0, 0, 0, 0]; M = M.map(m => m.s ? m : { ...m, s: VAC, w: 0 }); const N = M.length, T = M.map(m => m.t), W = M.map(m => m.w == null ? 1 : m.w), t0 = T[0], t1 = T[N - 1]; if (N < 8 || t1 - t0 < .45) return null;
    // los productos de dos ondas no cambian si el detector confunde una pierna con la otra: dan el paso (no qué pie) aunque se equivoque a menudo
    // antes se quita lo que cada onda tiene de fijo (la cámara en alto o en diagonal la descentra): si no, parece que da un paso donde da dos
    const cen = [0, 1, 2, 3].map(n => { const o = []; let a = 0, b = 0, w = 0, x = 0; for (let i = 0; i < N; i++) { while (b < N && T[b] <= T[i] + .46) { w += W[b]; x += W[b] * M[b].s[n]; b++; } while (T[a] < T[i] - .46) { w -= W[a]; x -= W[a] * M[a].s[n]; a++; } o.push(x / Math.max(1e-9, w)); } return o; });
    const X2 = plano(M.map((m, i) => PAR.map(([a, b]) => (m.s[a] - cen[a][i]) * (m.s[b] - cen[b][i])))), dt = .1, G = []; for (let t = t0; t <= t1 + 1e-9; t += dt) G.push(t);
    const F = []; for (let f = 2.5; f <= 5.21; f += .1) F.push(f); let a = 0, b = 0; const sg = Math.min(.45, Math.max(.28, (t1 - t0) / 5));
    const E = [], Y = G.map(t => { while (a < N && T[a] < t - 3 * sg) a++; while (b < N && T[b] <= t + 3 * sg) b++; const fil = [], ba = barre(T, X2, W, t, F, sg, a, b), y = F.map((f, k) => { const r = ba[k]; if (!r) { fil.push(0); return null; } let e = 0, tot = 0; r.ex.forEach((q, i) => { e += q[0] * pP[i]; tot += q[1] * pP[i]; }); fil.push(e / tot - Math.max(0, 3.1 - f) * .35); return r.Z; }); E.push(fil); return y; });
    // cuánto fiarse de las piernas en cada instante: la confianza del modelo (de lejos, muy poca)
    const fia = G.map(t => { let a = 0, b = 0; for (let i = 0; i < N; i++) { const u = Math.abs(T[i] - t); if (u < .6) { a += W[i]; b++; } } return b ? lim((a / b - FI0) / FI1, FIM, 1) : 0; }), sil = M.some(m => m.d) ? silueta(M, G, F, .5) : null;
    const K = F.length, vale = G.map((_, i) => E[i].map((v, k) => (sil ? fia[i] : 1) * v + (sil && sil.P[i] ? Math.min(1, sil.P[i][k] / .11) * .8 : 0))), sua = sil ? SUA : .035;
    // la frecuencia no da saltos: el camino que más explica cambiando poco a poco
    const via = V => { const D = [V[0].slice()], P = [[]]; for (let i = 1; i < G.length; i++) { const d = [], p = []; for (let k = 0; k < K; k++) { let m = -1e9, q = k; for (let j = Math.max(0, k - 4); j <= Math.min(K - 1, k + 4); j++) { const v = D[i - 1][j] - sua * (j - k) * (j - k); if (v > m) { m = v; q = j; } } d.push(m + V[i][k]); p.push(q); } D.push(d); P.push(p); } let k = 0; D[G.length - 1].forEach((v, i) => { if (v > D[G.length - 1][k]) k = i; }); const c = new Array(G.length); for (let i = G.length - 1; i >= 0; i--) { c[i] = k; if (i) k = P[i][k]; } return c; };
    const sube = t => o.tS == null ? 0 : .3 * lim((7 - t + o.tS) / 4, 0, 1), mas1 = t => o.tS == null ? 1 : 1 + .045 * lim((25 - t + o.tS) / 14, 0, 1);   // en la primera mitad de un 400 (y en los 100 y 200) la frecuencia va un 4-5 % por encima de la del resto
    let cam = via(vale); if (sil && G.length > 40) { // el ritmo de un atleta cambia despacio: donde casi no se ve, no puede irse lejos del que lleva en los segundos de alrededor que sí se ven
      for (let v = 0; v < 2; v++) { const bien = cam.map((q, i) => Math.pow(Math.max(0, vale[i][q] - .3), 2)), nG = G.length, le = new Float64Array(nG).map((_, k) => .04 + Math.exp(-k * dt / 6)), or = cam.map((_, j) => j).sort((p, q) => F[cam[p]] - F[cam[q]]), w = new Float64Array(nG), base = G.map((_, i) => { let b = 0; for (let j = 0; j < nG; j++) b += w[j] = bien[j] * le[Math.abs(i - j)]; let a = 0; for (const j of or) { a += w[j]; if (a >= b / 2) return F[cam[j]]; } return null; });
        cam = via(vale.map((e, i) => e.map((v, k) => v - (base[i] == null ? 0 : BAS * Math.min(2.5, Math.pow(Math.max(0, F[k] > base[i] * mas1(G[i]) ? F[k] - base[i] * mas1(G[i]) - .1 - sube(G[i]) : base[i] * mas1(G[i]) - F[k] - .1) / ANC, 2)))))); } }
    const fr = cam.map((q, i) => { const e = vale[i], x = e[q - 1], z = e[q + 1], y = e[q], u = x != null && z != null && x + z - 2 * y < -1e-9 ? lim((x - z) / (2 * (x + z - 2 * y)), -.5, .5) : 0; return F[q] + u * .1; });
    // fase del paso (sin saber aún qué pie), seguida de un instante al siguiente
    let S = [], ant = null, du = []; const pie = []; G.forEach((t, i) => { const Z = Y[i][cam[i]], mu = desf(t, o.tS); let z = c(0, 0); if (Z) Z.forEach((q, j) => { const [m, n] = PAR[j]; z = mas(z, por([q[0] * pP[j], q[1] * pP[j]], giro(-PI * (mu[m] + mu[n])))); }); let s = Z ? Math.atan2(z[1], z[0]) / (2 * PI) : null; pie.push([s || 0, s == null ? 0 : fia[i] * Math.max(0, E[i][cam[i]])]); if (ant == null) s = s || 0; else { const pre = ant + (fr[i] + fr[i - 1]) / 2 * dt; s = s == null ? pre : s + Math.round(pre - s); } S.push(s); ant = s; });
    if (sil && G.length > 12) { const h = hilo(G, fr, pie, G.map((_, i) => sil.Z(i, fr[i])), dt); S = h.S; du = h.du; }
    const en = (V, t) => { const x = lim((t - t0) / dt, 0, G.length - 1), i = Math.min(G.length - 2, Math.floor(x)); return G.length < 2 ? V[0] : V[i] + (V[i + 1] - V[i]) * (x - i); };
    // qué pierna es: cada muestra se da la vuelta si encaja mejor así; de paso sale hacia qué lado corre en la imagen
    const ZS = sil && G.length > 12 ? G.map((_, i) => sil.Z(i, fr[i])) : null, base0 = t => en(S, t); let fase = base0, sig = new Array(N).fill(1), dir = new Array(N).fill(0), voto = 0, tot = 0, R = null;
    const cy = m => { const p = PI * fase(m.t), mu = desf(m.t, o.tS); return [0, 2].reduce((q, n) => q + PES[n] * AMP[n] * m.s[n] * Math.cos(p + PI * mu[n]), 0); }, cx = m => { const p = PI * fase(m.t), mu = desf(m.t, o.tS); return [1, 3].reduce((q, n) => q + PES[n] * AMP[n] * m.s[n] * Math.cos(p + PI * mu[n]), 0); };
    const piernas = () => { fase = base0; for (let v = 0; v < 3; v++) {
      const Cy = M.map(cy), Cx = M.map(cx); // lado hacia el que corre: el que hace cuadrar lo horizontal con lo vertical, contando un segundo a cada lado
      let i0 = 0, i1 = 0, ac = 0; const q = M.map((_, i) => Cy[i] * Cx[i] * W[i]); for (let i = 0; i < N; i++) { while (i1 < N && T[i1] <= T[i] + 1) ac += q[i1++]; while (T[i0] < T[i] - 1) ac -= q[i0++]; dir[i] = ac >= 0 ? 1 : -1; }
      const Ci = M.map((_, i) => Cy[i] + dir[i] * Cx[i]); sig = Ci.map(x => x >= 0 ? 1 : -1); voto = Ci.reduce((s, x, i) => s + x * W[i], 0); tot = Ci.reduce((s, x, i) => s + Math.abs(x) * W[i], 0);
      // con las piernas en su sitio, la onda entera: una vuelta cada dos pasos
      const X = plano(M.map((m, i) => [m.s[0] * sig[i], m.s[1] * sig[i] * dir[i], m.s[2] * sig[i], m.s[3] * sig[i] * dir[i]])), H = 1 / 30, g2 = .26, V = [], q2 = [], n2 = Math.max(2, Math.ceil((t1 - t0) / H) + 1), paso = (t1 - t0) / (n2 - 1); let a2 = 0, b2 = 0, an = null;
      for (let i = 0; i < n2; i++) {
        const t = t0 + i * paso; while (a2 < N && T[a2] < t - 3 * g2) a2++; while (b2 < N && T[b2] <= t + 3 * g2) b2++; const r = onda(T, X, W, t, en(fr, t) / 2, g2, a2, b2, 1), mu = desf(t, o.tS); let z = c(0, 0), e = 0, to = 0;
        if (r) r.Z.forEach((y, n) => { z = mas(z, por([y[0] * PES[n], y[1] * PES[n]], giro(-PI * mu[n]))); e += r.ex[n][0] * PES[n]; to += r.ex[n][1] * PES[n]; });
        const pre = an == null ? fase(t) : an + en(fr, t) * paso; let s = r && mod2(z) > 1e-8 ? Math.atan2(z[1], z[0]) / PI : null; s = s == null ? pre : s + 2 * Math.round((pre - s) / 2); if (sil) { const f = base0(t), k = f + 2 * Math.round((pre - f) / 2), w = r ? en(fia, t) * e / to : 0; const x = w * Math.cos(PI * s) + .25 * Math.cos(PI * k), y = w * Math.sin(PI * s) + .25 * Math.sin(PI * k), q = Math.atan2(y, x) / PI; s = q + 2 * Math.round((pre - q) / 2); } V.push(s); q2.push(r ? e / to : 0); an = s;
      }
      R = { V, q: q2, paso, n: n2 }; const g = R; fase = t => { const x = lim((t - t0) / g.paso, 0, g.n - 1), i = Math.min(g.n - 2, Math.floor(x)); return g.V[i] + (g.V[i + 1] - g.V[i]) * (x - i); };
    } }; piernas();
    // la prueba de las dos piernas: donde se ven bien, izquierda y derecha tienen que seguir alternando igual al principio y al final; si no, por el medio sobra o falta un paso
    const claras = () => { const V = M.map((m, i) => (cy(m) + dir[i] * cx(m)) * W[i]), O = []; let a = 0, x = 0, y = 0, w = 0, b = 0; for (let i = 0; i < N; i++) { while (b < N && T[b] <= T[i] + 1.5) { x += V[b]; y += Math.abs(V[b]); w += W[b]; b++; } if (T[b - 1] - T[i] > 1.2 && w > (b - i) * .2 && Math.abs(x) > CLA * y) O.push({ a: T[i], b: T[b - 1], s: x > 0 ? 1 : -1 }); x -= V[i]; y -= Math.abs(V[i]); w -= W[i]; a++; } const J = []; O.forEach(o => { const u = J[J.length - 1]; if (u && u.s === o.s && o.a <= u.b + .5) u.b = Math.max(u.b, o.b); else J.push({ ...o }); }); return J; };
    if (ZS) for (let v = 0, hecho = []; v < 6; v++) {
      const J = claras(); let j = 1;
      // una zona corta al revés entre dos que coinciden, con otro atleta cruzándose (m.x), son las piernas del otro: no cuenta
      const cruce = z => { let a = 0, b = 0; M.forEach(m => { if (m.t > z.a - .6 && m.t < z.b + .6) { b++; if (m.x) a++; } }); return a > .25 * b; };
      for (;;) { let k = -1; for (let q = 1; q < J.length - 1; q++) if (J[q - 1].s === J[q + 1].s && J[q].s !== J[q - 1].s && J[q].b - J[q].a < 4.5 && cruce(J[q]) && (k < 0 || J[q].b - J[q].a < J[k].b - J[k].a)) k = q; if (k < 0) break; J[k - 1].b = J[k + 1].b; J.splice(k, 2); }
      for (; j < J.length; j++) if (J[j].s !== J[j - 1].s) {
        const x = Math.min(J[j - 1].b, J[j].a) - .7, y = Math.max(J[j - 1].b, J[j].a) + .7, O = encaje(G, fr, pie, ZS, dt, S, Math.round((x - t0) / dt), Math.round((y - t0) / dt)).filter(q => !hecho.some(h => Math.abs(h - q.t) < 2)), m = O[0];
        // si meter o quitar un paso empeora mucho lo que se ve, lo que ha fallado son los nombres de las piernas en la zona corta: no se toca
        if (!m || m.d < TOPE) { const c = J[j].b - J[j].a < J[j - 1].b - J[j - 1].a ? j : j - 1; J.splice(c, 1); j = Math.max(0, c - 1); for (let q = 1; q < J.length; q++) if (J[q].s === J[q - 1].s) { J[q - 1].b = J[q].b; J.splice(q, 1); q--; } continue; }
        const w = Math.round(1.1 / dt); S = hilo(G, fr, pie, ZS, dt, S.map((z, n) => z + m.k * lim((n - m.c + w) / (2 * w), 0, 1))).S; hecho.push(m.t); du.push({ a: x, b: y, t: m.t, k: m.k, d: m.d, margen: m.d - (O.find(q => q.k !== m.k || Math.abs(q.c - m.c) > 2.5 / dt) || { d: -99 }).d }); break; }
      if (j >= J.length) break; piernas();
    }
    // los apoyos: cada vez que la fase pasa por un número entero (par: el pie que el detector llama derecho; si la mayoría dice lo contrario, al revés)
    const A = [], ot = voto < 0 ? 1 : 0; for (let i = 1; i < R.n; i++) for (let n = Math.ceil(R.V[i - 1] + 1e-12); n <= R.V[i]; n++) { const x = (n - R.V[i - 1]) / (R.V[i] - R.V[i - 1] || 1), t = t0 + (i - 1 + x) * R.paso; if (A.length && t - A[A.length - 1].t < .09) continue; A.push({ t, p: ((n % 2) + 2) % 2 === ot ? 'D' : 'I', q: R.q[i] }); }
    return { t0, t1, A, voto: tot ? Math.abs(voto) / tot : 0, dir, sig: ot ? sig.map(x => -x) : sig, fr: t => en(fr, t), fase, q: mediana(R.q), du };
  }

  // todas las muestras de un atleta → tramos seguidos (un hueco de más de medio segundo los separa)
  function tramos(M, o) { o = o || {}; const L = []; let a = []; M.filter(m => m && (m.s || m.d)).forEach(m => { if (a.length && m.t - a[a.length - 1].t > (o.hueco || (m.d || a[a.length - 1].d ? 2.5 : .5))) { L.push(a); a = []; } a.push(m); }); if (a.length) L.push(a); return L.map(x => tramo(x, o)).filter(r => r && r.A.length > 1 && (r.q > .25 || r.du.length)); }

  const dur = (A, i, k) => { const D = []; for (let j = Math.max(1, i - k); j <= Math.min(A.length - 1, i + k); j++) D.push(A[j].t - A[j - 1].t); return mediana(D) || .25; };
  // entre dos tramos: cuántos pasos caben, sabiendo a qué ritmo iba antes y después y con qué pie
  function une(L) {
    if (!L.length) return { A: [], H: [], voto: 0 }; let A = L[0].A.slice(); const H = [];
    for (let j = 1; j < L.length; j++) {
      const B = L[j].A.slice(), a = A[A.length - 1], b = B[0], d1 = dur(A, A.length - 1, 4), d2 = dur(B, 0, 4), T = b.t - a.t, x = T / ((d1 + d2) / 2), pie = L[j - 1].voto > .3 && L[j].voto > .3; let n = Math.max(1, Math.round(x));
      if (pie && (n % 2 === 1) !== (a.p !== b.p)) n = x > n ? n + 1 : Math.max(1, n - 1); if (pie && (n % 2 === 1) !== (a.p !== b.p)) n++;
      if (!pie && (n % 2 === 1) !== (a.p !== b.p)) B.forEach(y => { y.p = y.p === 'D' ? 'I' : 'D'; });
      const F = []; let t = a.t; for (let i = 1; i < n; i++) { const u = i / n, e = d1 + (d2 - d1) * u; t += e; F.push(t); } const k = F.length ? T / (n * (d1 + d2) / 2) : 1; F.forEach((y, i) => A.push({ t: a.t + (y - a.t) * k, p: (i % 2 === 0) === (a.p === 'D') ? 'I' : 'D', q: 0, h: 1 }));
      const err = Math.abs(x - n); H.push({ a: a.t, b: b.t, n, err, seg: T < 1 || (pie ? x * .035 < .5 && err < .45 : x * .035 < .25 && err < .25) ? 1 : 0 }); A = A.concat(B);
    }
    return { A, H, voto: Math.min(...L.map(x => x.voto)) };
  }
  // la salida: el primer apoyo cae unas seis décimas después del disparo (reaccionar, empujar en los tacos y volar). Con el pie trasero sabido, no hay duda
  function salida(U, tS, tras) {
    const A = U.A.slice(); if (tS == null || !A.length) return A; while (A.length && A[0].t < tS + .3) A.shift(); if (!A.length) return A;
    let t = A[0].t; const d = lim(dur(A, 0, 3), .19, .3); while (t - d > tS + .38) { t -= d; A.unshift({ t, p: A[0].p === 'D' ? 'I' : 'D', q: 0, h: 1 }); }
    const coste = i => Math.abs(A[i].t - tS - PRI) + (tras && A[i].p !== tras ? .16 : 0); let k = 0; for (let i = 1; i < Math.min(4, A.length); i++) if (A[i].t < tS + 1.1 && coste(i) < coste(k)) k = i; return A.slice(k);
  }
  // pasos con decimales en el instante t: los apoyos hechos más la parte que va del siguiente
  function cuenta(A, t) {
    const n = A.length; if (!n || t < A[0].t) return null; let a = 0, b = n; while (a < b) { const m = (a + b) >> 1; if (A[m].t <= t) a = m + 1; else b = m; }
    if (a < n) return a + (t - A[a - 1].t) / (A[a].t - A[a - 1].t); const x = (t - A[n - 1].t) / dur(A, n - 1, 3); return x < 1.6 ? n + x : null;
  }
  // redondear lo acumulado y no cada parcial: así la suma siempre cuadra. r: 0,25 (cuartos), 0,1 o 0,01
  const redon = (x, r) => x == null ? null : Math.round(x / r + 1e-9) * r;
  function parciales(A, T, r) { const C = T.map(t => t == null ? null : redon(cuenta(A, t), r)); return { acu: C, par: C.map((x, i) => { const y = i ? C[i - 1] : 0; return x == null || y == null ? null : Math.round((x - y) * 100) / 100; }) }; }

  // lo que no cuadra, para mirarlo: pasos muy largos o cortos, y parciales cuyo ritmo salta respecto a los de al lado
  function dudas(A, T) {
    const o = []; for (let i = 1; i < A.length; i++) { const d = A[i].t - A[i - 1].t, m = dur(A, i, 5); if (d > m * 1.45 || d < m * .6) o.push({ k: 'paso', i, t: A[i].t, d, m }); }
    const f = []; for (let i = 0; i < T.length; i++) { const a = i ? cuenta(A, T[i - 1]) : 0, b = T[i] == null ? null : cuenta(A, T[i]); f.push(a == null || b == null || (i && T[i - 1] == null) ? null : (b - a) / (T[i] - (i ? T[i - 1] : 0))); }
    for (let i = 2; i < f.length - 1; i++) if (f[i - 1] && f[i] && f[i + 1]) { const m = (f[i - 1] + f[i + 1]) / 2; if (Math.abs(f[i] - m) / m > .06) o.push({ k: 'ritmo', i, f: f[i], m }); } return o;
  }
  // todas las muestras de un atleta → sus apoyos, desde el primero al salir de los tacos (tras: la pierna de atrás, si se sabe)
  const todo = (M, tras) => { const L = tramos(M, { tS: 0 }); return { L, A: salida(une(L), 0, tras) }; };
  return { V, BASE, ajusta, todo, ondas, desf, tramo, tramos, une, salida, cuenta, parciales, redon, dudas, dur, mediana };
})();
if (typeof module !== 'undefined') module.exports = PM;
