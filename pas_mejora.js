// Pasos con vídeo · la memoria del contador: guarda lo contado y lo corregido (números, sin fotos ni nombres) y se examina con ello.
// Un ajuste nuevo solo sustituye al anterior si acierta más en las carreras que quien entrena ya ha revisado o contado a mano.
const PMJ = (() => {
  const AL = almacenV('ac-pasos'), lee = async id => { const m = (await AL.lista()).find(x => x.id === id); if (!m) return null; const d = await AL.lee(id); return d ? { t: m.t, d } : null; }, pon = (id, d) => AL.pon({ id, t: Date.now(), V: PM.V }, d), quita = id => AL.quita(id);
  // las muestras de cada atleta, apretadas: 8 números por foto y la silueta en 144 bytes
  const mete = M => Object.fromEntries(Object.entries(M).map(([id, L]) => { const n = L.length, t = new Float64Array(n), a = new Float32Array(n * 11), d = new Uint8Array(n * 144); L.forEach((m, i) => { t[i] = m.t; a.set([0, m.i, m.x ? 1 : 0, ...(m.s || [0, 0, 0, 0]), m.w, ...m.e], i * 11); if (m.d) d.set(m.d, i * 144); else d[i * 144] = 255; }); return [id, { t, a, d }]; }));
  const saca = O => Object.fromEntries(Object.entries(O).map(([id, { t, a, d }]) => { const L = []; for (let i = 0; i < a.length / 11; i++) { const q = a.subarray(i * 11, i * 11 + 11), z = d.subarray(i * 144, i * 144 + 144); L.push({ t: t[i], i: q[1], x: q[2], s: [q[3], q[4], q[5], q[6]], w: q[7], d: z[0] === 255 && !z.some((v, k) => k && v) ? null : Array.from(z), e: [q[8], q[9], q[10]] }); } return [id, L]; }));

  // lo que se sabe seguro de cada atleta: los pasos contados a mano o, si no, los apoyos que se han revisado
  function verdad(o, id) { const T = o.T[id], m = (o.man || {})[id]; if (m && m.some(x => x != null)) { let s = 0; return m.map(x => { if (x == null || s == null) { s = null; return null; } return s += x; }); } return ((o.ed || {})[id] || (o.ok || {})[id]) && o.A[id] ? T.map(t => t == null ? null : PM.cuenta(o.A[id], t)) : null; }
  const parc = C0 => C0.map(x => PM.redon(x, .25)).map((x, i, C) => { const y = i ? C[i - 1] : 0; return x == null || y == null ? null : x - y; });
  async function carreras() { const L = (await AL.lista()).filter(m => !m.id.includes('|')).sort((a, z) => z.t - a.t).slice(0, 8), R = []; for (const m of L) { const o = await AL.lee(m.id); if (!o || !o.M) continue; const Q = Object.keys(o.M).map(id => ({ id, v: verdad(o, id) })).filter(q => q.v); if (Q.length) R.push({ id: m.id, o, Q }); } return R; }
  // el examen: cuenta otra vez cada carrera con los ajustes C y lo compara con lo que se sabe seguro
  async function examina(R, C, OB, sigue) {
    const E = R.map(() => []), P = []; R.forEach((r, k) => r.Q.forEach(q => P.push([k, r, q]))); let n = 0; const uno = async ob => { while (n < P.length && sigue()) { const [k, r, q] = P[n++], M = (r.M = r.M || saca(r.o.M))[q.id], tr = (r.o.tras || {})[q.id] || undefined; let A; if (ob) A = (await ob.di({ k: 'cuenta', motor: new URL('pas_motor.js', document.baseURI).href, C, M, tras: tr })).A.map(t => ({ t })); else { await new Promise(s => setTimeout(s, 30)); PM.ajusta(C); try { A = PM.todo(M, tr).A; } finally { PM.ajusta(act); } } const a = parc(r.o.T[q.id].map(t => t == null ? null : PM.cuenta(A, t))), v = parc(q.v); a.forEach((x, j) => { if (v[j] != null) E[k].push(x == null ? 1.5 : Math.min(1.5, Math.abs(x - v[j]))); }); } };
    await Promise.all(OB.length ? OB.map(uno) : [uno(null)]); const T = E.flat(); return { por: E.map(e => ({ n: e.length, c: e.filter(x => x < .26).length, s: e.reduce((a, x) => a + x, 0) })), n: T.length, c: T.filter(x => x < .26).length, s: T.reduce((a, x) => a + x, 0) / Math.max(1, T.length) };
  }
  let act = null; const arranca = () => { const c = R.meta.pasC; act = c && c.V === PM.V ? c.C : null; PM.ajusta(act); };
  // variantes cercanas a los números de ahora
  function variantes(C) { const B = Object.assign({}, PM.BASE, C), L = []; [['MU', .6, 1.6], ['SIL', .75, 1.3], ['CLA', .88, 1.13], ['TOPE', .6, 1.7], ['PRI', .93, 1.07], ['FI1', .6, 1.6]].forEach(([k, a, z]) => L.push({ ...B, [k]: B[k] * a }, { ...B, [k]: B[k] * z })); [-.05, .05].forEach(d => L.push({ ...B, MAX: B.MAX.map(x => x + d), ACE: B.ACE.map(x => x + d) })); return L; }
  let anda = null; const MIN = 3;
  async function repasa(dice) {   // después de guardar: si hay bastantes carreras revisadas, prueba variantes y se queda con la que acierta más en todas
    if (anda) return anda; return anda = (async () => {
      const L = await carreras(), OB = []; if (L.length < 1) { await metaPon({ pasE: null }); return null; } dice = dice || (() => {}); try { for (let i = 0; i < Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 2)); i++) { const w = await PMO.obrero(); OB.push({ w, di: PMO.habla(w) }); } } catch (e) { OB.length = 0; }
      const si = () => true; try {
        let C = act, E; try { E = await examina(L, C, OB, si); } catch (e) { OB.forEach(o => o.w.terminate()); OB.length = 0; E = await examina(L, C, OB, si); } const base = act ? await examina(L, null, OB, si) : E, antes = E; if (base.c > E.c || base.c === E.c && base.s <= E.s) { C = null; E = base; }
        if (L.length >= MIN) { const V = variantes(C); for (let i = 0; i < V.length; i++) { dice((i + 1) / V.length); const N = await examina(L, V[i], OB, si), peor = N.por.some((q, k) => q.c < E.por[k].c); if (N.s <= E.s && N.c >= E.c + Math.max(1, Math.round(E.n * .02)) && !peor) { E = N; C = V[i]; } } }
        const cam = JSON.stringify(C) !== JSON.stringify(act); act = C; PM.ajusta(C); const x = { t: Date.now(), n: L.length, a: L.reduce((s, r) => s + r.Q.length, 0), p: E.n, c: E.c, antes: antes.c, V: PM.V }; await metaPon({ pasC: C ? { V: PM.V, C, t: Date.now() } : null, pasE: x }); return Object.assign({ cam }, x);
      } finally { OB.forEach(o => o.w.terminate()); }
    })().finally(() => { anda = null; });
  }
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
  async function fuera() { const L = await carreras(); return JSON.stringify({ tipo: 'pasos', app: VERSION, V: PM.V, carreras: L.map(({ o, Q }) => ({ fps: (o.info || {}).fps, mod: (o.info || {}).mod, at: Q.map(({ id }) => ({ T: o.T[id], man: (o.man || {})[id] || null, A: o.A[id] && o.A[id].map(a => [Math.round(a.t * 1000), a.p]), A0: (o.A0 || {})[id] && o.A0[id].map(a => Math.round(a.t * 1000)), tras: (o.tras || {})[id] || '', ok: (o.ok || {})[id] || (o.ed || {})[id] ? 1 : 0, t: b64(new Uint8Array(o.M[id].t.buffer.slice(o.M[id].t.byteOffset, o.M[id].t.byteOffset + o.M[id].t.byteLength))), a: b64(new Uint8Array(o.M[id].a.buffer.slice(o.M[id].a.byteOffset, o.M[id].a.byteOffset + o.M[id].a.byteLength))), d: b64(o.M[id].d) })) })) }); }
  function tarjeta() {   // en «Yo»
    const e = R.meta.pasE, c = R.meta.pasC; if (!e) return ''; const pc = x => Math.round(x / e.p * 100) + ' %';
    return '<div class="card"><h2>El contador de pasos</h2><p>Con ' + corre(e.n, 'carrera revisada', 'carreras revisadas') + ', acierta a un cuarto de paso o menos en el <b>' + pc(e.c) + '</b> de los parciales sin que lo toques.</p><p class="mut">' + (c && c.V === PM.V ? 'Se ha ajustado con tus correcciones' + (e.c > e.antes ? ': antes, el ' + pc(e.antes) : '') + '.' : e.n < MIN ? 'Con ' + MIN + ' carreras revisadas empieza a ajustarse a tu manera de contar.' : 'De momento, los ajustes de fábrica son los que más aciertan.') + ' Un cambio solo se queda si acierta más.</p><div class="fila"><button class="btn sec peq" data-act="pasEx"' + (anda ? ' disabled' : '') + '>' + (anda ? 'Examinando…' : 'Examinar ahora') + '</button><button class="btn sec peq" data-act="pasFu">Bajar los datos para mejorarlo</button></div><p class="mut">Ese archivo lleva números de las piernas y tus correcciones, sin nombres ni fotos.</p></div>';
  }
  async function borra() { act = null; PM.ajusta(null); await AL.borra(); }
  return { lee, pon, quita, mete, saca, repasa, arranca, fuera, tarjeta, borra, examina, carreras, verdad };
})();
