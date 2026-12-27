// Técnica · vídeos nuevos: explicado en directo con la voz, o montado solo con las paradas. Se graba el lienzo tal como se ve.
const OPC0 = { fmt: 'v', enc: 'ent', vel: .25, nor: 1, ace: 1, lig: 0, ver: { dib: 1, cro: 1, con: 1, txt: 1, tit: 1, nom: 0, mar: 1 } };
const opciones = () => { const g = R.meta.tecO || {}; return Object.assign({}, OPC0, g, { ver: Object.assign({}, OPC0.ver, g.ver), tit: null, sub: '', firma: '', a: null, z: null }); };
const VIDT = (() => {
  const b = ED.b, pil = ED.pil, q$ = ED.q$, S = () => ED.T(), pega = o => metaPon({ tecO: { fmt: o.fmt, enc: o.enc, vel: o.vel, nor: o.nor, ace: o.ace, lig: o.lig, ver: o.ver } }).catch(() => {});
  const seg = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const puede = () => !!(window.MediaRecorder && HTMLCanvasElement.prototype.captureStream);
  const SINREC = 'Este navegador no puede crear vídeos. Prueba en Safari o en Chrome, al día.';

  // ----- grabar el lienzo -----
  function graba(cv, pista) {
    const st = cv.captureStream(30); if (pista) st.addTrack(pista); const M = (pista ? ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'] : ['video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']).find(x => MediaRecorder.isTypeSupported(x)), px = cv.width * cv.height, B = []; let mr;
    const o = Object.assign({ videoBitsPerSecond: Math.round(Math.min(12e6, Math.max(4e6, px * 4.8))), audioBitsPerSecond: 128000 }, M ? { mimeType: M } : {}); try { mr = new MediaRecorder(st, o); } catch (e) { mr = new MediaRecorder(st); }
    mr.ondataavailable = e => { if (e.data && e.data.size) B.push(e.data); }; let t0 = 0, ac = 0, an = false;
    return { mr, ini: () => { mr.start(1000); t0 = performance.now(); an = true; }, pausa: () => { if (!an) return; ac += performance.now() - t0; an = false; try { mr.pause(); } catch (e) { /* sigue */ } }, sigue: () => { if (an) return; t0 = performance.now(); an = true; try { mr.resume(); } catch (e) { /* sigue */ } }, dur: () => (ac + (an ? performance.now() - t0 : 0)) / 1000,
      fin: () => new Promise(s => { const d = (ac + (an ? performance.now() - t0 : 0)) / 1000, h = () => { st.getVideoTracks().forEach(t => t.stop()); s({ blob: new Blob(B, { type: (mr.mimeType || M || 'video/mp4').split(';')[0] }), dur: d }); }; if (mr.state === 'inactive') return h(); mr.onstop = h; mr.stop(); }) };
  }
  let vela = null; const despierta = async on => { try { if (on) vela = await navigator.wakeLock.request('screen'); else if (vela) { await vela.release(); vela = null; } } catch (e) { /* no se puede: sigue */ } };

  // ----- vídeo con las paradas -----
  function trozo() { const T = S(), L = T.L, o = T.o, A = T.A; if (o.a == null) { const E = moOrd(A).map(m => m.t).concat(A.ap.flatMap(x => [x.a, x.b])), k = A.v.k || 1; if (E.length && L.R.dur * k > 8) { o.a = Math.max(L.pts[L.r[0]], Math.min(...E) - 1 / k); o.z = Math.min(L.pts[L.r[1]], Math.max(...E) + 1 / k); } else { o.a = L.pts[L.r[0]]; o.z = L.pts[L.r[1]]; } } return [L.cerca(o.a), L.cerca(o.z)]; }
  function plan() {
    const T = S(), L = T.L, A = T.A, o = T.o, k = A.v.k || 1, [a, z] = trozo(), P = [], d = (i, j, v) => (L.pts[j] - L.pts[i]) * k / v; let s = 0;
    const M = moOrd(A).map(m => ({ m, i: L.cerca(m.t) })).filter(q => q.i >= a && q.i <= z); if (o.nor && o.vel < 1) { P.push({ k: 'c', a, b: z, v: 1 }, { k: 'q', i: z, s: .5 }); s += d(a, z, 1) + .5; }
    let u = a; M.forEach(({ m, i }) => { if (i > u) { P.push({ k: 'c', a: u, b: i, v: o.vel }); s += d(u, i, o.vel); } const au = tbDe(A.id, 'a' + m.id), q = au ? (au.dur || 2) + .7 : m.s; P.push({ k: 'p', m, i, s: q, au: au && au.id }); s += q; u = i; });
    if (u < z) { P.push({ k: 'c', a: u, b: z, v: o.vel }); s += d(u, z, o.vel); } P.push({ k: 'q', i: z, s: .8 }); return { P, s: s + .8, n: M.length };
  }
  const mezcla = (p, q, e) => ({ z: p.z * Math.pow(q.z / p.z, e), x: p.x + (q.x - p.x) * e, y: p.y + (q.y - p.y) * e, li: 1 }), suave = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  async function monta() {
    const T = S(), L = T.L, A = T.A, o = T.o; if (!puede()) return ED.dice(SINREC, 6000); const pl = plan(), voz = pl.P.some(p => p.au); let ac = null, sal = null, osc = null;
    if (voz) { ac = new (window.AudioContext || window.webkitAudioContext)(); ac.resume().catch(() => {}); sal = ac.createMediaStreamDestination(); osc = ac.createOscillator(); const g0 = ac.createGain(); g0.gain.value = 0; osc.connect(g0).connect(sal); osc.start(); }
    const g = T.gr = { graba: 1, vivo: false, no: false, e: { F: [], op: 1, vw: null, vel: '', cap: null } }; let r = null; const buf = new Map(), corta = () => g.no || S() !== T; let suena = null;
    g.dib = () => { const t = L.t(), f = ED.foco(t), vw = g.e.vw || { z: 1, x: f.x, y: f.y }; TC.lamina(T.cx, T.c.width, T.c.height, ED.cuadro(Object.assign({ vw, F2: [], dedo: null }, g.e, { vw }))); };
    g.anula = () => { g.no = true; try { L.v.pause(); } catch (e) { /* ya */ } }; g.para = g.anula; g.oculta = () => { g.no = true; g.por = 'Se ha parado porque has salido de la app. Créalo otra vez, sin salir hasta que acabe.'; };
    ED.pinta(); despierta(true); const tic = () => { if (S() !== T || T.gr !== g) return; g.dib(); if (r) { const e = q$('[data-r=pr]'), d = r.dur(); if (e) { e.style.width = Math.min(100, d / pl.s * 100) + '%'; q$('[data-r=pt]').textContent = 'Creando… ' + Math.floor(d) + ' de ' + Math.ceil(pl.s) + ' s'; } } requestAnimationFrame(tic); };
    let R1 = null; try {
      if (voz) for (const p of pl.P) if (p.au) try { const bl = await VT.lee(p.au); buf.set(p.au, await ac.decodeAudioData(await bl.arrayBuffer())); } catch (e) { p.mal = 1; }
      await L.va(pl.P[0].a != null ? pl.P[0].a : pl.P[0].i); requestAnimationFrame(tic); await new Promise(s => setTimeout(s, 120)); if (corta()) throw 0; r = graba(T.c, sal && sal.stream.getAudioTracks()[0]); r.ini();
      const quieto = (s, cada) => new Promise(si => { const t0 = performance.now(), f = () => { const e = (performance.now() - t0) / 1000; if (cada) cada(e); if (corta() || e >= s) si(); else setTimeout(f, 16); }; f(); });
      for (const p of pl.P) {
        if (corta()) break; if (p.k === 'c') { if (L.i !== p.a) await L.va(p.a); g.e = { F: [], op: 1, vw: null, cap: null, vel: p.v < 1 ? ED.velT(p.v) : '' }; if (p.b > p.a) await Promise.race([L.corre(p.b, p.v / (A.v.k || 1)), new Promise(s => { const h = setInterval(() => { if (corta()) { clearInterval(h); s(); } }, 100); L.alFin = () => clearInterval(h); })]); if (L.alFin) L.alFin(); }
        else if (p.k === 'q') { if (L.i !== p.i) await L.va(p.i); g.e = { F: [], op: 1, vw: null, cap: null, vel: '' }; await quieto(p.s); }
        else {
          if (L.i !== p.i) await L.va(p.i); const f = ED.foco(L.t()), v0 = { z: 1, x: f.x, y: f.y }, v1 = o.ace && p.m.vw && p.m.vw.z > 1.05 ? p.m.vw : null, bf = p.au && buf.get(p.au); if (bf) { suena = ac.createBufferSource(); suena.buffer = bf; suena.connect(sal); suena.start(ac.currentTime + .25); }
          // el sitio del texto se decide una vez, con el encuadre final: así no salta al acercar
          const cp = o.ver.txt ? { n: p.m.nom || '', tx: p.m.tx || '' } : null; if (cp) { g.e = { F: o.ver.dib ? p.m.f : [], op: 1, vw: v1 || v0, vel: '', cap: cp }; g.dib(); }
          await quieto(bf ? bf.duration + .7 : p.s, e => { const D = bf ? bf.duration + .7 : p.s, q = suave(e / .45) * (1 - suave((e - D + .3) / .3)); g.e = { F: o.ver.dib ? p.m.f : [], op: Math.min(1, Math.max(0, (e - .15) / .3)) * (1 - suave((e - D + .2) / .2)), vw: v1 ? mezcla(v0, v1, q) : null, cap: cp, vel: '' }; }); suena = null;
        }
      }
      R1 = await r.fin();
    } catch (e) { if (e !== 0) g.por = 'No se ha podido crear: ' + String(e && e.message || e).slice(0, 90); g.no = true; if (r) await r.fin().catch(() => {}); }
    if (suena) try { suena.stop(); } catch (e) { /* ya */ } if (osc) osc.stop(); if (ac) ac.close().catch(() => {}); despierta(false); if (S() !== T) return; T.gr = null;
    if (g.no || !R1) { ED.pinta(); ED.mideC(); if (g.por) ED.dice(g.por, 6000); return; } if (pl.P.some(p => p.mal)) ED.dice('Una nota de voz no se ha podido leer aquí: ese momento va sin ella.', 5000); return resultado(R1, 'Con mis paradas');
  }

  // ----- explicar en directo -----
  async function explica() {
    const T = S(), L = T.L; if (!puede()) return ED.dice(SINREC, 6000); let mic; try { mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); } catch (e) { return ED.dice(sinMic(e), 7000); } const suelta = () => mic.getTracks().forEach(t => t.stop()); if (S() !== T || !/^(exp|cex)$/.test(T.pant)) return suelta();
    const g = T.gr = { graba: 1, vivo: true, cuenta: 3 }; let r = null, fin = false; g.dib = () => { if (T.m) return CMP.dibuja(); const x = ED.cuadro(); const q = TC.lamina(T.cx, T.c.width, T.c.height, x); T.E = q.E; T.S = q.S; }; g.anula = () => { fin = true; if (r) r.fin().catch(() => {}); suelta(); despierta(false); };
    g.para = async () => { if (fin) return; if (!r) { g.anula(); T.gr = null; ED.pinta(); return; } fin = true; const x = await r.fin(); suelta(); despierta(false); if (S() !== T) return; L.pausa(); T.gr = null; if (x.dur < .6 || !x.blob.size) { ED.pinta(); return ED.dice('Ha quedado vacío. Prueba otra vez.'); } return T.m ? resultado(x, 'Comparación con mi voz', 'Comparacion ' + T.m.tit) : resultado(x, 'Explicado con mi voz'); };
    g.oculta = () => { if (r) g.para(); else { g.anula(); T.gr = null; ED.pinta(); } }; g.pausa = () => { if (!r) return; g.pa = !g.pa; if (g.pa) { L.pausa(); r.pausa(); } else r.sigue(); ED.pinta(); };
    ED.pinta(); despierta(true); await L.va(L.i); if (T.m) await T.m.L.va(CMP.obj(L.i)); const k = document.createElement('div'); k.className = 'te-cu'; q$('.te-s').appendChild(k); for (let n = 3; n > 0 && S() === T && T.gr === g; n--) { k.textContent = n; await new Promise(s => setTimeout(s, 700)); } k.remove(); if (S() !== T || T.gr !== g) return;
    g.dib(); r = g.r = graba(T.c, mic.getAudioTracks()[0]); r.ini(); g.cuenta = 0; ED.pinta(); const tic = () => { if (S() !== T || T.gr !== g || fin) return; g.dib(); const e = q$('[data-r=re]'); if (e) e.textContent = seg(r.dur()); if (r.dur() > 300) { g.para(); return ED.dice('He parado a los 5 minutos.'); } requestAnimationFrame(tic); }; requestAnimationFrame(tic);
  }

  // ----- el resultado -----
  async function resultado(x, n0, nom) {
    const T = S(), A = T.A, mp4 = /mp4/.test(x.blob.type), n = limpiaN((nom || 'Tecnica ' + tecTit(A)) + ' ' + A.dia) + (mp4 ? '.mp4' : '.webm'), f = new File([x.blob], n, { type: x.blob.type }); ED.toca(); const id = A.id + '|s' + Date.now().toString(36);
    ED.va('res'); T.res = { f, dur: x.dur, mp4, est: '', id }; T.hecho = id; const v = document.createElement('video'); v.className = 'te-res'; v.controls = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.src = URL.createObjectURL(f); v.setAttribute('aria-label', 'Tu vídeo'); T.c.style.display = 'none'; q$('.te-s').appendChild(v); const yo = T.res; ED.pinta();
    const ok = await tbPon(A.id, 's', id.split('|')[1], f, { n, n0, dur: x.dur }); yo.est = ok ? 'ok' : 'mal'; if (S() === T && T.res === yo) { const e = q$('[data-r=gu]'); if (e) e.innerHTML = txG(yo); }
  }
  const txG = r => r.est === 'mal' ? '<b class="mal">No cabe en este aparato: guárdalo ahora, o se pierde al cerrar.</b>' : (r.est ? 'Guardado en este análisis. ' : 'Guardando… ') + Math.round(r.dur) + ' s · ' + mb(r.f.size) + (r.mp4 ? '' : '. Está en formato webm: Instagram no lo acepta. En Safari o en Chrome al día sale en mp4.');

  // ----- los mandos -----
  const chk = (k, t, s, v) => '<label class="te-ck"><input type="checkbox" data-i="' + k + '"' + (v ? ' checked' : '') + '><span>' + t + (s ? '<small>' + s + '</small>' : '') + '</span></label>';
  const yaIgual = () => { const T = S(), [W, H] = TC.tamano(T.o.fmt, T.A.v.w, T.A.v.h); return Math.abs(T.A.v.h / T.A.v.w / (H / W) - 1) < .1 || T.A.v.h / T.A.v.w > H / W; };
  const comun = () => { const T = S(), o = T.o, v = o.ver; return '<p class="te-l">Formato</p>' + pil([['v', 'Vertical, reel'], ['c', 'Cuadrado'], ['h', 'Como el original']], 'fmt', o.fmt) + (o.fmt === 'h' || yaIgual() ? '' : '<p class="te-l">Encuadre</p>' + pil([['ent', 'Se ve entero'], ['rec', 'Recortado al atleta']], 'enc', o.enc) + (o.enc === 'rec' ? b('foco', 'Marcar por dónde va el atleta', 'sec') : ''))
    + '<p class="te-l">Qué se ve</p><div class="te-cks">' + chk('ver|cro', 'Crono', T.A.cero == null ? 'Antes, ponlo a cero en Tiempos' : '', v.cro) + chk('ver|con', 'Contacto y vuelo', T.A.ap.length ? '' : 'Antes, marca los apoyos en Tiempos', v.con) + chk('ver|dib', 'Dibujos y ángulos', '', v.dib) + chk('ver|txt', 'Textos', '', v.txt) + chk('ver|tit', 'Título', '', v.tit) + (T.A.at ? chk('ver|nom', 'Nombre del atleta', 'Debajo del título', v.nom) : '') + chk('ver|mar', 'Mi firma y mi logo', o.firma || T.logo ? '' : 'Ponlos en Yo', v.mar) + '</div>' + (v.tit ? '<label class="te-lb">Título<input class="te-in" data-i="oTit" value="' + esc(o.tit || '') + '" maxlength="60" autocomplete="off"></label>' : ''); };
  const PERM = '<p class="te-m">Si lo vas a publicar, pide antes permiso a quien sale. Si es menor, a su familia.</p>';
  function panel(p) {
    const T = S(), o = T.o, g = T.gr, L = T.L; if (T.pant === 'res') { const r = T.res; if (!r) { p.innerHTML = ''; return; } let sh = false; try { sh = !!(navigator.canShare && navigator.canShare({ files: [r.f] })) && (esIOS || /Android/.test(navigator.userAgent)); } catch (e) { sh = false; } p.innerHTML = '<div class="te-pa"><p class="te-m" data-r="gu" role="status">' + txG(r) + '</p>' + b('resSaca', sh ? 'Compartir o guardar' : 'Guardar el vídeo', 'pri gra') + '<div class="te-fi">' + b(T.dePant || 'exp', 'Hacer otro', 'sec') + b('ed', T.m ? 'Volver a comparar' : 'Volver al análisis', 'sec') + '</div>' + PERM + '</div>'; return; }
    T.dePant = T.pant;
    if (T.pant === 'mon') {
      if (g) { p.innerHTML = '<div class="te-pa"><p class="te-m" data-r="pt" role="status">Preparando…</p><div class="te-pr"><i data-r="pr"></i></div><p class="te-m">Tarda lo mismo que dura el vídeo. No salgas de la app ni apagues la pantalla.</p>' + b('monX', 'Cancelar', 'sec') + '</div>'; return; }
      const pl = plan(), k = T.A.v.k || 1, x = t => nV((t - L.pts[L.r[0]]) * k, 2); p.innerHTML = ED.barra() + '<div class="te-pa">' + b('monta', 'Crear el vídeo · ' + Math.round(pl.s) + ' s', 'pri gra') + (moOrd(T.A).length ? '' : '<p class="te-m">Aún no tienes momentos: saldrá sin paradas.</p>') + '<p class="te-l">Trozo: de ' + x(o.a) + ' a ' + x(o.z) + ' s</p><div class="te-fi">' + b('ini', 'Empieza aquí', 'sec') + b('fini', 'Acaba aquí', 'sec') + b('todo', 'Entero', 'sec') + '</div><p class="te-l">Velocidad</p>' + pil([['1', 'Normal'], ['0.5', '½'], ['0.25', '¼'], ['0.125', '⅛']], 'ov', o.vel) + (o.vel < 1 ? chk('nor', 'Antes, una vez a velocidad normal', '', o.nor) : '') + (T.A.mo.some(m => m.vw) ? chk('ace', 'Acercar la imagen en las paradas', 'Como la tenías al dibujar', o.ace) : '') + comun() + PERM + '</div>'; return;
    }
    if (!g) { p.innerHTML = (T.m ? CMP : ED).barra() + '<div class="te-pa">' + b('explica', '<i class="te-ro"></i>Empezar a grabar', 'pri gra') + '<p class="te-m">Se graba este recuadro y tu voz. Mueve ' + (T.m ? 'los vídeos, páralos' : 'el vídeo, páralo') + ', dibuja encima y ve contándolo.</p>' + (T.m ? CMP : { comun }).comun() + PERM + '</div>'; return; }
    const M = moOrd(T.A); p.innerHTML = '<div class="te-re"><span class="te-rt' + (g.pa ? ' pa' : '') + '"><i></i><b data-r="re">' + (g.r ? seg(g.r.dur()) : '0:00') + '</b></span>' + b('exPa', g.pa ? 'Seguir' : 'Pausa', 'sec', g.r ? '' : ' disabled') + b('exFin', 'Terminar', 'pri', g.r ? '' : ' disabled') + '</div>' + (T.m ? CMP : ED).barra() + '<div class="te-pa"><div class="te-he"><button type="button" data-t="punt" aria-pressed="' + !!T.punt + '">' + ico('<path d="M8 3l11 10-5 .6 3 6-2.600 1.300-3-6L8 18z"/>') + '<span>Señalar</span></button>' + ED.herr().replace('<div class="te-he">', '') + (TC.PRE[T.her] ? pil(TC.PRE[T.her].map(q => [q[0], q[0] || 'Otro']), 'sub', T.sub) : M.length ? '<div class="te-pi" role="group">' + M.map((m, i) => '<button type="button" data-t="ir|' + m.t + '" aria-pressed="' + (m === ED.moAqui()) + '">' + (i + 1) + ' · ' + esc(moNom(T.A, m)) + '</button>').join('') + '</div>' : '') + '<div class="te-fi">' + ED.colores() + b('limpia', 'Limpiar', 'sec') + '</div>' + chk('fijo', 'Los dibujos se quedan al mover el vídeo', '', T.fijo) + '</div>';
  }
  // por dónde va el atleta: cinco fotogramas y un toque en cada uno
  async function hojaFoco() {
    const T = S(), L = T.L, A = T.A, [a, z] = trozo(), vuelta = L.i, D = [...new Set([0, .25, .5, .75, 1].map(q => Math.round(a + (z - a) * q)))].map(i => { const t = L.pts[i], f = ED.foco(t); return { i, t, x: f.x, y: f.y }; }); T.h = { k: 'foco' };
    ED.hoja('<h2>Toca al atleta en cada imagen</h2><p class="te-m">El recorte le sigue. La parte clara es lo que saldrá.</p><div class="te-fc">' + D.map((_, j) => '<canvas data-j="' + j + '" width="' + (A.v.w > A.v.h ? 480 : 270) + '" height="' + Math.round((A.v.w > A.v.h ? 480 : 270) * A.v.h / A.v.w) + '"></canvas>').join('') + '</div>' + b('hojaX', 'Hecho', 'pri')); const C = [...ED.raiz().querySelectorAll('.te-fc canvas')], im = [];
    const pinta = j => { const c = C[j], x = c.getContext('2d'), d = D[j]; if (!im[j]) return; x.drawImage(im[j], 0, 0); const [W, H] = TC.tamano(T.o.fmt, A.v.w, A.v.h), aw = Math.min(1, W / H / (A.v.w / A.v.h)), x0 = Math.min(1 - aw, Math.max(0, d.x - aw / 2)); x.fillStyle = 'rgba(5,9,20,.62)'; x.fillRect(0, 0, x0 * c.width, c.height); x.fillRect((x0 + aw) * c.width, 0, c.width, c.height); x.strokeStyle = '#ffd60a'; x.lineWidth = 4; x.beginPath(); x.arc(d.x * c.width, d.y * c.height, 14, 0, 7); x.stroke(); };
    C.forEach((c, j) => c.addEventListener('click', e => { const r = c.getBoundingClientRect(); D[j].x = (e.clientX - r.left) / r.width; D[j].y = (e.clientY - r.top) / r.height; A.foc = D.map(q => ({ t: q.t, x: q.x, y: q.y })); pinta(j); ED.toca(); }));
    for (let j = 0; j < D.length; j++) { if (S() !== T || !T.h || T.h.k !== 'foco') return; await L.va(D[j].i); const c = document.createElement('canvas'); c.width = C[j].width; c.height = C[j].height; c.getContext('2d').drawImage(L.v, 0, 0, c.width, c.height); im[j] = c; pinta(j); } L.ve(vuelta);
  }
  async function clic(a, g) {
    const T = S(), o = T.o, L = T.L; if (a === 'fmt' || a === 'enc') { o[a] = g; T.vw = { z: 1, x: .5, y: .5 }; pega(o); ED.pinta(); ED.mideC(); if (a === 'enc' && g === 'rec' && !(T.A.foc && T.A.foc.length)) return hojaFoco(); return; } if (a === 'ov') { o.vel = +g; pega(o); return ED.pinta(); } if (a === 'ini') { o.a = L.t(); if (o.z <= o.a) o.z = L.pts[L.r[1]]; return ED.pinta(); } if (a === 'fini') { if (L.t() <= o.a) return ED.dice('El final va después del principio'); o.z = L.t(); return ED.pinta(); } if (a === 'todo') { o.a = L.pts[L.r[0]]; o.z = L.pts[L.r[1]]; return ED.pinta(); }
    if (a === 'monta') return monta(); if (a === 'monX') { if (T.gr) T.gr.anula(); return; } if (a === 'explica') return explica(); if (a === 'exPa') return T.gr && T.gr.pausa(); if (a === 'exFin') return T.gr && T.gr.para(); if (a === 'foco') return hojaFoco(); if (a === 'limpia') { ED.quitaTmp(); return ED.pide(); } if (a === 'punt') { T.punt = !T.punt; T.her = null; T.pend = null; ED.tip(); return ED.pinta(); } if (a === 'resSaca') return T.res && tecEnvia(T.res.f);
  }
  function escribe(k, t, ev) { const T = S(), o = T.o; if (k.startsWith('ver|')) { o.ver[k.slice(4)] = t.checked ? 1 : 0; ED.titulos(); } else if (k === 'nor' || k === 'ace') o[k] = t.checked ? 1 : 0; else if (k === 'oTit') { o.tit = t.value; return ED.pide(); } else if (k === 'fijo') { T.fijo = t.checked; if (T.fijo) T.limpia = 0; return; } else return; if (ev.type !== 'change') return; pega(o); ED.pinta(); }
  return { panel, clic, escribe, plan, graba, resultado, despierta, puede, SINREC };
})();
