// Técnica · secuencias de fotos: el kinograma (carrera) y el paso de valla. Se eligen los fotogramas uno a uno, guiado, y sale una lámina o las fotos sueltas.
// Kinograma: las cinco posiciones de ALTIS (McMillan y Pfaff, «The ALTIS Kinogram Method», 2018), con palabras propias y sin sus fotos.
// En el análisis: A.sq = { kin|val: { f: {casilla: {t, n}}, c: [{t, x, y}] (toques en la cadera), y (altura común), s (lado del recuadro, sobre el lado corto), p (pie del primer despegue), mv (la cámara se mueve) } }
// Las fotos, enteras y limpias, en VT con q 'k' y la clave k + secuencia + casilla; ft es el instante: si no coincide, se vuelve a sacar.
const KIN = (() => {
  const PK = [
    ['Despegue', 'toe-off', 'El último fotograma con el pie en el suelo.', 'Unos 90° entre los muslos, la rodilla de apoyo sin estirar del todo y la punta del pie libre debajo de su rodilla. La espinilla de delante, casi paralela al muslo de atrás.'],
    ['Máxima altura', 'MVP', 'El punto más alto del vuelo, con los dos pies paralelos al suelo.', 'Unos 90° entre los muslos, la rodilla de delante a más de 110° y una línea recta de la rodilla de atrás a los hombros.'],
    ['Zarpazo', 'strike', 'La rodilla de atrás queda justo debajo de la cadera y la pierna de delante acaba de estirarse.', 'De 20° a 40° entre los muslos.'],
    ['Toque', 'touch-down', 'El primer fotograma en que el pie toca el suelo.', 'Las rodillas juntas, la espinilla casi vertical y el talón debajo de la rodilla. Si la rodilla libre queda muy atrás, suele venir de empujar de más.'],
    ['Apoyo completo', 'full support', 'El pie de apoyo, justo debajo de la cadera.', 'La pierna libre dibuja un 4, con el muslo a unos 45° de la vertical. El tobillo cede más que la rodilla y la cadera, y parecido en las dos piernas.']
  ], PV = [
    ['Penúltimo apoyo', 'El penúltimo pie en el suelo antes de la valla, con la cadera encima.', 'La altura de la cadera, dónde cae el pie respecto a ella y si mantiene la velocidad.'],
    ['Entra a batir', 'El primer fotograma en que pisa el pie de batida.', 'La distancia a la valla, la inclinación de la espinilla, la altura de la cadera y si frena.'],
    ['Final del impulso', 'El último fotograma con el pie de batida en el suelo.', 'Hacia dónde empuja, la separación de los muslos, cuánto extiende la pierna de batida y el brazo contrario.'],
    ['Ataque', 'La pierna de ataque pasa sobre la valla.', 'Cuánto estira la rodilla, la altura del pie, la inclinación del tronco y dónde va la otra pierna.'],
    ['Cadera sobre la valla', 'La cadera pasa por encima de la valla.', 'El giro de la cadera, la rodilla de la pierna de batida, los hombros frente a la cadera, los brazos y cuánto se eleva.'],
    ['Bajada', 'La pierna de ataque baja a buscar el suelo.', 'El pie respecto a la cadera, cómo adelanta la otra rodilla y si recupera el tronco.'],
    ['Caída', 'El primer fotograma en que toca el suelo tras la valla.', 'La distancia desde la valla, la cadera alta y estable, y cuánto ceden la rodilla y el tobillo.'],
    ['Primer paso', 'El primer fotograma en que pisa el paso siguiente.', 'La longitud del paso y si recupera la velocidad y el ritmo.']
  ];
  const SQ = {
    kin: { nom: 'Kinograma', L: [0, 1].flatMap(j => PK.map((p, i) => ({ id: 'ab'[j] + (i + 1), n: j * 5 + i + 1, j, i, nom: p[0], en: p[1], bus: p[2], mir: p[3] }))) },
    val: { nom: 'Paso de valla', L: PV.map((p, i) => ({ id: 'v' + (i + 1), n: i + 1, j: 0, i, nom: p[0], en: '', bus: p[1], mir: p[2] })) }
  }, KS = Object.keys(SQ), otroP = p => p === 'I' ? 'D' : p === 'D' ? 'I' : '';
  const sec = (A, k) => A.sq && A.sq[k], nF = (A, k) => { const q = sec(A, k); return q ? SQ[k].L.filter(s => q.f[s.id]).length : 0; }, hay = A => KS.some(k => nF(A, k)), cla = (k, id) => 'k' + k + id;
  const nMin = (A, k) => { const q = sec(A, k); return SQ[k].L.filter(s => q.f[s.id]); }, lado = (A, q) => q.s * Math.min(A.v.w, A.v.h), opc = () => Object.assign({ fmt: 'h', nom: 1, ang: 1, ats: 0, cmp: 1 }, R.meta.tecK || {});
  const pieDe = (q, s) => q.p && s.id[0] !== 'v' && s.i !== 1 && s.i !== 2 ? (s.j === (s.i > 2 ? 1 : 0) ? q.p : otroP(q.p)) : '', nomS = (q, s) => s.nom + (pieDe(q, s) ? ' ' + PIEDER(pieDe(q, s)) : '');
  const pasoT = (q, j) => { const p = j ? otroP(q.p) : q.p; return 'Paso ' + (j + 1) + (p ? ': sale de la ' + (p === 'I' ? 'izquierda' : 'derecha') : ''); };

  // ---------- el centro del recuadro: los toques en la cadera y, entre ellos, a velocidad constante ----------
  function pos(A, q, t) {   // dentro de la imagen siempre que se pueda: en vertical igual para todas; a lo ancho se corre un poco, no más de un octavo del lado
    const C = q.c || [], y0 = q.y == null ? .5 : q.y, de = (a, b) => { const r = (t - a.t) / (b.t - a.t || 1); return { x: a.x + (b.x - a.x) * r, y: a.y + (b.y - a.y) * r }; }; let p, i = C.findIndex(c => c.t >= t - 1e-7);
    if (C.length < 2) p = C[0] || { x: .5, y: y0 }; else if (i > 0) p = de(C[i - 1], C[i]); else { const b = i < 0 ? C[C.length - 1] : C[0], w = (C[C.length - 1].x - C[0].x) / (C[C.length - 1].t - C[0].t || 1); p = { x: b.x + w * (t - b.t), y: i < 0 ? b.y : C[0].y }; }
    const l = lado(A, q), cw = l / 2 / A.v.w, ch = l / 2 / A.v.h, y = q.mv ? p.y : y0, m = cw / 4, x = Math.min(1.1, Math.max(-.1, p.x)), xd = cw > .5 ? x : Math.min(1 - cw, Math.max(cw, x));
    return { x: x + Math.min(m, Math.max(-m, xd - x)), y: ch > .5 ? .5 : Math.min(1 - ch, Math.max(ch, y)) };
  }
  // recorta la foto en el cuadrado X, Y, L del lienzo, con los dibujos que haya en ese mismo fotograma
  function recorta(x, X, Y, L, src, A, q, t, ang) {
    const w = A.v.w, h = A.v.h, l = lado(A, q), p = pos(A, q, t), g = L / l, sx = p.x * w - l / 2, sy = p.y * h - l / 2, a0 = Math.max(0, sx), b0 = Math.max(0, sy), a1 = Math.min(w, sx + l), b1 = Math.min(h, sy + l), r = (src.naturalWidth || src.videoWidth || src.width) / w;
    x.save(); x.beginPath(); x.rect(X, Y, L, L); x.clip(); x.fillStyle = '#060b18'; x.fillRect(X, Y, L, L); if (a1 > a0 && b1 > b0) x.drawImage(src, a0 * r, b0 * r, (a1 - a0) * r, (b1 - b0) * r, X + (a0 - sx) * g, Y + (b0 - sy) * g, (a1 - a0) * g, (b1 - b0) * g);
    if (ang) { const m = moEn(A, t); if (m && m.f.length) TC.formas(x, ang === 2 ? m.f.filter(f => f.k === 'cue') : m.f, z => [X + (z[0] * w - sx) * g, Y + (z[1] * h - sy) * g], L / 330, A, { x: X, y: Y, w: L, h: L }, ang === 2 ? { fino: 1 } : { corto: 1 }); } x.restore();
  }
  const moEn = (A, t) => { const d = .5 * (A.v.dur || 0) / (A.v.N || 1) || .002; return A.mo.find(m => Math.abs(m.t - t) < Math.min(d, .017)); };
  async function img(A, k, id) { const m = tbDe(A.id, cla(k, id)), f = sec(A, k).f[id]; if (!m || !f || m.ft !== f.t) return null; try { const b = await VT.lee(m.id); return b ? await imgDe(b) : null; } catch (e) { return null; } }
  let letr = null; const letras = () => letr || (letr = Promise.race([Promise.all(['700 40px BarlowC', '600 20px Barlow', '700 20px Barlow'].map(f => document.fonts.load(f))), new Promise(s => setTimeout(s, 2500))]).catch(() => {}));
  async function marca() { const c = infCfg(); let logo = null; if (c.logo && c.logo.d) try { logo = new Image(); await new Promise((s, n) => { logo.onload = s; logo.onerror = n; logo.src = c.logo.d; }); } catch (e) { logo = null; } return { firma: (c.firma || '').trim(), logo }; }
  const aBlob = (c, q) => new Promise(s => c.toBlob(s, 'image/jpeg', q || .9)), lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };

  // ---------- los tiempos que salen de contar fotogramas entre fotos ----------
  function tiempos(A, k) {
    const q = sec(A, k), F = q.f, v = A.v, u = 1 / (v.fps || 30), d = (a, b, m) => F[a] && F[b] ? (F[b].t - F[a].t) * (v.k || 1) + m * u : null, L = []; if (v.du) return L; const pon = (j, n, x) => { if (x > u * .5 && x < 1.2) L.push({ j, n, v: x }); };
    if (k === 'kin') { pon(0, 'Vuelo', d('a1', 'a4', -1)); pon(0, 'Contacto', d('a4', 'b1', 1)); pon(1, 'Vuelo', d('b1', 'b4', -1)); } else { pon(0, 'Batida', d('v2', 'v3', 1)); pon(0, 'Vuelo', d('v3', 'v7', -1)); pon(0, 'De la caída al primer paso', d('v7', 'v8', 0)); } return L;
  }
  const errT = A => 1 / (A.v.fps || 30), tTx = L => L.map(x => x.n + ' ' + nV(x.v, 3) + ' s').join(' · ');
  // la vez anterior de la misma persona, con las fotos en este aparato
  function antesDe(A, k) { if (!A.at) return null; const c = clave(A.at); return tecOrd(tecL().filter(B => B.id !== A.id && nF(B, k) && clave(B.at) === c && (B.dia < A.dia || (B.dia === A.dia && B.t < A.t)) && nMin(B, k).some(s => { const m = tbDe(B.id, cla(k, s.id)); return m && m.ft === sec(B, k).f[s.id].t; })))[0] || null; }

  // ---------- la lámina ----------
  function rejilla(A, k, fmt, B) {   // filas de {C: [{s, A}], t, sub, cab}
    const D = SQ[k], X = [B, A].filter(Boolean), V = D.L.filter(s => X.some(x => sec(x, k).f[s.id])), F = [], cu = x => B ? (x === B ? 'Antes, ' : 'Ahora, ') + TS.fDiaL(x.dia) : ''; if (!V.length) return null;
    if (k === 'kin') {
      const P = [...new Set(V.map(s => s.i))].sort(), J = [...new Set(V.map(s => s.j))].sort(), de = (j, i) => D.L[j * 5 + i];
      if (fmt === 'v') P.forEach((i, n) => F.push({ C: J.map(j => ({ s: de(j, i), A })), cab: n ? null : J.map(j => pasoT(sec(A, k), j)) }));
      else J.forEach(j => X.forEach(x => F.push({ C: P.map(i => ({ s: de(j, i), A: x })), t: [pasoT(sec(x, k), j), cu(x)].filter(Boolean).join(' · '), sub: tTx(tiempos(x, k).filter(z => z.j === j)) })));
    } else { const n = fmt === 'v' ? 2 : V.length <= 4 ? V.length : V.length <= 6 ? 3 : 4; for (let i = 0; i < V.length; i += n) X.forEach(x => F.push({ C: V.slice(i, i + n).map(s => ({ s, A: x })), t: cu(x), sub: B && !i ? tTx(tiempos(x, k)) : '' })); }
    return F;
  }
  async function lamina(A, k, o) {
    const B = o.cmp && o.fmt !== 'v' ? antesDe(A, k) : null, F = rejilla(A, k, o.fmt, B); if (!F) return null; await letras(); const mk = await marca(), v = o.fmt === 'v', nc = Math.max(...F.map(r => r.C.length)), FN = 'Barlow,system-ui,sans-serif', FC = 'BarlowC,Barlow,system-ui,sans-serif';
    const m = v ? 30 : 48, ga = v ? 18 : 30, L = v ? Math.floor((1080 - 2 * m - ga * (nc - 1)) / nc) : nc > 4 ? 446 : nc > 3 ? 560 : 600, an = nc * L + ga * (nc - 1), W = v ? 1080 : Math.max(1240, an + 2 * m), x0 = (W - an) / 2, z = v ? .92 : 1, cap = o.nom ? 58 * z : 0, hr = r => o.nom && (r.t || r.sub || r.cab) ? 58 * z : 0, q0 = sec(A, k), T0 = tTx(k === 'val' && !B || v ? tiempos(A, k) : []);
    const LE = o.ang ? CUE.leyenda(A, F.flatMap(r => r.C.map(q => { const f = sec(q.A, k).f[q.s.id], u = f && moEn(q.A, f.t); return CUE.deMo(u); })).filter(Boolean)) : [], hl = LE.length ? 46 * z : 0;   // qué es cada color
    const top = 158 * z, H = top + F.reduce((a, r) => a + hr(r) + L + cap + 22, 0) + hl + 54, c = lienzo(W, H), x = c.getContext('2d'); x.fillStyle = '#0c1630'; x.fillRect(0, 0, W, H); x.textBaseline = 'alphabetic'; x.textAlign = 'left';
    const tx = (s, X, Y, zz, pe, f, col, max, al) => { x.fillStyle = col; x.textAlign = al || 'left'; let g = zz; for (;;) { x.font = pe + ' ' + g + 'px ' + f; if (!max || x.measureText(s).width <= max || g < zz * .62) break; g -= 1; } while (max && s.length > 3 && x.measureText(s).width > max) s = s.slice(0, -2).replace(/…$/, '') + '…'; x.fillText(s, X, Y); return x.measureText(s).width; };
    // arriba: qué es, de quién y cuándo; a la derecha, la firma
    let xd = W - m; if (mk.logo) { const r = Math.min(210 / mk.logo.width, 84 * z / mk.logo.height), lw = mk.logo.width * r; x.drawImage(mk.logo, xd - lw, 34 * z, lw, mk.logo.height * r); xd -= lw + 22; }
    const wf = mk.firma ? tx(mk.firma, xd, 84 * z, 30 * z, 700, FN, '#c9d6f0', W * .3, 'right') : 0, at = xd - wf - m - 60; x.fillStyle = '#e2711d'; x.fillRect(m, 36 * z, 9, 82 * z);
    tx(A.tit ? SQ[k].nom + ' · ' + A.tit : SQ[k].nom, m + 28, 80 * z, 58 * z, 700, FC, '#fff', at); tx([o.ats && A.at ? A.at : '', TS.fDiaL(A.dia), T0].filter(Boolean).join(' · '), m + 28, 116 * z, 29 * z, 600, FN, '#c9d6f0', at);
    let y = top; for (const r of F) {
      if (hr(r)) { if (r.cab) r.cab.forEach((s, i) => tx(s, x0 + i * (L + ga), y + 36 * z, 32 * z, 700, FC, '#ffa15c', L)); else { const w = tx(r.t || r.sub, x0, y + 36 * z, 34 * z, 700, FC, '#ffa15c', an * .62); if (r.t && r.sub) tx(r.sub, x0 + an, y + 36 * z, 29 * z, 600, FN, '#fff', an - w - 40, 'right'); } y += hr(r); }
      for (let i = 0; i < r.C.length; i++) {
        const { s, A: X } = r.C[i], q = sec(X, k), f = q.f[s.id], xx = x0 + i * (L + ga), im = f && await img(X, k, s.id); if (im) { ponEsc(X); recorta(x, xx, y, L, im, X, q, f.t, o.ang); } else { x.fillStyle = '#131f3f'; x.fillRect(xx, y, L, L); tx('Sin foto', xx + L / 2, y + L / 2 + 10, 28, 600, FN, '#8ea6d6', L, 'center'); }
        if (o.nom) { const t0 = Math.min(...nMin(X, k).map(w => q.f[w.id].t)), tt = f && !X.v.du && f.t > t0 ? nV((f.t - t0) * (X.v.k || 1), TC.decT(X)) + ' s' : '', wt = tt ? tx(tt, xx + L, y + L + 40 * z, 26 * z, 600, FN, '#a9b6d2', L * .4, 'right') : 0; tx(s.n + ' · ' + nomS(q, s), xx, y + L + 40 * z, 33 * z, 700, FC, '#fff', L - wt - 14); }
      } y += L + cap + 22;
    }
    if (hl) { let X = x0; LE.forEach(([co, s]) => { x.fillStyle = TC.COL[co]; x.beginPath(); x.arc(X + 10 * z, y + 17 * z, 9 * z, 0, 7); x.fill(); X += 28 * z + tx(s, X + 28 * z, y + 26 * z, 27 * z, 600, FN, '#fff') + 34 * z; }); }
    const e = o.nom && !A.v.du ? 'Tiempo desde la primera foto. Vídeo a ' + nV(A.v.fps, A.v.fps % 1 ? 1 : 0) + ' fps: baila ±' + nV(errT(A), 3) + ' s' : '', wa = tx('Análisis de Carreras y Técnica', W - m, H - 24, 25 * z, 600, FN, '#a9b6d2', W * .5, 'right'); if (e) tx(e, m, H - 24, 25 * z, 600, FN, '#a9b6d2', W - 2 * m - wa - 30); return c;
  }
  const nomL2 = (A, k, o) => limpiaN([SQ[k].nom, o.ats && A.at ? INF.corta(A.at) : '', A.dia].filter(Boolean).join(' '));
  async function sueltas(A, k, o, al) {   // cada foto, cuadrada y en su archivo
    await letras(); const q = sec(A, k), F = []; for (const s of nMin(A, k)) {
      const im = await img(A, k, s.id); if (!im) continue; const f = q.f[s.id], L = Math.max(720, Math.min(1080, Math.round(lado(A, q) * im.naturalWidth / A.v.w))), c = lienzo(L, L), x = c.getContext('2d'); ponEsc(A); recorta(x, 0, 0, L, im, A, q, f.t, o.ang);
      if (o.nom) { const z = L / 1080, t = s.n + ' · ' + nomS(q, s); x.font = '700 ' + 52 * z + 'px BarlowC,Barlow,sans-serif'; const w = x.measureText(t).width + 44 * z; x.fillStyle = 'rgba(8,13,28,.84)'; x.fillRect(0, L - 84 * z, w, 84 * z); x.fillStyle = '#e2711d'; x.fillRect(0, L - 84 * z, 8 * z, 84 * z); x.fillStyle = '#fff'; x.fillText(t, 26 * z, L - 25 * z); }
      const b = await aBlob(c, .92), fi = new File([b], nomL2(A, k, o) + ' ' + String(s.n).padStart(2, '0') + ' ' + nomS(q, s).replace(/\./g, '') + '.jpg', { type: 'image/jpeg' }); F.push({ s, f: fi, u: URL.createObjectURL(b) }); if (al) al(F.length);
    } return F;
  }
  // un zip sin comprimir (las fotos ya lo están): solo donde no se pueden compartir varios archivos a la vez
  const TA = new Uint32Array(256).map((_, n) => { for (let i = 0; i < 8; i++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n; });
  async function zip(L, n) {
    const P = [], C = [], d = new Date(), h = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, dd = (d.getFullYear() - 1980) << 9 | (d.getMonth() + 1) << 5 | d.getDate(); let of = 0, tc = 0;
    for (const f of L) {
      const b = new Uint8Array(await f.arrayBuffer()), nm = new TextEncoder().encode(f.name); let c = -1; for (let i = 0; i < b.length; i++) c = TA[(c ^ b[i]) & 255] ^ (c >>> 8); c = (c ^ -1) >>> 0;
      const com = v => { v.setUint16(2, 0x800, true); v.setUint16(4, 0, true); v.setUint16(6, h, true); v.setUint16(8, dd, true); v.setUint32(10, c, true); v.setUint32(14, b.length, true); v.setUint32(18, b.length, true); v.setUint16(22, nm.length, true); };
      const l = new Uint8Array(30), lv = new DataView(l.buffer); lv.setUint32(0, 0x04034b50, true); com(new DataView(l.buffer, 4)); lv.setUint16(4, 20, true); const e = new Uint8Array(46), ev = new DataView(e.buffer); ev.setUint32(0, 0x02014b50, true); com(new DataView(e.buffer, 6)); ev.setUint16(4, 20, true); ev.setUint16(6, 20, true); ev.setUint32(42, of, true);
      P.push(l, nm, b); C.push(e, nm); of += 30 + nm.length + b.length; tc += 46 + nm.length;
    }
    const z = new Uint8Array(22), zv = new DataView(z.buffer); zv.setUint32(0, 0x06054b50, true); zv.setUint16(8, L.length, true); zv.setUint16(10, L.length, true); zv.setUint32(12, tc, true); zv.setUint32(16, of, true); return new File(P.concat(C, [z]), n, { type: 'application/zip' });
  }
  const juntas = L => { try { return !!(navigator.canShare && navigator.canShare({ files: L })) && (esIOS || /Android/.test(navigator.userAgent)); } catch (e) { return false; } };
  async function enviaTodas(F, n) { const L = F.map(x => x.f); if (juntas(L)) { try { await navigator.share({ files: L }); return; } catch (e) { if (e && e.name === 'AbortError') return; } } infBaja(await zip(L, n + '.zip'), n + '.zip'); }
  const botones = (F, a) => { const n = F.length, t = juntas(F.map(x => x.f)) ? 'Compartir o guardar las ' + n : 'Bajar las ' + n + ' en un zip'; return [n > 1 ? t : '', F.map((x, i) => '<button type="button" class="tk-s" ' + a + '="' + (a === 'data-t' ? 'kU|' + i : 'tecKU') + '"' + (a === 'data-t' ? '' : ' data-arg="' + i + '"') + ' aria-label="Guardar la foto ' + esc(x.s.n + ', ' + x.s.nom) + '"><img src="' + x.u + '" alt=""></button>').join('')]; };
  const suelta = F => (F || []).forEach(x => URL.revokeObjectURL(x.u));

  // ---------- en el editor ----------
  const T = () => ED.T(), Q = () => { const A = T().A, k = T().k.k; if (!A.sq) A.sq = {}; return A.sq[k] || (A.sq[k] = { f: {}, c: [], y: null, s: (R.meta.tecKs || {})[k] || (k === 'kin' ? .66 : .8), p: '' }); }, cas = id => SQ[T().k.k].L.find(s => s.id === id);
  function entra(k) { const S = T(), A = S.A; S.k = { k, i: '', tab: 'fot', mi: new Map(), cer: null, o: opc(), F: null }; const q = Q(), L = SQ[k].L, v = L.find(s => !q.f[s.id]); S.k.i = (v || L[0]).id; S.k.tab = v ? 'fot' : 'lam'; ED.va('kin'); if (v && nF(A, k)) elige(v.id); else if (v) { const t = prop(A, k, v.id); if (t != null) elige(v.id); } if (S.k.tab === 'lam') verLam(); }
  // por dónde puede estar una foto: lo dicen los apoyos marcados o, en el segundo paso, lo que duró el primero
  function prop(A, k, id) {
    const S = T(), q = Q(), L = S.L, P = TC.apoyos(A), an = t => L.pts[Math.max(0, L.cerca(t) - 1)], en = (a, b, r) => L.pts[L.cerca(a + (b - a) * r)], igual = (t, u) => Math.abs(L.cerca(t) - L.cerca(u)) <= 2, n = +id[1]; let j = -1;
    if (k === 'kin') {
      const c = q.f; if (P.length > 1) { if (c.a1) j = P.findIndex(x => igual(an(x.b), c.a1.t)); else if (c.a4) j = P.findIndex(x => igual(x.a, c.a4.t)) - 1; else j = Math.max(0, Math.floor((P.length - 3) / 2)); }
      if (j >= 0 && id[0] === 'b') j++; const x = j >= 0 && P[j], y = j >= 0 && P[j + 1]; if (x && n === 1) return an(x.b); if (x && y && x.tv != null) return n === 4 ? y.a : n === 5 ? en(y.a, y.b, .42) : en(x.b, y.a, n === 2 ? .47 : .8);
      return id[0] === 'b' && n > 1 && c.a1 && c.b1 && c['a' + n] && c.b1.t > c.a1.t ? L.pts[L.cerca(c['a' + n].t + c.b1.t - c.a1.t)] : null;
    }
    P.forEach((x, i) => { if (x.tv != null && x.tv > .2 && (j < 0 || x.tv > P[j].tv)) j = i; }); if (j < 0) return null; const a = P[j - 1], x = P[j], y = P[j + 1], z = P[j + 2]; return n === 1 ? a ? en(a.a, a.b, .5) : null : n === 2 ? x.a : n === 3 ? an(x.b) : n === 7 ? y.a : n === 8 ? z ? z.a : null : en(x.b, y.a, { 4: .3, 5: .6, 6: .82 }[n]);
  }
  function elige(id) { const S = T(), K = S.k, f = Q().f[id]; if (K.tab === 'med' && !f) return; K.i = id; K.pr = ''; S.sel = S.her = S.pend = null; S.vw = { z: 1, x: .5, y: .5 }; const t = f ? f.t : prop(S.A, K.k, id); if (t != null) { S.L.ve(S.L.cerca(t)); if (!f) K.pr = id; } ED.pinta(); const p = ED.q$('.te-pa'); if (p) p.scrollTop = 0; }
  function huerfanos(A) {   // lo medido en una foto que ya no está
    const F = KS.flatMap(k => Object.values((sec(A, k) || { f: {} }).f)), v = A.mo.filter(m => m.fo === 1 && (!m.f.length || !F.some(f => moEn({ mo: [m], v: A.v }, f.t)))); if (v.length) A.mo = A.mo.filter(m => !v.includes(m)); return v.filter(m => m.f.length).length;
  }
  async function saca(k, id) {   // la foto limpia del fotograma que se ve, entera: así el recuadro se puede cambiar después
    const S = T(), L = S.L, A = S.A, g = Math.min(1, 1920 / Math.max(L.w, L.h)), c = lienzo(L.w * g, L.h * g), t = L.t(); c.getContext('2d').drawImage(L.v, 0, 0, c.width, c.height); mini(id, t, c); const b = await aBlob(c, .9); if (!b) return false; return tbPon(A.id, 'k', cla(k, id), b, { ft: t });
  }
  function mini(id, t, src) { const S = T(); if (!S || !S.k) return; const w = src.naturalWidth || src.width, h = src.naturalHeight || src.height, g = Math.min(1, 640 / Math.max(w, h)), m = lienzo(w * g, h * g); m.getContext('2d').drawImage(src, 0, 0, m.width, m.height); S.k.mi.set(id, { t, c: m }); }
  async function toma(id) {
    const S = T(), K = S.k, A = S.A, L = S.L; if (K.oc) return; const q = Q(); if (!q.c.length) return ED.dice('Antes toca la cadera en la imagen: así el recuadro queda centrado', 4200); K.oc = 1;
    try { L.v.pause(); await L.va(L.i); ED.antes(); q.f[id] = Object.assign({}, q.f[id], { t: L.t() }); const hu = huerfanos(A); if (K.k === 'val' && A.pru === 'carrera') A.pru = 'vallas'; if (K.k === 'kin' && !q.p) { const P = TC.apoyos(A), s = cas(id), x = s.i === 0 || s.i > 2 ? P.find(z => L.t() >= z.a - 1e-6 && L.t() < z.b) : null; if (x && x.p) q.p = s.j === (s.i > 2 ? 1 : 0) ? x.p : otroP(x.p); }
      const ok = await saca(K.k, id); ED.toca(); if (T() !== S) return; if (!ok) ED.dice('No cabe en este aparato: la foto se pierde al cerrar la app.', 5000);
      const O = SQ[K.k].L, H = O.filter(s => q.f[s.id]), i = H.findIndex(s => s.id === id), t = q.f[id].t, mal = (H[i - 1] && q.f[H[i - 1].id].t >= t && H[i - 1]) || (H[i + 1] && q.f[H[i + 1].id].t <= t && H[i + 1]); const n = O.findIndex(s => s.id === id), v = O.slice(n + 1).concat(O.slice(0, n)).find(s => !q.f[s.id]);
      if (mal) ED.dice('Ojo: «' + cas(id).nom + '» y «' + mal.nom + '» no van en orden. Revísalas.', 5200); if (hu && !mal) ED.dice('Foto cambiada. Los ángulos de la anterior se han quitado: vuelve a ponerlos en «Medir».', 5000); if (v) elige(v.id); else if (!mal) { K.pr = ''; pesta('lam'); } else ED.pinta();
    } finally { K.oc = 0; }
  }
  const faltaProp = () => { const S = T(), q = Q(), V = SQ[S.k.k].L.filter(s => !q.f[s.id]); return V.length > 1 && q.c.length > 1 && V.every(s => prop(S.A, S.k.k, s.id) != null) ? V : null; };
  async function resto() { const S = T(), K = S.k, V = faltaProp(); if (!V || K.oc) return; K.oc = 1; const q = Q(); ED.antes(); try { for (const s of V) { const t = prop(S.A, K.k, s.id); if (t == null) continue; await S.L.va(S.L.cerca(t)); if (T() !== S) return; q.f[s.id] = { t: S.L.t() }; await saca(K.k, s.id); } ED.toca(); } finally { K.oc = 0; } if (T() !== S) return; elige(V[0].id); ED.dice('Puestas. Repásalas una a una: si alguna no está en su sitio, cámbiala.', 5200); }
  // saca las fotos que falten (al deshacer, o si llegó en una copia) y quita las que ya no estén
  async function faltan() {
    const S = T(), A = S.A, L = S.L; if (!L) return; const i0 = L.i, viv = new Set(); let mov = false; huerfanos(A); for (const k of KS) { const q = sec(A, k); if (!q) continue; for (const s of SQ[k].L) { const f = q.f[s.id]; if (!f) continue; viv.add(A.id + '|' + cla(k, s.id)); const m = tbDe(A.id, cla(k, s.id)); if (m && m.ft === f.t) continue; mov = true; await L.va(L.cerca(f.t)); if (T() !== S) return; f.t = L.t(); await saca(k, s.id); } if (!nF(A, k) && !q.c.length) delete A.sq[k]; }
    for (const x of R.tb.filter(y => y.a === A.id && y.q === 'k' && !viv.has(y.id))) await tbQuita(x.id); if (mov && T() === S) await L.va(i0); return mov;
  }
  async function deshecho() { const S = T(); if (!S || !S.k) return; if (await faltan() && T() === S) ED.pinta(); }

  // en «Medir» la foto no se mueve: el dedo coloca puntos, dibuja y, con dos dedos, amplía
  const med = () => { const S = T(); return !!(S && S.pant === 'kin' && S.k && S.k.tab === 'med'); };
  const movida = () => { const S = T(), w = S.vw; if (!med() || !w.li) return false; S.vw = { z: 1, x: .5, y: .5 }; const d = vista(); S.vw = w; return Math.abs(d.z - w.z) > .03 || Math.abs(d.x - w.x) > .015 || Math.abs(d.y - w.y) > .015; };   // la han ampliado o movido
  function sig(n) { const S = T(), O = nMin(S.A, S.k.k), i = O.findIndex(s => s.id === S.k.i) + n; if (O[i]) elige(O[i].id); }
  function pesta(t) { const S = T(), K = S.k; S.sel = S.her = S.pend = null; S.vw = { z: 1, x: .5, y: .5 }; K.tab = t; if (t === 'lam') return verLam(); quitaIm(); S.c.style.display = ''; if (t === 'med') { const O = nMin(S.A, K.k); if (!O.length) K.tab = 'fot'; else { elige((O.find(s => s.id === K.i) || O[0]).id); return ED.mideC(); } } ED.pinta(); ED.mideC(); }
  function quitaIm() { const v = ED.q$('.te-s>.te-res'); if (v) v.remove(); }
  async function verLam() {
    const S = T(), K = S.k, yo = K.ve = {}; S.L.v.pause(); K.im = null; ED.pinta(); if (!nF(S.A, K.k)) { quitaIm(); S.c.style.display = ''; return; } S.c.style.display = 'none'; let d = ED.q$('.te-s>.te-res'); if (!d) { d = document.createElement('div'); d.className = 'te-res tk-v'; ED.q$('.te-s').appendChild(d); } if (!d.firstChild) d.innerHTML = '<p>Preparando…</p>';
    if (K.oc !== 1) { K.oc = 1; try { await faltan(); } finally { K.oc = 0; } } if (T() !== S || K.ve !== yo) return; const c = await lamina(S.A, K.k, K.o), b = c && await aBlob(c, .9); if (T() !== S || K.ve !== yo || !b) return;
    K.im = new File([b], nomL2(S.A, K.k, K.o) + '.jpg', { type: 'image/jpeg' }); const i = new Image(); i.onload = () => URL.revokeObjectURL(i.src); i.alt = SQ[K.k].nom + ', lámina con ' + nF(S.A, K.k) + ' fotos'; i.src = URL.createObjectURL(b); d.replaceChildren(i); ED.pinta();
  }
  // ----- lo que se ve encima del vídeo: el recuadro -----
  const cerca = () => { const K = T().k; return K.cer == null ? Q().c.length > 1 : !!K.cer; };
  function vista() { const S = T(), A = S.A, q = Q(), l = lado(A, q), c = S.c; if (med() && S.vw.li) return S.vw; const s0 = Math.min(c.width / A.v.w, c.height / A.v.h); if (!cerca() && !med()) return { z: 1, x: .5, y: .5 }; const p = pos(A, q, S.L.t()); return { z: Math.max(1, Math.min(9, .88 * Math.min(c.width, c.height) / (l * s0))), x: p.x, y: p.y }; }
  function encima(x, E, W, H, e) {
    const S = T(), A = S.A, q = Q(), p = pos(A, q, S.L.t()), L = lado(A, q) / A.v.w * E.W, X = E.x0 + p.x * E.W, Y = E.y0 + p.y * E.H, con = q.c.length; if (med()) { x.save(); x.lineWidth = 1.2 * e; x.strokeStyle = 'rgba(255,255,255,.45)'; x.strokeRect(X - L / 2, Y - L / 2, L, L); x.restore(); return; } x.save(); x.fillStyle = 'rgba(4,8,18,' + (con ? .58 : .3) + ')'; x.beginPath(); x.rect(0, 0, W, H); x.rect(X - L / 2, Y - L / 2, L, L); x.fill('evenodd');
    x.lineWidth = 2 * e; x.strokeStyle = con ? '#fff' : 'rgba(255,255,255,.6)'; if (!con) x.setLineDash([8 * e, 7 * e]); x.strokeRect(X - L / 2, Y - L / 2, L, L); x.setLineDash([]); if (con) { x.strokeStyle = '#ffa15c'; x.lineWidth = 1.6 * e; x.globalAlpha = .9; x.beginPath(); x.moveTo(X, Y - L / 2); x.lineTo(X, Y - L / 2 + 12 * e); x.moveTo(X, Y + L / 2 - 12 * e); x.lineTo(X, Y + L / 2); x.moveTo(X - L / 2, Y); x.lineTo(X - L / 2 + 12 * e, Y); x.moveTo(X + L / 2 - 12 * e, Y); x.lineTo(X + L / 2, Y); x.stroke(); } x.restore();
  }
  function toca(p) { const S = T(), K = S.k; if (K.tab === 'lam' || K.tab === 'med' || K.oc) return; const av = ED.q$('.te-av'); if (av) av.hidden = true; const q = Q(), t = S.L.t(), dt = S.L.R.dt * 1.5, u = Math.min(1, Math.max(0, p.u)), v = Math.min(1, Math.max(0, p.v)); ED.antes(); q.c = q.c.filter(c => Math.abs(c.t - t) > dt); if (q.y == null) q.y = v; q.c.push({ t, x: u, y: v }); q.c.sort((a, b) => a.t - b.t); if (q.c.length > 40) q.c.splice(1, 1); ED.toca(); ED.pinta(); }
  function tip() { const S = T(), e = ED.q$('.te-tip'); if (!e || S.her) return; const q = Q(), n = q.c.length, t = S.k.tab === 'lam' || med() ? '' : !n ? 'Toca la cadera del atleta' : n < 2 && nF(S.A, S.k.k) ? 'Toca otra vez la cadera: luego el recuadro sigue solo' : ''; e.textContent = t; e.hidden = !t; }
  function minis() {
    const S = T(); if (!S || !S.k) return; const K = S.k, A = S.A, q = Q(); S.k.pm = 0; ED.raiz().querySelectorAll('[data-ks]').forEach(c => { const id = c.dataset.ks, f = q.f[id], m = K.mi.get(id); if (!f) return; if (m && m.t === f.t) return recorta(c.getContext('2d'), 0, 0, c.width, m.c, A, q, f.t, med() ? 2 : 0); if (K['c' + id]) return; K['c' + id] = 1; img(A, K.k, id).then(i => { K['c' + id] = 0; if (i && T() === S && S.k === K) { mini(id, f.t, i); pideM(); } }); });
  }
  const pideM = () => { const K = T() && T().k; if (K && !K.pm) K.pm = requestAnimationFrame(minis); };

  function panel(p) {
    const S = T(), K = S.k, A = S.A, q = Q(), D = SQ[K.k], b = ED.b, n = nF(A, K.k), s = cas(K.i), f = q.f[s.id], o = K.o; ED.raiz().dataset.k = K.tab;
    const tabs = '<div class="te-tb" role="tablist">' + [['fot', 'Fotos ' + n + '/' + D.L.length], ['enc', 'Encuadre'], ['med', 'Medir'], ['lam', 'Lámina']].map(([k, t]) => '<button type="button" role="tab" data-t="kT|' + k + '" aria-selected="' + (K.tab === k) + '"' + ((k === 'lam' || k === 'med') && !n ? ' disabled' : '') + '>' + t + '</button>').join('') + '</div>'; let h = ''; const lupa = K.tab === 'lam' || !q.c.length ? '' : b('kV', med() ? movida() ? 'Centrar' : 'Entero' : cerca() ? 'Entero' : 'De cerca', 'tk-ce');
    const tira = () => '<div class="tk-fi">' + D.L.map(c => { const y = q.f[c.id], u = med() && y && moEn(A, y.t), g = CUE.deMo(u); return (c.j && !c.i ? '<i class="tk-se"></i>' : '') + '<button type="button" data-t="kI|' + c.id + '" aria-pressed="' + (c.id === s.id) + '" aria-label="' + esc(c.n + ', ' + nomS(q, c) + (!y ? ', sin hacer' : !med() ? ', hecha' : g ? g.d ? ', con puntos por revisar' : ', medida' : u && u.f.length ? ', con dibujos' : ', sin medir')) + '" class="' + (y ? 'con' : '') + (g ? g.d ? ' du' : ' me' : '') + '"' + (med() && !y ? ' disabled' : '') + '><canvas data-ks="' + c.id + '" width="132" height="132"></canvas><b>' + c.n + '</b></button>'; }).join('') + '</div>';
    if (K.tab === 'med') { const sin = nMin(A, K.k).filter(c => !CUE.deMo(moEn(A, q.f[c.id].t))).length; h = tira() + '<div class="tk-no"><div><b>' + s.n + ' · ' + esc(nomS(q, s)) + '</b></div>' + (sin && !S.her && !S.sel && CUE.aqui() ? b('uT', sin > 1 ? 'Poner en las ' + sin + ' que faltan' : 'Poner en la que falta', 'sec') : '') + '</div>' + CUE.enFoto(sin); }
    else if (K.tab === 'fot') {
      const V = faltaProp(); h = tira()
        + '<div class="tk-no"><div><b>' + s.n + ' · ' + esc(nomS(q, s)) + '</b><small>' + esc([K.k === 'kin' ? 'En inglés, ' + s.en : '', K.pr === s.id && !f ? 'propuesta: ajústala con ‹ ›' : ''].filter(Boolean).join(' · ')) + '</small></div>' + b('kO', f ? 'Cambiar por esta' : 'Esta es', 'pri') + '</div><p class="te-m tk-t"><b>Busca:</b> ' + s.bus + '</p><p class="te-m tk-t"><b>Fíjate en:</b> ' + s.mir + '</p>'
        + (V ? b('kR', 'Poner las ' + V.length + ' que faltan', 'sec') : '') + (f ? '<input class="te-in" data-i="kN" value="' + esc(f.n || '') + '" maxlength="160" placeholder="Qué ves aquí (sale en el informe)" aria-label="Qué ves en esta foto" autocomplete="off"><div class="te-fi">' + b('kM', ico(IT.cue) + 'Medir y anotar', 'sec') + b('kQ', ico(IT.pap) + 'Quitar', 'sec') + '</div>' : '');
    } else if (K.tab === 'enc') h = '<p class="te-m">Toca la cadera en la imagen para centrar el recuadro. Con dos toques en fotogramas distintos, sigue al atleta solo; si se va, tócala otra vez.</p><label class="te-lb">Tamaño<input type="range" class="tk-ra" min="15" max="130" value="' + Math.round(q.s * 100) + '" data-i="kS" aria-label="Tamaño del recuadro"></label><div class="te-fi">' + b('kY|-1', 'Subir', 'sec') + b('kY|1', 'Bajar', 'sec') + b('kC', 'Centrar de nuevo', 'sec') + '</div>' + (K.k === 'kin' ? '<p class="te-l">El primer despegue es del pie</p>' + ED.pil([['I', 'Izquierdo'], ['D', 'Derecho'], ['', 'Sin poner']], 'kP', q.p) : '') + '<label class="te-ck"><input type="checkbox" data-i="kF"' + (q.mv ? ' checked' : '') + '><span>La cámara se mueve con el atleta<small>Entonces toca la cadera en cada foto</small></span></label>';
    else {
      const B = antesDe(A, K.k), dib = nMin(A, K.k).some(z => { const m = moEn(A, q.f[z.id].t); return m && m.f.length; }), ck = (k, t, s2, v) => '<label class="te-ck"><input type="checkbox" data-i="kL|' + k + '"' + (v ? ' checked' : '') + '><span>' + t + (s2 ? '<small>' + s2 + '</small>' : '') + '</span></label>', T1 = tiempos(A, K.k);
      h = (T1.length ? '<p class="te-m">' + T1.map((x, i) => (K.k === 'kin' && x.n === 'Vuelo' && i ? 'Segundo vuelo' : x.n) + ' <b>' + nV(x.v, 3) + ' s</b>').join(' · ') + '. Baila ±' + nV(errT(A), 3) + ' s.</p>' : A.v.du ? '<button type="button" class="te-ln" data-t="lenta">Para ver los tiempos, di si se grabó a cámara lenta ›</button>' : '')
        + '<div class="te-fi">' + b('kE', 'Enviar la lámina', 'pri', K.im ? '' : ' disabled') + b('kS', 'Fotos sueltas', 'sec', K.im ? '' : ' disabled') + '</div>' + ED.pil([['h', 'Apaisada'], ['v', 'Vertical, para el móvil']], 'kG', o.fmt) + '<div class="te-cks">' + ck('nom', 'Nombres y tiempos', '', o.nom) + (dib ? ck('ang', 'Ángulos y dibujos', '', o.ang) : '') + (A.at ? ck('ats', 'Nombre del atleta', '', o.ats) : '') + (B && o.fmt !== 'v' ? ck('cmp', 'Comparar con la vez anterior', TS.fDiaL(B.dia), o.cmp) : '') + '</div>';
    }
    p.innerHTML = (K.tab === 'lam' || K.tab === 'med' ? '' : ED.barra()) + tabs + '<div class="te-pa">' + h + '</div>'; const an = ED.q$('.te-s>.tk-ce'); if (an) an.remove(); if (lupa) ED.q$('.te-s').insertAdjacentHTML('beforeend', lupa); if (S.her) ED.tip(); else tip(); if (K.tab === 'fot' || K.tab === 'med') { minis(); const a = p.querySelector('.tk-fi [aria-pressed=true]'), c = p.querySelector('.tk-fi'); if (a) c.scrollLeft = K.sl == null || K.ul !== s.id ? a.offsetLeft - c.clientWidth / 2 + 30 : K.sl; K.ul = s.id; c.onscroll = () => { K.sl = c.scrollLeft; }; }
  }
  async function clic(a, g) {
    const S = T(), K = S.k, A = S.A; if (a === 'kX') { ED.hoja(null); return entra(g); } const q = Q(), o = K.o; if (K.oc) return;
    if (a === 'kT') return pesta(g); if (a === 'kI') return elige(g); if (a === 'kO') return toma(K.i); if (a === 'kR') return resto(); if (a === 'kV') { if (med()) S.vw = movida() ? { z: 1, x: .5, y: .5 } : { z: 1, x: .5, y: .5, li: 1 }; else K.cer = cerca() ? 0 : 1; ED.pinta(); return; }
    if (a === 'kQ') { ED.antes(); delete q.f[K.i]; huerfanos(A); K.mi.delete(K.i); ED.toca(); return ED.pinta(); } if (a === 'kM') return pesta('med');
    if (a === 'kY') { ED.antes(); if (q.y == null) q.y = .5; const d = g * .02; q.y = Math.min(1, Math.max(0, q.y + d)); if (q.mv) q.c.forEach(c => { c.y = Math.min(1, Math.max(0, c.y + d)); }); ED.toca(); return ED.pinta(); } if (a === 'kC') { ED.antes(); q.c = []; q.y = null; K.cer = null; ED.toca(); return ED.pinta(); } if (a === 'kP') { ED.antes(); q.p = g; if (g) CUE.lados(A, K.k); ED.toca(); return ED.pinta(); }
    if (a === 'kG') { o.fmt = g; guardaO(); return verLam(); } if (a === 'kE') return K.im && tecEnvia(K.im);
    if (a === 'kS') { suelta(K.F); K.F = null; const yo = K.fs = {}; ED.hoja('<h2>Fotos sueltas</h2><p class="te-m" data-r="fs">Preparando…</p>'); const F = await sueltas(A, K.k, o); if (T() !== S || K.fs !== yo || !ED.q$('[data-r=fs]')) return suelta(F); K.F = F; const [t, h] = botones(F, 'data-t'); return ED.hoja('<h2>Fotos sueltas</h2>' + (t ? ED.b('kZ', t, 'pri') : '') + '<p class="te-m">O toca una para guardar solo esa.</p><div class="tk-g">' + h + '</div>'); }
    if (a === 'kZ') return K.F && enviaTodas(K.F, nomL2(A, K.k, o)); if (a === 'kU') return K.F && K.F[+g] && tecEnvia(K.F[+g].f);
  }
  const guardaO = () => metaPon({ tecK: T().k.o }).catch(() => {});
  function escribe(k, t, ev) {
    const S = T(), K = S.k, q = Q(); if (k === 'kN') { const f = q.f[K.i]; if (f) { if (t.value) f.n = t.value; else delete f.n; ED.toca(); } return; } if (k === 'kF') { if (ev.type !== 'change') return; ED.antes(); q.mv = t.checked ? 1 : 0; ED.toca(); return; }
    if (k === 'kS') { if (!K.ar) { ED.antes(); K.ar = 1; } q.s = +t.value / 100; ED.pide(); if (ev.type === 'change') { K.ar = 0; ED.toca(); metaPon({ tecKs: Object.assign({}, R.meta.tecKs, { [K.k]: q.s }) }).catch(() => {}); } return; }
    if (k.startsWith('kL|')) { K.o[k.slice(3)] = t.checked ? 1 : 0; guardaO(); return ev.type === 'change' ? verLam() : null; }
  }
  const crear = (A, op) => { const L = A.pru === 'vallas' ? ['val', 'kin'] : ['kin', 'val'], X = { kin: ['Kinograma', 'Diez fotos de dos pasos: despegue, máxima altura, zarpazo, toque y apoyo completo'], val: ['Fotos del paso de valla', 'Ocho fotos, del penúltimo apoyo al primer paso después'] }; return L.map(k => op('kX|' + k, 'kin', X[k][0], nF(A, k) ? 'Llevas ' + nF(A, k) + ' de ' + SQ[k].L.length + ' fotos' : X[k][1])).join(''); };

  // ---------- los ángulos de todas las fotos ----------
  const fotosCon = (A, k) => nMin(A, k).map(s => CUE.deMo(moEn(A, sec(A, k).f[s.id].t))).filter(Boolean);
  function angs(A, k) { ponEsc(A); const q = sec(A, k), N = nMin(A, k).map(s => ({ s, m: moEn(A, q.f[s.id].t) })).filter(c => c.m && medidas(c.m, A, 1).length), { F } = tablaAng(A, N.map(c => c.m)); return { N, F }; }
  function tabla(A, k) { const { N, F } = angs(A, k), q = sec(A, k); if (!F.length) return ''; return '<h3 class="tu-h">Ángulos de cada foto</h3><div class="cmv tu-t"><table><thead><tr><th scope="col">Medida</th>' + N.map(c => '<th scope="col">' + c.s.n + '<small>' + esc(nomS(q, c.s)) + '</small></th>').join('') + '</tr></thead><tbody>' + F.map(f => '<tr><th scope="row">' + esc(f.k) + '</th>' + N.map((_, j) => '<td>' + (f.c[j] ? f.c[j].tx : '—') + '</td>').join('') + '</tr>').join('') + '</tbody></table></div><p class="mut">Ángulos en 2D. Valen si la cámara estaba recta.' + (F.some(f => f.c.some(x => x && /^≈/.test(x.tx))) ? ' ≈: hay un punto por revisar.' : '') + '</p>'; }
  // ---------- la ficha ----------
  const LA = new Map();   // láminas ya hechas para la ficha
  function card(A) {
    return KS.filter(k => nF(A, k)).map(k => { const q = sec(A, k), N = nMin(A, k), T1 = tiempos(A, k), ab = R.tKF && R.tKF.id === A.id && R.tKF.k === k ? R.tKF : null; let F = ''; if (ab) { if (!ab.F) F = '<p class="mut" role="status">Preparando las fotos…</p>'; else if (!ab.F.length) F = '<p class="mut">Las fotos no están en este aparato. Ábrelo en el vídeo y salen otra vez.</p>'; else { const [t, h] = botones(ab.F, 'data-act'); F = (t ? '<button class="btn" data-act="tecKZ">' + t + '</button>' : '') + '<p class="mut">O toca una para guardar solo esa.</p><div class="tk-g">' + h + '</div>'; } }
      return '<div class="card"><h2>' + SQ[k].nom + '</h2><div class="tk-la" data-sec="' + k + '" tabindex="0" role="group" aria-label="Lámina con ' + N.length + ' fotos"><p class="mut">Preparando…</p></div>' + (T1.length ? '<p class="mut">' + T1.map((x, i) => (k === 'kin' && x.n === 'Vuelo' && i ? 'Segundo vuelo' : x.n) + ' ' + nV(x.v, 3) + ' s').join(' · ') + '. Baila ±' + nV(errT(A), 3) + ' s.</p>' : '') + tabla(A, k)
        + (N.some(s => q.f[s.id].n) ? '<ul class="tk-no2">' + N.filter(s => q.f[s.id].n).map(s => '<li><b>' + s.n + ' · ' + esc(nomS(q, s)) + ':</b> ' + esc(q.f[s.id].n) + '</li>').join('') + '</ul>' : '') + '<div class="acc2b tres"><button class="btn sec" data-act="tecKL" data-arg="' + k + '">Enviar la lámina</button><button class="btn sec" data-act="tecKF" data-arg="' + k + '" aria-expanded="' + !!ab + '">Fotos sueltas</button></div>' + F + '<button class="lnk" data-act="tecKE" data-arg="' + k + '">Cambiar las fotos</button></div>'; }).join('');
  }
  const boton = A => { const k = A.pru === 'vallas' ? 'val' : 'kin'; return nF(A, k) ? '' : '<button class="btn sec anch" data-act="tecKE" data-arg="' + k + '">' + (k === 'val' ? 'Fotos del paso de valla' : 'Kinograma') + '</button>'; };
  const claL = (A, k) => A.id + '|' + k + '|' + A.tm + '|' + JSON.stringify(opc()) + '|' + tecL().length + '|' + (infCfg().firma || '');
  async function ficha(A) { for (const e of document.querySelectorAll('[data-sec]')) { const k = e.dataset.sec, c = claL(A, k); let q = LA.get(c); if (!q) { const l = await lamina(A, k, Object.assign(opc(), { fmt: 'h' })), b = l && await aBlob(l, .9); if (!b) continue; if (LA.size > 5) { const [x] = LA.keys(); URL.revokeObjectURL(LA.get(x).u); LA.delete(x); } LA.set(c, q = { b, u: URL.createObjectURL(b) }); } if (e.isConnected) e.innerHTML = '<img src="' + q.u + '" alt="' + esc(SQ[k].nom + ': ' + nMin(A, k).map(s => nomS(sec(A, k), s)).join(', ')) + '">'; } }
  async function acc(a, g) {
    const A = tecDe(R.tid); if (!A) return; if (a === 'tecKE') return tecSigue(A.id, { kin: g }); const o = opc();
    if (a === 'tecKL') { let q = LA.get(claL(A, g)); if (!q) { const l = await lamina(A, g, Object.assign({}, o, { fmt: 'h' })), b = l && await aBlob(l, .9); if (!b) return; q = { b }; } return tecEnvia(new File([q.b], nomL2(A, g, o) + '.jpg', { type: 'image/jpeg' })); }
    if (a === 'tecKF') { const x = R.tKF; if (x) suelta(x.F); if (x && x.k === g && x.id === A.id) { R.tKF = null; return pintar(); } const yo = R.tKF = { id: A.id, k: g, F: null }; pintar(); const F = await sueltas(A, g, o); if (R.tKF !== yo) return suelta(F); yo.F = F; if (R.vista === 'tecv') pintar(); return; }
    const x = R.tKF; if (!x || !x.F) return; if (a === 'tecKZ') return enviaTodas(x.F, nomL2(A, x.k, o)); if (a === 'tecKU') return x.F[+g] && tecEnvia(x.F[+g].f);
  }

  // ---------- el informe en PDF ----------
  const NOTA = 'Ángulos de las fotos: en 2D, con los puntos del cuerpo marcados a mano o puestos por la app y corregidos. Valen si la cámara estaba perpendicular a la carrera.';
  async function pdf(A, K) {   // → filas para la maqueta y notas de cómo se ha hecho
    const F = [], P = [], o = opc(); for (const k of KS) {
      if (!nF(A, k)) continue; const B = antesDe(A, k), D = SQ[k], T1 = tiempos(A, k), G = rejilla(A, k, 'h', null), mide = (X, s) => { const m = moEn(X, sec(X, k).f[s.id].t); return m ? medidas(m, X).map(f => medTx(f, X)).join(' · ') : ''; };
      const fila = async (r, X, tit) => { const q = sec(X, k), C = []; for (const { s } of r.C) { const f = q.f[s.id], im = f && await img(X, k, s.id); let d = null; if (im) { const c = lienzo(620, 620); ponEsc(X); recorta(c.getContext('2d'), 0, 0, 620, im, X, q, f.t, 1); d = c.toDataURL('image/jpeg', .86); } C.push({ s, f, d, m: f ? mide(X, s) : '' }); }
        const n = C.length, L = w => Math.min(k === 'kin' ? 44 : 58, (w - 2.6 * (n - 1)) / n), tx = (p, c, w) => (c.m ? p.parr(c.m, 0, 0, w, { z: 7.6, f: 's' }, true) + .4 : 0) + (c.f && c.f.n ? p.parr(c.f.n, 0, 0, w, { z: 7.9 }, true) : 0), ht = tit ? 6 : 0;
        return { h: 0, mide: (p, w) => ht + L(w) + 5.2 + Math.max(...C.map(c => tx(p, c, L(w)))), dib: (p, x, y, w) => { const l = L(w); if (tit) p.tx(tit, x, y + 3.8, { z: 9.4, f: 'b', c: K.CO.az, max: w }); C.forEach((c, i) => { const X0 = x + i * (l + 2.6); let yy = y + ht; if (c.d) p.img(c.d, X0, yy, l, l); else { p.rect(X0, yy, l, l, K.CO.fo); p.tx('sin foto', X0 + l / 2, yy + l / 2, { z: 8, c: K.CO.mu, a: 'c' }); } yy += l + 3.9; p.tx(c.s.n + ' · ' + nomS(q, c.s), X0, yy, { z: 8.8, f: 'b', c: K.CO.nav, max: l }); yy += 1.3; if (c.m) yy += p.parr(c.m, X0, yy + 2.6, l, { z: 7.6, f: 's', c: K.CO.az }) + .4; if (c.f && c.f.n) p.parr(c.f.n, X0, yy + 2.7, l, { z: 7.9 }); }); } }; };
      F.push(K.titulo(D.nom, nF(A, k) + ' fotos, vídeo a ' + nV(A.v.fps, A.v.fps % 1 ? 1 : 0) + ' fps')); if (T1.length) F.push(K.kpis(T1.map((x, i) => [k === 'kin' && x.n === 'Vuelo' ? (i ? 'Segundo vuelo' : 'Primer vuelo') : x.n, nV(x.v, 3) + ' s', '±' + nV(errT(A), 3) + ' s'])));
      for (const r of G) F.push(await fila(r, A, k === 'kin' ? [pasoT(sec(A, k), r.C[0].s.j), r.sub].filter(Boolean).join(' · ') : '')); if (B) { const GB = rejilla(B, k, 'h', null); F.push(K.titulo(D.nom + ' de la vez anterior', K.fLarga(B.dia))); for (const r of GB) F.push(await fila(r, B, k === 'kin' ? [pasoT(sec(B, k), r.C[0].s.j), r.sub].filter(Boolean).join(' · ') : tTx(tiempos(B, k)) && r === GB[0] ? tTx(tiempos(B, k)) : '')); }
      const { N: NA, F: FA } = angs(A, k); if (FA.length) {
        const q = sec(A, k), AB = B ? angs(B, k) : null, pA = CUE.pie(A, k), pB = B ? CUE.pie(B, k) : '', cz = !!pA && !!pB && pA !== pB, G = k === 'kin' ? [0, 1].map(j => NA.map((c, i) => [c, i]).filter(x => x[0].s.j === j)) : [NA.map((c, i) => [c, i]).slice(0, 4), NA.map((c, i) => [c, i]).slice(4)]; let ab = 0;
        for (const C of G) { if (!C.length) continue; const H = FA.filter(f => C.some(([, i]) => f.c[i])); F.push(K.tabla({ t: 'Ángulos de cada foto' + (k === 'kin' ? ', paso ' + (C[0][0].s.j + 1) : ''), cab: ['Medida'].concat(C.map(([c]) => c.s.n + ' · ' + nomS(q, c.s))), F: H.map(f => [f.k].concat(C.map(([, i]) => { const x = f.c[i]; return x ? x.tx + (/^(adelante|atrás)$/.test(x.lado) ? ' ' + x.lado : '') : '—'; }))), al: 'l' + 'c'.repeat(C.length), an: [1.2].concat(C.map(() => 1)) })); }
        if (AB && AB.F.length) for (const C of G) { const H = FA.map(f => { const g = AB.F.find(x => x.k === (cz ? f.k.replace(/izq\.|der\./, z => z === 'izq.' ? 'der.' : 'izq.') : f.k)), c = C.map(([c, i]) => { const j = AB.N.findIndex(z => z.s.id === c.s.id), u = f.c[i], v = g && j >= 0 && g.c[j]; if (!u || !v || u.v == null || v.v == null || /m$/.test(u.tx)) return '—'; ab = 1; return tecDif(v, u)[2]; }); return c.some(x => x !== '—') ? [f.k].concat(c) : null; }).filter(Boolean); if (H.length) F.push(K.tabla({ t: 'Cambio frente a la vez anterior' + (k === 'kin' ? ', paso ' + (C[0][0].s.j + 1) : ''), cab: ['Medida'].concat(C.map(([c]) => c.s.n + ' · ' + nomS(q, c.s))), F: H, al: 'l' + 'c'.repeat(C.length), an: [1.2].concat(C.map(() => 1)) })); }
        P.push(NOTA + (FA.some(f => f.c.some(x => x && /^≈/.test(x.tx))) ? ' ≈: depende de un punto que la app no veía claro y no se ha revisado.' : '')); if (ab && cz) P.push('Las dos veces no empiezan con el mismo pie: el cambio compara la pierna que hace lo mismo, no el mismo lado.'); if (ab) P.push('El cambio frente a la vez anterior solo vale si las dos veces se grabó igual, y un cambio de pocos grados puede ser solo de marcar.');
      }
      if (k === 'kin') P.push('Kinograma: cinco posiciones de cada paso, según el método de ALTIS (S. McMillan y D. Pfaff, The ALTIS Kinogram Method, 2018).'); if (T1.length) P.push((k === 'kin' ? 'Vuelo y contacto' : 'Batida y vuelo') + ' de las fotos: se cuentan los fotogramas entre una y otra. Cada tiempo baila ±' + nV(errT(A), 3) + ' s.');
    } return { F, P };
  }
  // ---------- lo que llega en una copia ----------
  function sana(q0) { if (!q0 || typeof q0 !== 'object') return null; const o = {}, t9 = x => nuS(x, -10, 36000); KS.forEach(k => { const q = q0[k]; if (!q || typeof q !== 'object' || !q.f || typeof q.f !== 'object') return; const f = {}; SQ[k].L.forEach(s => { const x = q.f[s.id]; if (x && t9(x.t) != null) { f[s.id] = { t: x.t }; const n = txS(x.n, 160); if (n) f[s.id].n = n; } }); if (!Object.keys(f).length) return; o[k] = { f, c: (Array.isArray(q.c) ? q.c : []).slice(0, 40).filter(c => c && t9(c.t) != null && nuS(c.x, 0, 1) != null && nuS(c.y, 0, 1) != null).map(c => ({ t: c.t, x: c.x, y: c.y })).sort((a, b) => a.t - b.t), y: nuS(q.y, 0, 1), s: nuS(q.s, .15, 1.3) || .66, p: q.p === 'I' || q.p === 'D' ? q.p : '' }; if (q.mv) o[k].mv = 1; }); return Object.keys(o).length ? o : null; }
  // una foto para la lista de análisis
  const foto1 = A => { for (const k of KS) { const q = sec(A, k); if (q) for (const s of SQ[k].L) { const m = q.f[s.id] && tbDe(A.id, cla(k, s.id)); if (m) return m; } } return null; };
  return { fotosCon, med, sig, moEn, img, elige, angs, sec, SQ, hay, nF, entra, panel, clic, escribe, toca, encima, vista, faltan, deshecho, crear, card, boton, ficha, acc, pdf, sana, foto1, lamina, sueltas, zip, pos, prop, tiempos, antesDe, pesta, verLam, rejilla };
})();
