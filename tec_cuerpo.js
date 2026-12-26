// Técnica · el cuerpo entero: se marcan los puntos una vez y salen todos los ángulos. La app puede ponerlos sola y quien entrena los corrige arrastrando.
// Los puntos los propone MediaPipe Tasks Vision 0.10.21, de Google (licencia Apache 2.0), con su modelo «pose landmarker full». Se baja una vez de esta misma
// web (carpeta cuerpo/) y trabaja dentro del aparato: ni el vídeo ni la foto salen de él, y esta versión no envía datos de uso.
const CUE = (() => {
  const T = () => ED.T(), q$ = s => ED.q$(s), b = (...x) => ED.b(...x), MB = 22;
  const deMo = m => m && m.f.find(f => f.k === 'cue') || null, aqui = () => deMo(ED.moAqui()), nP = f => f.p.length, otro = p => p === 'I' ? 'D' : 'I';

  // ---------- el detector ----------
  // el modelo son dos redes; se juntan en el paquete que espera la librería (un zip sin comprimir, con cada red alineada a 4 bytes)
  function paquete(R) {
    const te = new TextEncoder(), TA = new Uint32Array(256).map((_, n) => { for (let i = 0; i < 8; i++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n; }), P = [], C = []; let of = 0, tc = 0;
    for (const r of R) {
      const s = atob(r.b), d = new Uint8Array(s.length); let c = -1; for (let i = 0; i < s.length; i++) { d[i] = s.charCodeAt(i); c = TA[(c ^ d[i]) & 255] ^ (c >>> 8); } c = (c ^ -1) >>> 0;
      const n = te.encode(r.n), ex = (4 - (of + 30 + n.length) % 4) % 4, l = new Uint8Array(30 + n.length + ex), v = new DataView(l.buffer), e = new Uint8Array(46 + n.length), w = new DataView(e.buffer);
      v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint32(14, c, true); v.setUint32(18, d.length, true); v.setUint32(22, d.length, true); v.setUint16(26, n.length, true); v.setUint16(28, ex, true); l.set(n, 30);
      w.setUint32(0, 0x02014b50, true); w.setUint16(4, 20, true); w.setUint16(6, 20, true); w.setUint32(16, c, true); w.setUint32(20, d.length, true); w.setUint32(24, d.length, true); w.setUint16(28, n.length, true); w.setUint32(42, of, true); e.set(n, 46);
      P.push(l, d); C.push(e); of += l.length + d.length; tc += e.length;
    }
    const z = new Uint8Array(22), y = new DataView(z.buffer); y.setUint32(0, 0x06054b50, true); y.setUint16(8, R.length, true); y.setUint16(10, R.length, true); y.setUint32(12, tc, true); y.setUint32(16, of, true);
    const o = new Uint8Array(of + tc + 22); let i = 0; P.concat(C, [z]).forEach(x => { o.set(x, i); i += x.length; }); return o;
  }
  let det = null;
  const lista = () => !!(det && det.ya);
  function carga() {
    if (det) return det; const u = f => new URL('cuerpo/' + f, document.baseURI).href;
    const p = (async () => { const m = await import(u('vision.mjs')), r = await fetch(u('modelo.json')); if (!r.ok) throw new Error('red'); const j = await r.json();
      return m.PoseLandmarker.createFromOptions({ wasmLoaderPath: u('vision_wasm.js'), wasmBinaryPath: u('vision_wasm.wasm') }, { baseOptions: { modelAssetBuffer: paquete(j.redes), delegate: 'CPU' }, runningMode: 'IMAGE', numPoses: 3, minPoseDetectionConfidence: .3, minPosePresenceConfidence: .3 }); })();
    p.then(() => { p.ya = 1; metaPon({ tecCu: 1 }).catch(() => {}); }, () => { if (det === p) det = null; }); return det = p;
  }
  function suelta() { const d = det; det = null; if (d) d.then(L => L.close(), () => {}); }   // al cerrar el editor se devuelve la memoria

  const CAM = [0, 4, 5, 6, 1, 2, 3, 8, 7, 10, 9].concat([11, 13, 15, 17, 19, 21, 23, 25, 27, 29, 31].flatMap(a => [a + 1, a]));   // izquierda y derecha cambiadas
  const med = (a, c) => [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], dis = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1]), cadM = P => med(P[23], P[24]), pausa = () => new Promise(s => setTimeout(s, 0));
  // una mirada: el trozo B {x, y, l} de la imagen (o entera), del derecho o en espejo → los cuerpos que ve, en píxeles de la imagen
  function mirada(D, src, W, H, B, esp) {
    const w = B ? B.l : W, h = B ? B.l : H, x0 = B ? B.x - w / 2 : 0, y0 = B ? B.y - h / 2 : 0, g = Math.min(640, Math.max(384, Math.max(w, h))) / Math.max(w, h), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = Math.round(w * g); c.height = Math.round(h * g); x.fillStyle = '#777'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; if (esp) { x.translate(c.width, 0); x.scale(-1, 1); }
    x.drawImage(src, -x0 * g, -y0 * g, W * g, H * g); return D.detect(c).landmarks.map(P => { const Q = P.map(q => [(esp ? 1 - q.x : q.x) * w + x0, q.y * h + y0, q.visibility]); return esp ? CAM.map(i => Q[i]) : Q; });
  }
  // busca el cuerpo: varias miradas a la vez del mismo fotograma. Donde no coinciden, el punto queda por revisar
  async function busca(src, W, H, C) {   // C: {x, y, l}, el recuadro en píxeles, o null
    const D = await carga(), L = []; let c = C; const cerca = (V, z) => V.map(P => [dis(cadM(P), [c.x, c.y]), P]).filter(q => q[0] < z).sort((a, d) => a[0] - d[0]).map(q => q[1])[0] || null;
    if (c) { const P = cerca(mirada(D, src, W, H, { x: c.x, y: c.y, l: c.l * 1.5 }), c.l * .35); if (P) L.push(P); await pausa(); }
    if (!L.length) { const V = mirada(D, src, W, H, null), tam = P => { const y = P.slice(11, 33).map(q => q[1]); return Math.max(...y) - Math.min(...y); }; await pausa(); const P = c ? cerca(V, c.l * .35) : V.sort((a, d) => tam(d) - tam(a))[0]; if (P) { L.push(P); if (!c) { const Y = P.map(q => q[1]), X = P.map(q => q[0]), h = Math.max(Math.max(...Y) - Math.min(...Y), Math.max(...X) - Math.min(...X)); c = { x: cadM(P)[0], y: cadM(P)[1], l: h * 1.45 }; } } else if (!c) return null; }
    for (const [z, esp] of [[1.15, 0], [1.3, 1]]) { const P = cerca(mirada(D, src, W, H, { x: c.x, y: c.y, l: c.l * z }, esp), c.l * .35); if (P) L.push(P); await pausa(); }
    if (!L.length) return null; const K = [23, 24, 25, 26, 27, 28], R = L[0], A = L.map((P, i) => { if (!i) return P; const Q = CAM.map(j => P[j]), d = X => K.reduce((a, j) => a + dis(R[j], X[j]), 0); return d(Q) < d(P) * .7 ? Q : P; });
    const mi = V => { V = V.slice().sort((a, d) => a - d); const n = V.length; return n % 2 ? V[n >> 1] : (V[n / 2 - 1] + V[n / 2]) / 2; }, M = R.map((_, i) => [0, 1, 2].map(k => mi(A.map(P => P[i][k])))), t = dis(med(M[11], M[12]), cadM(M)) || 1;
    return { M, D: M.map((m, i) => A.length < 2 || m[2] < .3 || Math.max(...A.map(P => dis(P[i], m))) > t * .25) };
  }
  // del detector a los puntos de la app
  const DE = { lat: [[7, 8], [11, 12], [23, 24], 25, 27, 31, 26, 28, 32, 13, 15, 14, 16], fro: [[7, 8], 11, 12, 23, 24, 25, 27, 26, 28, 13, 15, 14, 16] };
  function hazCue(r, v, W, H) { const p = [], d = [], u = x => Math.min(1, Math.max(0, x)); DE[v].forEach((i, n) => { const q = Array.isArray(i) ? med(r.M[i[0]], r.M[i[1]]) : r.M[i], du = Array.isArray(i) ? r.D[i[0]] && r.D[i[1]] : r.D[i]; p.push([u(q[0] / W), u(q[1] / H)]); if (du && n) d.push(n); }); const f = { k: 'cue', v, c: 0, p, au: 1 }; if (d.length) f.d = d; return f; }
  const cambia = f => { TC.CU[f.v].PAR.forEach(([a, c]) => { if (f.p[a] && f.p[c]) [f.p[a], f.p[c]] = [f.p[c], f.p[a]]; if (f.d) f.d = f.d.map(i => i === a ? c : i === c ? a : i); }); };

  // ---------- izquierda y derecha, iguales en toda la secuencia: en cada foto se sabe qué pierna apoya o va delante ----------
  // → qué pie da el primer despegue (o bate la valla) según esa foto; '' si no se ve claro
  function pieSeg(A, k, id, f, L) {
    if (f.v !== 'lat') return ''; const h = A.v.h, w = A.v.w, sa = f.p, bajo = () => { const y = i => Math.max(sa[i][1], sa[i + 1][1]) * h, d = y(4) - y(7); return Math.abs(d) < L * .035 ? '' : d > 0 ? 'I' : 'D'; }, ante = i => { const d = (sa[i][0] - sa[i + 3][0]) * w * (A.dir || 1); return Math.abs(d) < L * .05 ? '' : d > 0 ? 'I' : 'D'; };
    let s, ig; if (k === 'kin') { const c = KIN.SQ.kin.L.find(z => z.id === id); if (c.i === 2) return ''; s = c.i === 1 ? ante(3) : c.i === 3 ? ante(4) : bajo(); ig = c.i === 1 || c.i === 3 ? c.j === 1 : c.par % 2 === 0; } else { const n = +id[1]; if (n === 5) return ''; s = n === 4 ? ante(4) : bajo(); ig = n === 2 || n === 3 || n === 8 || n === 9; } return !s ? '' : ig ? s : otro(s);
  }
  function voto(A, k) {   // lo que dice cada foto y lo que dice la mayoría
    const q = A.sq && A.sq[k]; if (!q) return { V: [], p: '' }; const L = q.s * Math.min(A.v.w, A.v.h), V = KIN.SQ[k].L.map(s => { const f = q.f[s.id] && deMo(KIN.moEn(A, q.f[s.id].t)); return f ? { f, p: pieSeg(A, k, s.id, f, L) } : null; }).filter(x => x && x.p), n = V.filter(x => x.p === 'I').length;
    return { V, p: V.length > 2 && Math.abs(n - V.length / 2) >= V.length * .1 ? n > V.length / 2 ? 'I' : 'D' : '' };
  }
  const pie = (A, k) => A.sq && A.sq[k] && A.sq[k].p || voto(A, k).p;
  function lados(A, k) {   // las fotos que no cuadran con las demás se dan la vuelta
    const { V, p: m } = voto(A, k), p = k === 'kin' && A.sq[k] && A.sq[k].p || m; let c = 0; if (p) V.forEach(x => { if (x.p !== p && x.f.au) { cambia(x.f); c++; } }); return c;
  }
  // hacia dónde mira: la punta del pie va por delante del tobillo. 0 si no se ve claro
  function cara(A, f) { if (!f || f.v !== 'lat') return 0; const w = A.v.w, h = A.v.h, p = f.p, t = Math.hypot((p[1][0] - p[2][0]) * w, (p[1][1] - p[2][1]) * h) || 1, x = i => (p[i + 1][0] - p[i][0]) * w / t, a = x(4), b = x(7); return Math.abs(a + b) < .2 || a * b < -.01 ? 0 : a + b > 0 ? 1 : -1; }
  function mira(A, f) { const c = cara(A, f); if (c && !A.dirM && c !== (A.dir || 1)) { A.dir = c; return 1; } return 0; }   // el sentido de la carrera, si no lo ha puesto quien entrena
  // dos cuerpos en el mismo gesto: ¿hace lo mismo la misma pierna (0) o la otra (1)? null si no se ve claro
  function cruce(A, f, B, g) {
    if (!f || !g || f.v !== 'lat' || g.v !== 'lat') return null; const N = (X, q) => { const w = X.v.w, h = X.v.h, p = q.p, t = Math.hypot((p[1][0] - p[2][0]) * w, (p[1][1] - p[2][1]) * h) || 1, d = cara(X, q) || X.dir || 1; return i => [(p[i][0] - p[2][0]) * w * d / t, (p[i][1] - p[2][1]) * h / t]; }, a = N(A, f), b = N(B, g), s = o => [[3, 6], [4, 7]].reduce((z, [i, j]) => z + dis(a(i), b(o ? j : i)) + dis(a(j), b(o ? i : j)), 0), x = s(0), y = s(1); return y < x * .8 ? 1 : x < y * .8 ? 0 : null;
  }
  const leyenda = (A, F) => { if (!F.length) return []; const v = F[0].v, V = TC.verC(A, v), L = TC.CU[v].A.filter(a => !a[4] && V.includes(a[0])).map(a => [a[5] == null ? F[0].c : a[5], a[1]]); return TC.CU[v].A.some(a => a[4] && V.includes(a[0])) ? L.concat([[3, 'Izquierda'], [5, 'Derecha']]) : L; };
  // la pierna que apoya en una vista lateral (o la que está más cerca del suelo); '' si no se ve claro
  function apoyo(A, f) { if (!f || f.v !== 'lat') return ''; const y = i => Math.max(f.p[i][1], f.p[i + 1][1]) * A.v.h, t = Math.hypot((f.p[1][0] - f.p[2][0]) * A.v.w, (f.p[1][1] - f.p[2][1]) * A.v.h), d = y(4) - y(7); return Math.abs(d) < t * .15 ? '' : d > 0 ? 'I' : 'D'; }

  // ---------- poner los puntos solos ----------
  const errT = e => /red|fetch|import|load|network/i.test(String(e && e.message || e)) ? 'La primera vez hace falta conexión para bajar el detector. Prueba otra vez, o marca tú los puntos.' : 'En este aparato no puedo ponerlos solos. Márcalos tú: son trece toques.';
  const cartel = t => { const k = q$('.te-car'); if (!k) return; k.hidden = !t; k.classList.toggle('lig', !!t); if (t) k.innerHTML = '<b>' + t + '</b>' + (lista() || R.meta.tecCu ? '' : '<small>La primera vez baja ' + MB + ' MB y tarda un poco. El vídeo no sale de tu aparato.</small>'); };
  function mete(m, f) { m.f = m.f.filter(x => x.k !== 'cue'); m.f.unshift(f); }
  const deFoto = (r, a, b) => { if (r) r.M = r.M.map(m => [m[0] * a, m[1] * b].concat(m.slice(2))); return r; };   // de la foto guardada a los píxeles del vídeo
  async function solo() {   // en el fotograma que se ve
    const S = T(), L = S.L, A = S.A, W = L.w, H = L.h; if (S.ocu) return; S.ocu = 1; L.pausa(); cartel('Buscando el cuerpo…');
    try {
      await L.va(L.i); const kin = S.pant === 'kin'; let c = null; if (kin) { const q = A.sq[S.k.k], p = KIN.pos(A, q, L.t()); c = { x: p.x * W, y: p.y * H, l: q.s * Math.min(W, H) }; } else if (S.vw.z > 1.3) c = { x: S.E.cx * W, y: S.E.cy * H, l: Math.min(W, H) / S.vw.z * 1.1 };
      const src = kin && await KIN.img(A, S.k.k, S.k.i) || L.v, r = src === L.v ? await busca(src, W, H, c) : deFoto(await busca(src, src.naturalWidth, src.naturalHeight, c && { x: c.x * src.naturalWidth / W, y: c.y * src.naturalHeight / H, l: c.l * src.naturalWidth / W }), W / src.naturalWidth, H / src.naturalHeight); if (T() !== S) return; if (!r) { ED.dice('No encuentro el cuerpo en este fotograma. Márcalo tú.', 5000); return; } const f = hazCue(r, TC.viC(A.vis), W, H); ED.antes(); mira(A, f); mete(ED.momento(true), f); if (kin) lados(A, S.k.k); S.sel = kin ? null : f; S.her = null; S.pend = null; ED.toca();
      const n = (f.d || []).length; ED.dice(n ? 'Repasa los puntos con «?» y arrastra los que no estén en su sitio.' : 'Puestos. Arrastra el que no esté en su sitio.', 4500);
    } catch (e) { if (T() === S) ED.dice(errT(e), 6000); } finally { if (T() === S) { S.ocu = 0; cartel(''); ED.tip(); ED.pinta(); } }
  }
  async function todas() {   // en todas las fotos de la secuencia que aún no lo tienen
    const S = T(), A = S.A, k = S.k.k, q = A.sq[k], V = KIN.SQ[k].L.filter(s => q.f[s.id] && !q.f[s.id].o && !deMo(KIN.moEn(A, q.f[s.id].t))); if (S.ocu || !V.length) return; S.ocu = 1; let hay = 0, ca = 0; const no = [], u0 = S.un.length; cartel('Preparando…');
    try {
      await carga(); if (T() !== S) return; ED.antes();
      for (let i = 0; i < V.length; i++) { cartel('Foto ' + (i + 1) + ' de ' + V.length + '…'); await pausa(); const t = q.f[V[i].id].t; let src = await KIN.img(A, k, V[i].id); if (!src) { await S.L.va(S.L.cerca(t)); src = S.L.v; } if (T() !== S) return; const W = src.naturalWidth || src.videoWidth, H = src.naturalHeight || src.videoHeight, p = KIN.pos(A, q, t), r = await busca(src, W, H, { x: p.x * W, y: p.y * H, l: q.s * Math.min(W, H) }); if (T() !== S) return; if (!r) { no.push(V[i]); continue; } let m = KIN.moEn(A, t); if (!m) A.mo.push(m = momF(t)); const f = hazCue(r, TC.viC(A.vis), W, H); mete(m, f); ca += cara(A, f); hay++; }
      if (!hay) { S.un.length = u0; ED.dice('No encuentro el cuerpo en estas fotos. Márcalo tú.', 5000); return; } if (!A.dirM && ca && Math.sign(ca) !== (A.dir || 1)) A.dir = Math.sign(ca); lados(A, k); ED.toca(); const du = KIN.SQ[k].L.filter(s => q.f[s.id] && (deMo(KIN.moEn(A, q.f[s.id].t)) || {}).d).length;
      ED.dice('Puestos en ' + (no.length ? hay + ' de ' + V.length + ' fotos. Falta «' + no.map(s => s.nom).join('», «') + '»: márcala tú.' : corre(hay, 'foto', 'fotos') + '.') + (du ? ' Repasa las que tienen «?».' : ''), 6500);
    } catch (e) { if (T() === S) ED.dice(errT(e), 6000); } finally { if (T() === S) { S.ocu = 0; cartel(''); if (S.k && S.k.tab === 'med') KIN.elige(S.k.i); else ED.pinta(); } }
  }
  const momF = t => ({ id: Math.random().toString(36).slice(2, 8), t, nom: '', tx: '', s: 3, f: [], fo: 1 });   // fo: solo guarda lo medido en una foto; no es una parada del vídeo

  // ---------- lo que se ve en los mandos ----------
  function valores(f, A) { const L = TC.abre(f, A, 1), V = TC.verC(A, f.v); return '<div class="tu-v" role="group" aria-label="Ángulos. Toca los que quieras ver en la foto">' + TC.CU[f.v].T.filter(([k]) => L.some(g => g.cu === k)).map(([k, t]) => { const M = L.filter(g => g.cu === k).map(g => { const m = TC.mide(g, A); return { x: m.tx, l: m.lado, c: g.c }; }); return '<button type="button" data-t="uV|' + k + '" aria-pressed="' + V.includes(k) + '"><span>' + t + '</span><b>' + (M.length > 1 ? M.map(m => '<i style="color:' + TC.COL[m.c] + '">' + m.x + '</i>').join(' ') : '<i style="color:' + TC.COL[M[0].c] + '">' + M[0].x + '</i>') + '</b></button>'; }).join('') + '</div>'; }
  // el cuerpo de este fotograma: valores, qué se ve y arreglos
  function cuerpo(f) {
    const A = T().A, n = (f.d || []).length, brz = f.p.length < 10; return (n ? '<div class="tk-no"><div><b class="tu-r">' + corre(n, 'punto por revisar', 'puntos por revisar') + '</b><small>' + (n > 1 ? 'Tienen «?». Arrástralos' : 'Tiene un «?». Arrástralo') + ' a su sitio</small></div>' + b('uOk', 'Están bien', 'sec') + '</div>' : '') + valores(f, A) + '<p class="te-m">Izquierda en azul, derecha en naranja. Toca un ángulo para verlo u ocultarlo en ' + (T().pant === 'kin' ? 'todas las fotos' : 'la imagen') + '.</p><div class="te-fi">' + b('uC', 'Cambiar izq. y der.', 'sec') + (brz ? b('uBr', 'Añadir los brazos', 'sec') : '') + b('uX', ico(IT.pap) + 'Quitar', 'sec') + '</div>';
  }
  // mientras se marcan los puntos a mano
  function marcando() { const S = T(), f = S.pend, n = f ? f.p.length : 0, P = TC.CU[TC.viC(S.A.vis)].P; return '<p class="te-l">Punto ' + (n + 1) + ' de ' + P.length + '</p><p class="tk-t">Toca <b>' + P[n] + '</b>. Si mantienes el dedo sale la lupa.</p><div class="te-fi">' + (n >= 9 ? b('uFin', 'Acabar sin los brazos', 'pri') : '') + (n ? b('uAt', 'Quitar el último', 'sec') : '') + b('uNo', 'Cancelar', 'sec') + '</div>'; }
  const poner = n => '<div class="te-fi">' + b('uA', 'Poner los puntos solos', 'pri') + (n > 1 ? b('uT', n === KIN.nF(T().A, T().k.k) ? 'En las ' + n + ' fotos' : 'En las ' + n + ' que faltan', 'pri') : '') + b('uM', 'Marcarlos yo', 'sec') + '</div>';
  // en la pestaña Dibujar del editor
  function enEd() { const S = T(), f = aqui(); return '<button type="button" class="te-op tu-op" data-t="' + (f ? 'uSel' : 'uH') + '">' + ico(IT.cue) + '<span><b>Cuerpo entero</b><small>' + (f ? 'Ver sus ángulos y corregir los puntos' : 'Todos los ángulos de golpe, y los puntos se ponen solos') + '</small></span></button>'; }
  // en la pestaña Medir de las fotos
  function enFoto(sin) {
    const S = T(), f = aqui(); if (S.her === 'cue') return marcando(); let o = ''; if (S.sel && S.sel.k !== 'cue') return ED.panSel(); if (!S.her) o = f ? cuerpo(f) : '<p class="te-l">Los ángulos del cuerpo, de golpe</p>' + poner(sin);
    return o + (S.her ? '' : '<p class="te-l">Anotar en la foto</p>') + (TC.PRE[S.her] ? ED.pil(TC.PRE[S.her].map(p => [p[0], p[0] || 'Otro']), 'sub', S.sub) : '') + ED.herr() + ED.colores();
  }
  const tip = () => { const S = T(), P = TC.CU[TC.viC(S.A.vis)].P, n = S.pend ? S.pend.p.length : 0; return 'Toca ' + P[Math.min(n, P.length - 1)]; };
  const nuevo = () => ({ k: 'cue', v: TC.viC(T().A.vis), c: 0, p: [] });

  async function clic(a, g) {
    const S = T(), A = S.A, f = aqui(); if (S.ocu) return; if (a === 'uA') { ED.hoja(null); return solo(); } if (a === 'uT') return todas();
    if (a === 'uH') return ED.hoja('<h2>Cuerpo entero</h2><p class="te-m">Se marcan los puntos del cuerpo en este fotograma y salen todos los ángulos: tronco, muslos, rodillas, caderas, tibias, tobillos y codos. Los pone la app y tú los repasas, sobre todo pies y brazos; o los marcas tú.</p>' + b('uA', 'Poner los puntos solos', 'pri') + b('uM', 'Marcarlos yo', 'sec') + '<p class="te-m">Si hay más gente en la imagen, acerca antes con dos dedos a tu atleta. ' + (A.vis === 'lat' ? '' : 'Está puesto como vista de ' + (A.vis === 'fro' ? 'frente' : 'espaldas') + ': si es lateral, cámbialo tocando el título.') + '</p>');
    if (a === 'uM') { ED.hoja(null); S.L.pausa(); S.sel = null; S.her = 'cue'; S.pend = null; ED.tip(); return ED.pinta(); } if (a === 'uNo') { S.her = null; S.pend = null; ED.tip(); return ED.pinta(); } if (a === 'uAt') { if (S.pend) { S.pend.p.pop(); if (!S.pend.p.length) S.pend = null; } ED.tip(); return ED.pinta(); }
    if (a === 'uFin') { const p = S.pend; if (!p || p.p.length < 9) return; p.p.length = 9; S.pend = null; return ED.acaba(p); } if (a === 'uSel') { S.sel = f; return ED.pinta(); }
    if (a === 'uV') { const v = f ? f.v : TC.viC(A.vis), V = TC.verC(A, v).slice(), i = V.indexOf(g); ED.antes(); if (i < 0) V.push(g); else V.splice(i, 1); A.cu = Object.assign({}, A.cu, { [v]: V }); ED.toca(); return ED.pinta(); }
    if (!f) return; if (a === 'uC' && !g && S.pant === 'kin') { const n = KIN.fotosCon(A, S.k.k).length; if (n > 1) return ED.hoja('<h2>Cambiar izquierda y derecha</h2><p class="te-m">De lado es fácil confundir una pierna con la otra.</p>' + b('uC|1', 'Solo en esta foto', 'pri') + b('uC|t', 'En las ' + n + ' fotos medidas', 'sec')); }
    ED.antes(); if (a === 'uOk') { delete f.d; delete f.au; } else if (a === 'uC') { (g === 't' ? KIN.fotosCon(A, S.k.k) : [f]).forEach(x => { cambia(x); delete x.au; }); ED.hoja(null); } else if (a === 'uX') { const m = ED.moAqui(); m.f = m.f.filter(x => x !== f); S.sel = null; }
    else if (a === 'uBr') { S.un.pop(); S.sel = null; S.her = 'cue'; S.pend = Object.assign({}, f, { p: f.p.slice(0, 9) }); ED.tip(); return ED.pinta(); } ED.toca(); return ED.pinta();
  }
  // al arrastrar un punto deja de estar en duda
  const movido = (f, i) => { if (f.d) { f.d = f.d.filter(j => j !== i); if (!f.d.length) delete f.d; } };
  // lo que llega en una copia
  function sana(f, p) { if ((f.v !== 'lat' && f.v !== 'fro') || (p.length !== 9 && p.length !== 13)) return null; const g = { k: 'cue', v: f.v, c: Math.round(nuS(f.c, 0, 5) || 0), p }, d = Array.isArray(f.d) ? [...new Set(f.d.filter(i => Number.isInteger(i) && i >= 0 && i < p.length))] : []; if (d.length) g.d = d; if (f.au) g.au = 1; return g; }
  const sanaV = c => { if (!c || typeof c !== 'object') return null; const o = {}; ['lat', 'fro'].forEach(v => { if (Array.isArray(c[v])) o[v] = TC.CU[v].T.map(t => t[0]).filter(k => c[v].includes(k)); }); return Object.keys(o).length ? o : null; };
  return { carga, suelta, busca, mirada, hazCue, cambia, lados, pie, apoyo, cara, mira, cruce, leyenda, pieSeg, solo, todas, enEd, enFoto, cuerpo, marcando, tip, nuevo, clic, movido, sana, sanaV, deMo, aqui, mete, momF, paquete, valores, errT, cartel };
})();
