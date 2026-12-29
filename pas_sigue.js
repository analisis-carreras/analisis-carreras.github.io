// Pasos con vídeo · mirar los cuerpos y seguir a cada atleta de un fotograma al siguiente, con la cámara girando y varios corriendo a la vez.
// El cuerpo lo pone RTMPose (OpenMMLab, licencia Apache 2.0): 26 puntos con puntera y talón, pensado para personas pequeñas en la imagen.
const PS = (() => {
  const lienzo = (w, h) => { if (typeof document === 'undefined') return globalThis.LIENZO(w, h); const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const med = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], dis = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), lim = (x, a, b) => Math.min(b, Math.max(a, x));
  // puntos de RTMPose: hombros 5-6, cadera 11-12, rodillas 13-14, tobillos 15-16 (izquierda y derecha del cuerpo), coronilla 17, punteras 20-21, talones 24-25
  const MED = [123.675, 116.28, 103.53], DES = [58.395, 57.12, 57.375], lm = lienzo(192, 256), xm = lm.getContext('2d', { willReadFrequently: true });
  // src: la foto, o un trozo suyo { im, q: píxeles por cada píxel de trabajo, ox, oy, w, h: dónde empieza y lo que abarca }
  // S: el modelo { mira(datos, forma), an, al: el tamaño de la foto que quiere }. V: las ventanas a mirar, [x, y, alto] en píxeles (y su propia foto, si cada una tiene la suya). Las mira todas de una vez
  async function mira(S, src, W, H, V) {
    if (!V.length) return []; const AN = S.an || 192, AL = S.al || 256; if (lm.width !== AN) { lm.width = AN; lm.height = AL; } const n = V.length, X = new Float32Array(n * 3 * AL * AN), N = AL * AN;
    V.forEach(([x, y, l, sr], k) => { const s = sr || src, im = s.im || s, qq = s.im ? s.q : 1, ox = s.ox || 0, oy = s.oy || 0, W1 = s.im && s.w ? ox + s.w : W, H1 = s.im && s.h ? oy + s.h : H, g = AL / l, w = l * AN / AL; xm.fillStyle = '#727272'; xm.fillRect(0, 0, AN, AL); xm.imageSmoothingQuality = 'high'; const x0 = Math.max(ox, x - w / 2), y0 = Math.max(oy, y - l / 2), x1 = Math.min(W1, x + w / 2), y1 = Math.min(H1, y + l / 2); if (x1 > x0 && y1 > y0) xm.drawImage(im, (x0 - ox) * qq, (y0 - oy) * qq, (x1 - x0) * qq, (y1 - y0) * qq, (x0 - x + w / 2) * g, (y0 - y + l / 2) * g, (x1 - x0) * g, (y1 - y0) * g); const d = xm.getImageData(0, 0, AN, AL).data, o = k * 3 * N; for (let i = 0, q = 0; i < N; i++, q += 4) { X[o + i] = (d[q] - MED[0]) / DES[0]; X[o + N + i] = (d[q + 1] - MED[1]) / DES[1]; X[o + 2 * N + i] = (d[q + 2] - MED[2]) / DES[2]; } });
    const [a, b] = await S.mira(X, [n, 3, AL, AN]), K = 26, wx = a.length / n / K, wy = b.length / n / K;
    return V.map(([x, y, l], k) => { const w = l * AN / AL, P = []; for (let j = 0; j < K; j++) { const pico = (t, m) => { const o = (k * K + j) * m; let i = 0; for (let q = 1; q < m; q++) if (t[o + q] > t[o + i]) i = q; const v = t[o + i], p = i ? t[o + i - 1] : v, s = i < m - 1 ? t[o + i + 1] : v, e = p + s - 2 * v; return [i + (e < -1e-9 ? lim((p - s) / (2 * e), -.5, .5) : 0), v]; }, [px, vx] = pico(a, wx), [py, vy] = pico(b, wy); P.push([x - w / 2 + px / wx * w, y - l / 2 + py / wy * l, Math.min(vx, vy)]); } return cuerpo(P); });
  }
  const NU = [5, 6, 11, 12, 13, 14, 15, 16];
  function cuerpo(P) {
    const cad = med(P[11], P[12]), hom = med(P[5], P[6]), tr = dis(cad, hom), pi = Math.max(dis(P[11], P[13]) + dis(P[13], P[15]), dis(P[12], P[14]) + dis(P[14], P[16])), ca = Math.min(dis(hom, P[17]), tr * .75);
    return { P, x: cad[0], y: cad[1], tr, h: Math.max((tr + ca + pi) * 1.06, tr * 2.7), v: NU.reduce((s, i) => s + P[i][2], 0) / NU.length, pi: (P[13][2] + P[14][2] + P[15][2] + P[16][2]) / 4, q: { hL: P[11], hR: P[12], kL: P[13], kR: P[14], aL: P[15], aR: P[16] } };
  }
  // empieza a seguir a alguien desde un toque (en la cadera o cerca). Se prueban varios tamaños; vale el que sigue saliendo igual al volver a mirarlo a su medida
  async function toma(S, src, W, H, x, y, l) {
    const Z = l ? [.8, 1, 1.25].map(z => z * l) : [.05, .07, .095, .13, .18, .25, .35, .5, .7].map(z => z * H), B = await mira(S, src, W, H, Z.map(z => [x, y, z * 1.25])), C = B.map((b, i) => ({ b, z: Z[i] })).filter(({ b, z }) => b.v > .2 && dis([b.x, b.y], [x, y]) < b.h * .4 && b.h < z * 1.6 && b.h > z * .45);
    const D = await mira(S, src, W, H, C.map(({ b }) => [b.x, b.y + b.h * .03, b.h * 1.25])); let m = null; D.forEach((d, i) => { const b = C[i].b, ig = Math.abs(Math.log(d.h / b.h)) + dis([d.x, d.y], [b.x, b.y]) / b.h, no = d.v + b.v * .5 - ig * .8 - dis([d.x, d.y], [x, y]) / d.h * .4; if (d.v > .22 && ig < .5 && (!m || no > m.no)) m = Object.assign({}, d, { no }); });
    return m;
  }

  // cómo se ha movido la cámara entre dos fotogramas (girar, acercar): se comparan trocitos del fondo. Devuelve una función que lleva un punto del anterior al nuevo
  const lg = lienzo(8, 8), gx = lg.getContext('2d', { willReadFrequently: true }), GW = 320;
  function gris(src, W, H) {
    const w = GW, h = Math.round(GW * H / W); if (lg.width !== w || lg.height !== h) { lg.width = w; lg.height = h; } gx.drawImage(src, 0, 0, w, h); const d = gx.getImageData(0, 0, w, h).data, g = new Float32Array(w * h); for (let i = 0, k = 0; i < g.length; i++, k += 4) g[i] = d[k] * .3 + d[k + 1] * .59 + d[k + 2] * .11;
    const a = w >> 2, b = h >> 2, q = new Float32Array(a * b); for (let y = 0; y < b; y++) for (let x = 0; x < a; x++) { let s = 0; for (let v = 0; v < 4; v++) for (let u = 0; u < 4; u++) s += g[(y * 4 + v) * w + x * 4 + u]; q[y * a + x] = s / 16; } return { g, w, h, q, a, b, k: W / w };
  }
  function camara(A, B, ant) {
    if (!A || !B || A.w !== B.w || A.h !== B.h) return null; const { w, h, a, b, k } = A, dif = (P, Q, an, x0, y0, l, m, u, v, tope) => { let s = 0; for (let y = 0; y < m; y++) { const i = (y0 + y) * an + x0, j = (y0 + y + v) * an + x0 + u; for (let x = 0; x < l; x++) s += Math.abs(P[i + x] - Q[j + x]); if (s > tope) return Infinity; } return s; };   // tope: si ya lo pasa, no va a ser el mejor y no hace falta acabar
    let u0 = 0, v0 = 0, m0 = 1e18; const R = 14, Rv = 5, cas = ant ? [lim(Math.round(ant[0] / 4), -R, R), lim(Math.round(ant[1] / 4), -Rv, Rv)] : [0, 0], peg = (u, v) => ant ? 1.5 * Math.hypot(u - ant[0] / 4, v - ant[1] / 4) : 0; let tope = dif(A.q, B.q, a, R, Rv, a - 2 * R, b - 2 * Rv, cas[0], cas[1], Infinity) + peg(cas[0], cas[1]);   // primero, donde iba: casi siempre está al lado y ahorra lo demás
    for (let v = -Rv; v <= Rv; v++) for (let u = -R; u <= R; u++) { const s = dif(A.q, B.q, a, R, Rv, a - 2 * R, b - 2 * Rv, u, v, tope) + peg(u, v); if (s < m0) { m0 = s; u0 = u; v0 = v; if (s < tope) tope = s; } }
    const L = 20, T = [], nx = 12, ny = 7; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = Math.round(2 + (w - L - 4) * i / (nx - 1)), y = Math.round(2 + (h - L - 4) * j / (ny - 1)); let e = 0; for (let q = 0; q < L; q += 2) for (let p = 0; p < L - 2; p += 2) { const z = (y + q) * w + x + p; e += Math.abs(A.g[z + 2] - A.g[z]); } T.push([e, x, y]); }
    T.sort((p, q) => q[0] - p[0]); const P = [];
    for (const [e, x, y] of T.slice(0, 40)) {
      if (e < 250) break; let m = 1e18, bu = 0, bv = 0; const r = 5, U0 = u0 * 4, V0 = v0 * 4, cabe = (u, v) => !(x + u < 0 || y + v < 0 || x + u + L > w || y + v + L > h); let tp = cabe(U0, V0) ? dif(A.g, B.g, w, x, y, L, L, U0, V0, Infinity) : Infinity; for (let v = V0 - r; v <= V0 + r; v++) for (let u = U0 - r; u <= U0 + r; u++) { if (!cabe(u, v)) continue; const s = dif(A.g, B.g, w, x, y, L, L, u, v, tp); if (s < m) { m = s; bu = u; bv = v; if (s < tp) tp = s; } }
      if (m > 1e17) continue; const ve = (u, v) => Math.abs(u - U0) > r || Math.abs(v - V0) > r || !cabe(u, v) ? null : dif(A.g, B.g, w, x, y, L, L, u, v, Infinity), f = (l, c, d) => l == null || d == null || l + d - 2 * c < 1e-6 ? 0 : lim((l - d) / (2 * (l + d - 2 * c)), -.5, .5); P.push([x + L / 2, y + L / 2, bu + f(ve(bu - 1, bv), m, ve(bu + 1, bv)), bv + f(ve(bu, bv - 1), m, ve(bu, bv + 1))]);
    }
    if (P.length < 5) return { u: u0 * 4, v: v0 * 4, n: 0, m: [1, 0, u0 * 4 * k, 0, 1, v0 * 4 * k], de: (x, y) => [x + u0 * 4 * k, y + v0 * 4 * k], s: 1 };
    let U = PM.mediana(P.map(p => p[2])), V = PM.mediana(P.map(p => p[3])), c = 0, r = 0, cx = w / 2, cy = h / 2, n = 0;   // desplazamiento, acercar y girar: se ajusta con los trocitos que están de acuerdo
    for (let it = 0; it < 6; it++) { const t = it < 2 ? 3 : 1.3, I = P.filter(p => { const X = p[0] - cx, Y = p[1] - cy; return Math.hypot(p[2] - (U + c * X - r * Y), p[3] - (V + c * Y + r * X)) < t; }); n = I.length; if (n < 5) break; const N = I.length, mx = I.reduce((s, p) => s + p[0], 0) / N, my = I.reduce((s, p) => s + p[1], 0) / N, mu = I.reduce((s, p) => s + p[2], 0) / N, mv = I.reduce((s, p) => s + p[3], 0) / N; let D = 0, a1 = 0, a2 = 0; I.forEach(p => { const X = p[0] - mx, Y = p[1] - my; D += X * X + Y * Y; a1 += X * (p[2] - mu) + Y * (p[3] - mv); a2 += X * (p[3] - mv) - Y * (p[2] - mu); }); if (N >= 8 && D > 1e4) { c = lim(a1 / D, -.1, .1); r = lim(a2 / D, -.1, .1); } U = mu - c * (mx - cx) + r * (my - cy); V = mv - c * (my - cy) - r * (mx - cx); }
    const g = 1 + c; return { u: U, v: V, n, s: 1 + c, m: [g, -r, k * (U + cx - g * cx + r * cy), r, g, k * (V + cy - r * cx - g * cy)], de: (x, y) => { const X = x / k - cx, Y = y / k - cy; return [x + k * (U + c * X - r * Y), y + k * (V + c * Y + r * X)]; } };
  }

  // encadenar movimientos de cámara y darles la vuelta (matrices de 2 por 3)
  const une = (B, A) => [B[0] * A[0] + B[1] * A[3], B[0] * A[1] + B[1] * A[4], B[0] * A[2] + B[1] * A[5] + B[2], B[3] * A[0] + B[4] * A[3], B[3] * A[1] + B[4] * A[4], B[3] * A[2] + B[4] * A[5] + B[5]];
  const vuelta = A => { const d = A[0] * A[4] - A[1] * A[3], a = A[4] / d, b = -A[1] / d, e = A[0] / d, c = -A[3] / d; return [a, b, -(a * A[2] + b * A[5]), c, e, -(c * A[2] + e * A[5])]; };
  // lo que se mueve sobre la pista: lo que está en este fotograma y no está en el de antes ni en el de después, con la cámara descontada. El público y los fotógrafos desaparecen
  const MW = 640, lp = lienzo(8, 8), px = lp.getContext('2d', { willReadFrequently: true });
  function peque(src, W, H) {
    const w = MW, h = Math.round(MW * H / W), n = w * h; if (lp.width !== w || lp.height !== h) { lp.width = w; lp.height = h; } px.drawImage(src, 0, 0, w, h); const d = px.getImageData(0, 0, w, h).data, c = new Uint8Array(n * 3), lo = new Uint8Array(n * 3), hi = new Uint8Array(n * 3), t0 = new Uint8Array(n), t1 = new Uint8Array(n);
    for (let q = 0; q < 3; q++) {   // y el mínimo y el máximo de cada píxel con sus vecinos: así un error de medio píxel de la cámara no cuenta
      const o = q * n; for (let i = 0, j = q; i < n; i++, j += 4) c[o + i] = d[j];
      for (let y = 0, j = 0; y < h; y++) { let b = c[o + j], a = b; for (let x = 0; x < w; x++, j++) { const e = x < w - 1 ? c[o + j + 1] : a; let k = b - a, r = k & (k >> 31), m = a + r, z = b - r; k = e - m; m += k & (k >> 31); k = z - e; z -= k & (k >> 31); t0[j] = m; t1[j] = z; b = a; a = e; } }   // mínimo y máximo sin preguntar (con el signo de la resta): con el grano de la imagen, el doble de rápido
      for (let y = 0, i = 0; y < h; y++) { const u = y ? -w : 0, v = y < h - 1 ? w : 0; for (let x = 0; x < w; x++, i++) { let a = t0[i], k = t0[i + u] - a; a += k & (k >> 31); k = t0[i + v] - a; a += k & (k >> 31); lo[o + i] = a; a = t1[i]; k = a - t1[i + u]; a -= k & (k >> 31); k = a - t1[i + v]; a -= k & (k >> 31); hi[o + i] = a; } }
    }
    return { w, h, k: W / w, c, lo, hi };
  }
  // P: este fotograma; L: los otros, cada uno con la matriz que lleva un punto de este a aquel. Devuelve la suma acumulada, para medir cualquier recuadro al momento
  function movil(P, L) {
    const { w, h, k, c } = P, n = w * h, D = new Float32Array(n).fill(255);
    const n2 = 2 * n, sola = L.length < 2; for (const [Q, M] of L) { const a = M[0], b = M[1], e = M[2] / k, d = M[3], f = M[4], g = M[5] / k, lo = Q.lo, hi = Q.hi; for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const an = D[i]; if (!an) continue; const X = Math.round(a * x + b * y + e), Y = Math.round(d * x + f * y + g); if (X < 0 || Y < 0 || X >= w || Y >= h) { if (sola) D[i] = 0; continue; } const j = Y * w + X; let v = c[i], l = lo[j], u = hi[j], s = v < l ? l - v : v > u ? v - u : 0; v = c[n + i]; l = lo[n + j]; u = hi[n + j]; s += v < l ? l - v : v > u ? v - u : 0; v = c[n2 + i]; l = lo[n2 + j]; u = hi[n2 + j]; s += v < l ? l - v : v > u ? v - u : 0; if (s < an) D[i] = s; } }
    const I = new Float64Array((w + 1) * (h + 1)); for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { const v = D[y * w + x]; s += v === 255 ? 0 : Math.min(1, Math.max(0, v - 10) / 50); I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + s; } }
    return { w, h, k, D, I, en(x, y, an, al) { const a = lim(Math.round((x - an / 2) / k), 0, w), b = lim(Math.round((x + an / 2) / k), 0, w), c = lim(Math.round((y - al / 2) / k), 0, h), d = lim(Math.round((y + al / 2) / k), 0, h), z = w + 1; return b > a && d > c ? (I[d * z + b] - I[c * z + b] - I[d * z + a] + I[c * z + a]) / ((b - a) * (d - c)) : 0; } };
  }

  // ---------- entre dos toques: el mejor camino por los cuerpos que se han visto, sabiendo dónde empieza y dónde acaba cada atleta ----------
  const pon = (M, x, y) => [M[0] * x + M[1] * y + M[2], M[3] * x + M[4] * y + M[5]], esc = M => Math.hypot(M[0], M[3]);
  // curva por unos puntos [t, x, y, h] (en coordenadas del tramo): recta entre vecinos, con la velocidad de cada punto sacada de los de al lado
  function curva(P) {
    const n = P.length, V = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], d = Math.max(1e-6, b[0] - a[0]); return [(b[1] - a[1]) / d, (b[2] - a[2]) / d, (b[3] - a[3]) / d]; });
    return t => { let i = 0; while (i < n - 2 && t > P[i + 1][0]) i++; const a = P[i], b = P[Math.min(n - 1, i + 1)], d = Math.max(1e-6, b[0] - a[0]), u = lim((t - a[0]) / d, 0, 1), u2 = u * u, u3 = u2 * u; return [1, 2, 3].map(k => { const A = V[i][k - 1] * d, B = V[Math.min(n - 1, i + 1)][k - 1] * d; return (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * A + (-2 * u3 + 3 * u2) * b[k] + (u3 - u2) * B; }); };
  }
  // sitios donde más se mueve algo del tamaño de un cuerpo, cerca de (x, y)
  function picos(mv, x, y, h, rx, ry, n) {
    const an = h * .34, al = h * .9, p = Math.max(mv.k, h * .07), L = []; for (let v = -ry; v <= ry + 1e-6; v += p) for (let u = -rx; u <= rx + 1e-6; u += p) { const e = mv.en(x + u, y + v, an, al); if (e > .05) L.push([e, x + u, y + v, e - .5 * mv.en(x + u, y + v - h * .55, an, h * .16) - .3 * mv.en(x + u, y + v + h * .56, an * 1.2, h * .14)]); }   // lo que cuenta: que se mueva el cuerpo y que no se mueva lo de encima de la cabeza ni lo de debajo de los pies
    L.sort((a, b) => b[3] - a[3]); const O = []; for (const l of L) { if (O.length >= n) break; if (!O.some(o => Math.abs(o[1] - l[1]) < .3 * h && Math.abs(o[2] - l[2]) < .45 * h)) O.push(l); } return O;
  }
  // color de lo que se mueve en un sitio: camiseta y pantalón, sin el fondo
  function tinte(P, mv, x, y, h) {
    const { w, h: H, k, c } = P, n = w * H, S = [], z = (a, b) => { const x0 = lim(Math.round((x - h * .16) / k), 0, w), x1 = lim(Math.round((x + h * .16) / k), 0, w), y0 = lim(Math.round((y + a * h) / k), 0, H), y1 = lim(Math.round((y + b * h) / k), 0, H); let q = 0, R = 0, V = 0, A = 0; for (let Y = y0; Y < y1; Y++) for (let X = x0; X < x1; X++) { const i = Y * w + X, d = mv.D[i] === 255 ? 0 : Math.min(1, Math.max(0, mv.D[i] - 12) / 50); if (d) { q += d; R += d * c[i]; V += d * c[n + i]; A += d * c[2 * n + i]; } } S.push(...(q > .5 ? [R / q, V / q, A / q] : [NaN, NaN, NaN])); }; z(-.32, -.06); z(-.06, .12); return S;
  }
  const dTin = (a, b) => { if (!a || !b) return .5; let s = 0, n = 0; for (let k = 0; k < a.length; k++) if (a[k] === a[k] && b[k] === b[k]) { s += (a[k] - b[k]) ** 2; n++; } return n ? Math.min(1.5, Math.sqrt(s / n) / 45) : .5; };
  // ---------- seguir a todos solo con lo que se mueve, desde un toque hacia delante o hacia atrás ----------
  // T: { I: fotogramas mirados, seg(i), G: matriz de cada uno al primero, P: fotos pequeñas }. ve(j): lo que se mueve en el fotograma I[j]
  function memoria(I, seg, G, P, K) {
    const M = new Map(); return { I, seg, G, P, ve(j) { if (M.has(j)) return M.get(j); const L = []; for (const d of [-K, K]) { const q = P[I[j + d]]; if (q) L.push([q, une(vuelta(G[I[j + d]]), G[I[j]])]); } const m = movil(P[I[j]], L); M.set(j, m); if (M.size > 24) M.delete(M.keys().next().value); return m; } };
  }
  // A: [{id, j: índice del fotograma del toque, x, y, h, col, v (velocidad que ya se sabe, en píxeles del tramo por segundo, o nada), alt(t): altura esperada en píxeles del tramo}]; d: 1 o -1; fin: último índice; o: { S, foto, grande }: con el modelo se miran los que pasan de tantos píxeles (de lejos basta el movimiento). Cada atleta lleva varias opciones a la vez y se queda la mejor
  async function rastro(T, A, d, fin, o) {
    o = o || {}; const { I, seg, G } = T, N = 5, GR = o.grande || 90, S = A.map(a => { const X = pon(G[I[a.j]], a.x, a.y); return { a, H: [{ k: 0, L: [...(a.L0 || []), [X[0], X[1], seg(I[a.j]), 1]], c: null, de: null, z: 0 }] }; });
    const rum = (h, t, v0) => { const L = h.L, u = L[L.length - 1]; if (L.length < 4) { if (v0) return [u[0] + v0[0] * (t - u[2]), u[1] + v0[1] * (t - u[2])]; if (L.length < 2) return [u[0], u[1]]; } let w = 0, mt = 0, mx = 0, my = 0; const Q = L.map(p => { const q = p[3] * Math.exp(-Math.abs(p[2] - u[2]) / .5); w += q; mt += q * p[2]; mx += q * p[0]; my += q * p[1]; return q; }); mt /= w; mx /= w; my /= w; let c = .004 * w, vx = v0 ? c * v0[0] : 0, vy = v0 ? c * v0[1] : 0; L.forEach((p, i) => { const e = p[2] - mt; c += Q[i] * e * e; vx += Q[i] * e * (p[0] - mx); vy += Q[i] * e * (p[1] - my); }); vx /= c; vy /= c; return [mx + vx * (t - mt), my + vy * (t - mt)]; };
    const j0 = d > 0 ? Math.min(...A.map(a => a.j)) : Math.max(...A.map(a => a.j)); for (let j = j0 + d; d > 0 ? j <= fin : j >= fin; j += d) {
      const i = I[j], t = seg(i), g = vuelta(G[i]), z = esc(g), mv = T.ve(j), P = T.P[i], W = mv.w * mv.k, HH = mv.h * mv.k, V = []; const act = S.filter(s => d > 0 ? j > s.a.j : j < s.a.j);
      // dónde se espera cada opción y qué bultos hay ahí
      for (const s of act) { const Y = s.a.alt(t); s.Y = Y; s.C = []; s.H.forEach((h, q) => { const u = h.L[h.L.length - 1], X = rum(h, t, s.a.v); h.f = Math.abs(t - u[2]); [h.x, h.y] = pon(g, X[0], X[1]); h.h = Y * z * Math.exp(h.z); h.r = Math.min(2.4, .22 + h.f * 1.9); h.fuera = h.x < 0 || h.y < 0 || h.x > W || h.y > HH; if (h.fuera) return;
          for (const [, px, py0, e] of picos(mv, h.x, h.y + h.h * .03, h.h, h.r * h.h, Math.min(1.1, h.r * .7) * h.h, h.f > .2 ? 8 : 5)) { const py = py0 - h.h * .03; if (!s.C.some(c => dis([c.x, c.y], [px, py]) < .08 * h.h)) s.C.push({ t, i, x: px, y: py, h: h.h, e, v: 0 }); } });
      }
      // y el modelo mira a los que son grandes: donde se les espera y, si hace un momento que no se les ve, en los bultos de alrededor que no son de nadie
      const seguro = o.S ? act.filter(s => s.H[0].f < .12 && !s.H[0].fuera).map(s => s.H[0]) : [];
      if (o.S) for (const s of act) { const b = s.H[0]; if (b.fuera || b.h < GR) continue; const w = [[b.x, b.y]], pon1 = c => { if (!w.some(q => dis(q, [c.x, c.y]) < .15 * b.h)) w.push([c.x, c.y]); };
        if (b.f > .12) s.C.filter(c => c.e > .1 && !seguro.some(q => q !== b && dis([q.x, q.y], [c.x, c.y]) < .16 * b.h)).map(c => [dis([c.x, c.y], [b.x, b.y]) / b.h * .35 + dTin(tinte(P, mv, c.x, c.y, c.h), s.a.col) * .5 - c.e * 1.5, c]).sort((p, q) => p[0] - q[0]).slice(0, 4).forEach(q => pon1(q[1]));
        else { const c = s.C.slice().sort((p, q) => (dis([p.x, p.y], [b.x, b.y]) / b.h - p.e * .5) - (dis([q.x, q.y], [b.x, b.y]) / b.h - q.e * .5))[0]; if (c) pon1(c); } w.forEach(q => V.push([s, [q[0], q[1] + b.h * .03, b.h * 1.25]])); }
      if (V.length) { const f = await o.foto(i), B = await mira(o.S, f, W, HH, V.map(v => v[1])); B.forEach((b, q) => { const s = V[q][0], h = s.H[0].h; if (b.v < .3 || Math.abs(Math.log(b.h / h)) > .45) return; const e = mv.en(b.x, b.y + b.h * .03, b.h * .34, b.h * .9); if (e < .05) return; act.forEach(r => { const k = r.H[0]; if (r !== s && (k.h < GR || dis([k.x, k.y], [b.x, b.y]) > (k.r + .3) * k.h)) return; r.C = r.C.filter(c => c.v || dis([c.x, c.y], [b.x, b.y]) > .2 * h); if (!r.C.some(c => c.v && dis([c.x, c.y], [b.x, b.y]) < .06 * h)) r.C.push({ t, i, x: b.x, y: b.y, h: b.h, e, v: b.v, b }); }); }); }
      for (const s of act) for (const c of s.C) c.col = tinte(P, mv, c.x, c.y, c.h);
      // lo que le cuesta a cada opción coger cada cuerpo; si dos atletas quieren el mismo, se lo queda el que mejor encaja y al otro le sale caro
      const coste = (s, h, c) => { const dx = (c.x - h.x) / h.h, dy = (c.y - h.y) / h.h; if (h.fuera || Math.abs(dx) > h.r + .15 || Math.abs(dy) > h.r + .1) return null; const sig = .09 + h.f * .85 + (h.L.length < 5 ? .1 : 0); return Math.min(8, .5 * (dx * dx + 1.4 * dy * dy) / (sig * sig)) + dTin(c.col, s.a.col) * 1.3 - 1.3 + (c.v ? -.4 - (c.v - .3) * 1.5 + Math.abs(Math.log(c.h / h.h)) : h.h >= GR && o.S ? .7 + Math.max(0, .3 - c.e) * 6 : Math.max(0, .15 - c.e) * 6); };   // si es grande y el modelo no ha visto un cuerpo, un bulto suelto vale poco
      act.forEach(s => { s.mj = null; s.C.forEach(c => { const k = coste(s, s.H[0], c); if (k != null && (!s.mj || k < s.mj.k)) s.mj = { k, c }; }); });
      for (const s of act) { const a = s.a, N2 = []; for (const h of s.H) {
          N2.push({ k: h.k + (h.fuera ? .05 : .5), L: h.L, c: h.c, de: h.de, z: h.z }); if (h.fuera) continue;
          for (const c of s.C) { const k0 = coste(s, h, c); if (k0 == null) continue; let ot = 0; for (const r of act) if (r !== s && r.mj && Math.abs(r.mj.c.x - c.x) < .14 * h.h && Math.abs(r.mj.c.y - c.y) < .18 * h.h) ot = Math.max(ot, r.mj.k < k0 ? 1.7 + Math.min(1.5, k0 - r.mj.k) : .2);
            const k = h.k + k0 + ot, X = pon(G[i], c.x, c.y), L = h.L.length > 24 ? h.L.slice(-24) : h.L.slice(); L.push([X[0], X[1], t, c.v ? 1 : Math.min(.6, .1 + c.e * 1.5)]); N2.push({ k, L, c, X, de: h, z: c.v ? h.z + (Math.log(c.h / (s.Y * z)) - h.z) * .2 : h.z }); } }
        N2.sort((p, q) => p.k - q.k); const O = []; for (const n of N2) { if (O.length >= N) break; const u = n.L[n.L.length - 1]; if (!O.some(o => { const w = o.L[o.L.length - 1]; return Math.abs(w[2] - u[2]) < 1e-6 && dis(w, u) < .1 * s.Y; })) O.push(n); } s.H = O;
        const q = (a.T || []).find(q => q.j === j); if (q) { const X = pon(G[i], q.x, q.y), m = O[0]; s.H = [{ k: 0, L: [[X[0], X[1], t, 1]], c: { t, i, x: q.x, y: q.y, h: q.h, e: 1, v: 1, toque: 1 }, X, de: m.c ? m : m.de, z: Math.log(q.h / (s.Y * z)) }]; if (q.v) a.v = q.v; }   // otro toque a mitad: se empieza de nuevo desde ahí
        if (o.dice) o.dice(s, t, i); }
      if (o.cada && await o.cada(j, () => S.map(s => { const h = s.H[0], u = h.L[h.L.length - 1], q = pon(g, u[0], u[1]); return { id: s.a.id, x: q[0], y: q[1], h: (s.Y || s.a.h) * z * Math.exp(h.z), ve: Math.abs(u[2] - t) < .15 }; })) === false) return null;
    }
    return S.map(s => { const R = []; let n = s.H[0]; while (n && n.c) { R.push({ ...n.c, X: pon(G[n.c.i], n.c.x, n.c.y), h: n.c.v ? n.c.h : n.c.h }); n = n.de; } R.reverse(); return { id: s.a.id, R, k: s.H[0].k, L: s.H[0].L }; });
  }
  // los dos caminos de un atleta (de delante y de detrás): dónde se encuentran y cuánto les falta para tocarse (en alturas). Si no se tocan, hace falta otro toque
  function junta(F, B, alt) {
    let m = null; const f = F.map(c => ({ t: c.t, X: c.X, Y: alt(c.t) })), b = B.map(c => ({ t: c.t, X: c.X, Y: alt(c.t) })); if (!f.length || !b.length) return { t: null, d: 9 };
    for (let i = 0, k = 0; i < f.length; i++) { while (k < b.length - 1 && b[k].t < f[i].t - 1e-6) k++; const q = b[k]; if (Math.abs(q.t - f[i].t) > .21) continue; const e = dis(q.X, f[i].X) / f[i].Y; if (!m || e < m.d - .02) m = { t: f[i].t, d: e }; } return m || { t: null, d: 9 };
  }
  return { lienzo, lim, dis, mira, cuerpo, toma, gris, camara, une, vuelta, pon, esc, curva, tinte, dTin, memoria, rastro, junta, picos, peque, movil };
})();
if (typeof module !== 'undefined') module.exports = PS;
