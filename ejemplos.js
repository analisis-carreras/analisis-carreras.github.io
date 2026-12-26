// Dos carreras de ejemplo, con datos inventados: sirven para ver un informe antes de medir nada. No cuentan para las medias ni salen en Atletas.
function EJEMPLOS() {
  const co = (v, d) => v.toFixed(d == null ? 2 : d).replace('.', ','), r2 = v => Math.round(v * 100) / 100, let_ = i => 'Atleta ' + 'ABCDEFGH'[i];
  // ---- 110 m vallas: reacción, salida, ritmo entre vallas, caída, final, calle, toques, pasos hasta la H1, contacto y vuelo de la valla
  const F0 = [.055, .02, .005, 0, .005, .015, .025, .04, .055], V = [
    [.138, 2.40, .985, .9, 1.33, 5, '0000000100', 7, .119, .322, .083, 'd'], [.151, 2.43, .99, 1, 1.35, 4, '0010000000', 7, .124, .331, .087, 'd'], [.146, 2.46, .995, .8, 1.34, 6, '0000000000', 8, .121, .326, .09, 'i'], [.163, 2.45, 1, 1.25, 1.37, 3, '0000020010', 7, .13, .342, .093, 'd'],
    [.142, 2.49, 1.005, 1.1, 1.38, 7, '1000001000', 8, .127, .336, .095, 'i'], [.157, 2.44, 1.01, 1.5, 1.41, 2, '0000300000', 7, .133, .351, .098, 'd'], [.149, 2.51, 1.02, 1.2, 1.4, 8, '0100000201', 8, .129, .347, .094, 'd'], [.168, 2.53, 1.03, 1.6, 1.44, 9, '0002000030', 8, .138, .36, .104, 'i']];
  const v110 = V.map((d, k) => {
    let t = d[0] + d[1]; const T = [r2(t)]; for (let i = 0; i < 9; i++) { t += d[2] + F0[i] * d[3] + [0, .004, .022, .05][+d[6][i]] + ((i * (k + 3) + k * 5) % 5 - 2) * .004; T.push(r2(t)); } T.push(r2(t + d[4])); const q = (k % 3 - 1) * .004, m = T[10];
    return { id: 'xejv' + k, n: let_(k), calle: String(d[5]), tr: co(d[0], 3), t: T, of: m, pb: r2(m - [.08, .12, .02, .09, .05, .14, .07, .1][k]), sb: r2(m + [.02, .04, -.01, .05, 0, .03, .06, .01][k]), ap: { s1: String(d[7]), sf: '6', tq: d[6], pa: d[11] === 'd' ? 'derecha' : 'izquierda', h1: '6', e1: co(d[8], 3), f1: co(d[9], 3), l1: co(d[10], 3), h2: '10', e2: co(d[8] + .006 + q, 3), f2: co(d[9] + .009 - q, 3), l2: co(d[10] + .007 + q, 3) } };
  });
  // ---- 400 m: cuánto más rápido o más lento que su media va en cada 50 m, y la longitud del paso
  const R4 = [1.115, .905, .925, .955, .985, 1.02, 1.055, 1.04], L4 = [1.86, 2.3, 2.3, 2.27, 2.23, 2.19, 2.12, 2.06], Q = [[51.84, 5, .2, 1], [52.13, 6, -.3, 1.02], [52.37, 4, .5, .98], [52.66, 7, 0, 1.01], [53.02, 3, .9, .97], [53.41, 8, -.6, 1.03], [53.75, 2, .4, .99], [54.38, 9, 1.2, .96]];
  const v400 = Q.map(([m, calle, e, l], k) => {
    const w = R4.map((x, i) => x + (i - 3.5) * .004 * e + ((i * (k + 2) + k * 3) % 5 - 2) * .003), s = w.reduce((a, b) => a + b, 0); let t = 0; const T = w.map(x => r2(t += x / s * m)); T[7] = m;
    return { id: 'xejc' + k, n: let_(k), calle: String(calle), t: T, of: m, pb: r2(m - [.31, .12, .44, .2, .05, .38, .27, .6][k]), sb: r2(m + [.06, .15, 0, .22, .1, .04, .31, .12][k]), p: L4.map((x, i) => co(50 / (x * l) + ((i + k) % 3 - 1) * .1, 1)) };
  });
  const c = { ej: 1, tipo: 'compe', tramo: 0, dia: '2026-07-04', compe: 'Mitin de ejemplo', ronda: 'Final', lugar: '', viento: '', med: 'Datos inventados', nivel: 'nac', cat: 'abs', cub: 2 };
  return [Object.assign({}, c, { id: 'ejemplo-400', prueba: '400 m', sx: 'M', P: [50, 100, 150, 200, 250, 300, 350, 400], filas: v400, tm: 2 }), Object.assign({}, c, { id: 'ejemplo-110v', prueba: '110 m vallas', sx: 'H', viento: '+0,4', P: TS.puntos({ prueba: '110 m vallas' }), filas: v110, tm: 1 })];
}
