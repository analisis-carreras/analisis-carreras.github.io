// Pasos con vídeo · seguir a cada atleta por su silueta, con memoria de cómo era. Es la idea de SAMURAI y SAM 2; el modelo es EdgeTAM (Meta, licencia Apache 2.0), hecho para aparatos pequeños.
// Cada atleta lleva su propia ventana, que va con él, y su propia memoria: lo que se marcó al empezar y lo último que se vio. Trabaja con las mismas fotos que pas_sigue.js (15 por segundo).
const PSG = (() => {
  const T = 512, FIN = 4.5, NM = 64, FM = 128, MS = 256, N0 = 7, NA = 16;   // la ventana mide 4,5 veces lo que el atleta; la máscara sale a 128 y se mira a 256
  let lz = null, lx = null;
  function recorta(im, W, H, x, y, h) {   // la ventana de un atleta, en el orden que quiere el modelo (0 a 255; fuera de la foto, gris)
    if (!lz) { lz = PS.lienzo(T, T); lx = lz.getContext('2d', { willReadFrequently: true }); } const l = FIN * h, z = T / l, x0 = x - l / 2, y0 = y - l / 2, a = Math.max(0, x0), b = Math.max(0, y0), c = Math.min(W, x0 + l), d = Math.min(H, y0 + l);
    lx.fillStyle = '#727272'; lx.fillRect(0, 0, T, T); lx.imageSmoothingQuality = 'high'; if (c > a && d > b) lx.drawImage(im, a, b, c - a, d - b, (a - x0) * z, (b - y0) * z, (c - a) * z, (d - b) * z);
    const p = lx.getImageData(0, 0, T, T).data, n = T * T, X = new Float32Array(3 * n); for (let i = 0, k = 0; i < n; i++, k += 4) { X[i] = p[k]; X[n + i] = p[k + 1]; X[2 * n + i] = p[k + 2]; } return { X, x0, y0, z };
  }
  // dónde está el cuerpo en la máscara: el trozo más grande. El alto va de la cabeza a los pies, y la cadera queda algo por debajo del medio
  function cuerpo(m, v) {
    const B = new Uint8Array(MS * MS), q = FM / MS; for (let y = 0; y < MS; y++) { const u = Math.min(FM - 1, Math.max(0, (y + .5) * q - .5)), j = Math.min(FM - 2, u | 0), f = u - j; for (let x = 0; x < MS; x++) { const w = Math.min(FM - 1, Math.max(0, (x + .5) * q - .5)), i = Math.min(FM - 2, w | 0), g = w - i, o = j * FM + i; if ((m[o] * (1 - g) + m[o + 1] * g) * (1 - f) + (m[o + FM] * (1 - g) + m[o + FM + 1] * g) * f > 0) B[y * MS + x] = 1; } }
    let me = null; const P = []; for (let s = 0; s < B.length; s++) { if (B[s] !== 1) continue; B[s] = 2; P.push(s); let n = 0, sx = 0, a = 1e9, b = -1; while (P.length) { const c = P.pop(), x = c % MS, y = (c - x) / MS; n++; sx += x; if (y < a) a = y; if (y > b) b = y; for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= MS || Y >= MS) continue; const k = Y * MS + X; if (B[k] === 1) { B[k] = 2; P.push(k); } } } if (!me || n > me.n) me = { n, x: sx / n, a, b }; }
    if (!me || me.n < 15) return null; const e = T / MS / v.z, y = v.y0 + me.a * e, h = (me.b + 1 - me.a) * e; return { x: v.x0 + (me.x + .5) * e, y: y + .53 * h, h };
  }
  // A la memoria solo van las fotos en que se le ve bien (lo que SAMURAI añade a SAM 2): así no aprende a quien se le pone delante.
  // una foto: e es lo que se sabe del atleta (dónde, cuánto mide y su memoria); con marca, se empieza con él desde ahí. Devuelve lo que se sabe después; lo de antes no se toca, para poder volver atrás
  async function paso(S, im, W, H, e, marca) {
    const v = recorta(im, W, H, e.x, e.y, e.h), ini = !!marca, mem = new Float32Array(N0 * 512 * NM), hay = new Float32Array(N0), orden = new Int32Array(N0), ap = new Float32Array(NA * 256), hayap = new Float32Array(NA); let pu, et;
    if (ini) { const p = (x, y) => [(x - v.x0) * v.z, (y - v.y0) * v.z]; pu = new Float32Array([...p(e.x - .24 * e.h, e.y - .56 * e.h), ...p(e.x + .24 * e.h, e.y + .5 * e.h), ...p(e.x, e.y - .2 * e.h)]); et = new Float32Array([2, 3, 1]); }
    else { pu = new Float32Array(2); et = new Float32Array([-1]); mem.set(e.c.r, 0); hay[0] = 1; orden[0] = 6; ap.set(e.c.p, 0); hayap[0] = 1; for (let q = 0; q < e.L.length && q < NA - 1; q++) { const u = e.L[e.L.length - 1 - q]; if (q < N0 - 1) { mem.set(u.r, (q + 1) * 512 * NM); hay[q + 1] = 1; orden[q + 1] = q; } ap.set(u.p, (q + 1) * 256); hayap[q + 1] = 1; } }
    const r = await S.paso({ foto: [v.X, [1, 3, T, T]], puntos: [pu, [1, pu.length / 2, 2]], etiq: [et, [1, et.length]], ini: [new Float32Array([ini ? 1 : 0]), []], mem: [mem, [N0, 512, NM]], hay: [hay, [N0]], orden: [orden, [N0]], ap: [ap, [NA, 256]], hayap: [hayap, [NA]] });
    const u = { r: r.recuerdo, p: r.apunta }, b = cuerpo(r.mascara, v), o = { c: ini ? u : e.c, L: ini ? [] : !b || r.nota[0] <= 0 || r.nota[1] < .5 || b.h < .55 * e.h ? e.L : [...e.L, u].slice(1 - NA).map((w, i, A) => i < A.length - (N0 - 1) && w.r ? { p: w.p } : w), x: e.x, y: e.y, h: e.h, sc: r.nota[0], b }; if (b) { o.x = b.x; o.y = b.y; if (b.h > .6 * e.h && b.h < 1.4 * e.h) o.h = e.h * .9 + b.h * .1 * 1.04; } return o;
  }
  // I: las fotos, por orden; A: [{ id, x, y, h (en la primera), e: lo que ya se sabía, si sigue donde estaba }]. Devuelve, de cada uno, por dónde va { i, x, y, h, sc } y lo que se sabe al final
  // guia(id, i): dónde cree el otro seguimiento que está; si se le pierde, la ventana se va allí a buscarlo
  async function sigue(S, foto, W, H, I, A, cada, guia) {
    const E = A.map(a => ({ id: a.id, e: a.e, R: [] })); for (let q = 0; q < I.length; q++) {
      const im = foto(I[q]), sol = await Promise.all(E.map((s, k) => { const a = A[k]; if (q && guia && !(s.e.sc > 0 && s.e.b)) { const g = guia(s.id, I[q]); if (g) s.e = { ...s.e, x: g.x, y: g.y }; } return s.e ? q || !a.e ? paso(S, im, W, H, s.e) : s.e : paso(S, im, W, H, { x: a.x, y: a.y, h: a.h }, 1); }));
      sol.forEach((e, k) => { const s = E[k]; s.e = e; if (e.b && e.sc > 0) s.R.push({ i: I[q], x: e.b.x, y: e.b.y, h: e.b.h, sc: e.sc }); }); if (cada && await cada(q, E) === false) return null;
    }
    return Object.fromEntries(E.map(s => [s.id, s]));
  }
  return { sigue, paso, cuerpo, recorta };
})();
if (typeof module !== 'undefined') module.exports = PSG;
