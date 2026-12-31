// La conexión con el almacén del grupo (6.5 o más nuevo; las series del plan, 6.6: series.js), solo para quien lo tiene. Trae los nombres de sus atletas y lleva a la ficha de cada uno los informes en PDF y los tiempos de las carreras.
// Guarda en este aparato una clave limitada: con ella no se puede leer nada más. La clave de quien entrena se usa una vez, para pedirla, y no se guarda. Sin conectar, la app no habla con nadie.
const NB = (() => {
  const URLB = /^https:\/\/script\.google\.com\/(?:a\/macros\/[\w.-]+|macros)\/s\/[\w-]{20,200}\/exec$/;
  let C = null, prog = '', ocup = '', err = '', eli = '';   // C: {u, t, L: [{id, n}], ult, env: {informe: {id, n, t}}}
  const con = () => !!(C && C.t), h = s => { const k = cmH(s) + cmH(s.split('').reverse().join('')) + cmH('·' + s); return 'tc' + k.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 22); };
  const pon = async x => { const N = await BD.cambia('nube', o => x === null ? null : Object.assign({}, o, x)); C = N; };
  async function pide(u, x, ms) {
    const ctl = new AbortController(), r = setTimeout(() => ctl.abort(), ms || 45000); let j;
    try { j = await (await fetch(u, { method: 'POST', body: JSON.stringify(x), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: ctl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' })).json(); } catch (e) { throw { code: 'red' }; } finally { clearTimeout(r); }
    if (!j || !j.ok) throw { code: j && j.code || 'error', msg: j && j.msg }; return j.r;
  }
  const mal = e => { const c = e && e.code; return c === 'red' ? 'No contesta. Mira la conexión y prueba otra vez.' : c === 'clave' ? 'El almacén no acepta esta conexión. Desconecta y vuelve a conectar en Yo.' : c === 'accion' ? 'Tu almacén es antiguo: hace falta el 6.6 o más nuevo.' : c === 'sinAlta' ? 'Le falta terminar el alta en su app.' : c === 'bloqueado' ? 'Está de baja: sus datos están bloqueados.' : c === 'grande' ? 'El informe pasa de 8 MB.' : String(e && (e.msg || e.message) || 'No se ha podido.').slice(0, 140); };
  // los nombres del grupo pasan a «Mis atletas». Quien ya no está pierde el enlace; si no tenía nada aquí, sale de la lista
  async function trae() {
    const r = await pide(C.u, { a: 'tc.lista', t: C.t }), L = (Array.isArray(r.L) ? r.L : []).slice(0, 500).map(x => x && /^[A-Za-z0-9]{4,24}$/.test(x.id || '') && txS(x.n, 80).trim() ? { id: x.id, n: txS(x.n, 80).trim() } : null).filter(Boolean), I = new Set(L.map(x => x.id)), usa = new Set(R.L.filter(a => a.C.length || tecDeAt(a).length).map(a => a.id));
    await atsPon(o => {
      let sig = o.sig || 1; const A = o.L.filter(a => !a.tc || I.has(a.tc) || usa.has(a.id)).map(a => { if (!a.tc || I.has(a.tc)) return a; const b = Object.assign({}, a); delete b.tc; return b; });
      L.forEach(x => { const k = clave(x.n); let i = A.findIndex(a => a.tc === x.id); if (i < 0) i = A.findIndex(a => !a.tc && (clave(a.n) === k || (a.al || []).includes(k))); let id = idAt(k); if (i < 0 && A.some(a => a.id === id)) id = idAt(k + ' ' + x.id); const v = i < 0 ? { id, n: x.n, al: [k], men: 0, num: 0 } : A[i], b = Object.assign({}, v, { tc: x.id, mio: 1, al: [...new Set((v.al || []).concat([clave(v.n), k]))] }); if (v.tc && v.n !== x.n) b.n = x.n; if (!b.num) b.num = sig++; if (i < 0) A.push(b); else A[i] = b; });
      return { v: 1, L: A, sig };
    });
    await pon({ L, ult: Date.now() });
  }
  async function conecta() {
    const u = String(($('nb-u') || {}).value || '').trim(), v = String(($('nb-k') || {}).value || '').trim(), m = /(?:[#&?]k=)?([A-Za-z0-9]{24,64})$/.exec(v), nuevo = !!($('nb-n') || {}).checked;
    if (!URLB.test(u)) { err = 'La dirección tiene que ser la del almacén: empieza por https://script.google.com/ y acaba en /exec.'; return pintar(); } if (!m) { err = 'Esa no parece tu clave de entrenador. Puedes pegar también tu enlace de Entrenador.'; return pintar(); }
    ocup = 'con'; err = ''; pintar();
    try { const r = await pide(u, { a: 'g.tecClave', k: m[1], nuevo }); if (!/^[a-f0-9]{40,80}$/i.test(r && r.token || '')) throw { code: 'error' }; await pon({ u, t: r.token }); await trae(); aviso('Conectada: ' + corre(C.L.length, 'atleta', 'atletas')); } catch (e) { err = e && e.code === 'clave' ? 'Esa clave no es la de tu almacén.' : e && e.code === 'permiso' ? 'Hace falta la clave de quien lleva el almacén.' : mal(e); }
    ocup = ''; pintar();
  }
  const b64 = b => new Promise((s, n) => { const r = new FileReader(); r.onload = () => s(String(r.result).split(',')[1]); r.onerror = () => n(new Error('archivo')); r.readAsDataURL(new Blob([b], { type: 'application/pdf' })); });
  // de quién es: el nombre del análisis, si es de una sola persona del grupo
  const quien = n => { const k = clave(n); if (!k || !con()) return ''; const I = new Set((C.L || []).map(x => x.id)), Q = R.ats.L.filter(a => a.tc && I.has(a.tc) && (clave(a.n) === k || (a.al || []).includes(k))); return Q.length === 1 ? Q[0].tc : ''; };
  const nomDe = id => ((C.L || []).find(x => x.id === id) || {}).n || '', kTec = A => 't|' + A.id, sin = A => !!(A.aut && !A.aut.ok), envDe = k => (C && C.env || {})[h(k)] || null;
  async function manda(k, id, x) {   // x: {b, n, tit, dia}
    if (x.b.byteLength > 8 * 1024 * 1024) throw { code: 'grande' }; const iid = h(k), v = envDe(k);
    await pide(C.u, { a: 'tc.subir', t: C.t, id, iid, dia: x.dia, tit: x.tit.slice(0, 80), n: x.n, tipo: 'application/pdf', b64: await b64(x.b) }, 180000);
    await pon({ env: Object.assign({}, C.env, { [iid]: { id, n: nomDe(id), t: Date.now() } }) }); if (v && v.id !== id) await pide(C.u, { a: 'tc.quita', t: C.t, id: v.id, iid }).catch(() => aviso('Mira la ficha de ' + v.n + ': el informe de antes sigue ahí'));
  }
  const deTec = async A => { const r = await tecPDFhaz(A); return { b: r.b, n: r.n, tit: 'Técnica · ' + tecTit(A), dia: A.dia }; };
  // ---------- en las pantallas ----------
  function tarjeta() {   // en Yo
    if (window.AC_PRUEBA) return ''; const e = err ? '<div class="alarma" role="alert">' + esc(err) + '</div>' : ''; if (con()) return '<div class="card" id="nb"><h2>Conectada con tu grupo</h2>' + e + '<p class="mut">' + corre((C.L || []).length, 'atleta', 'atletas') + (C.ult ? ', al día desde las ' + new Date(C.ult).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }) + ' del ' + TS.fDiaL(new Date(C.ult).toISOString().slice(0, 10)) : '') + '. Los tiempos se envían desde cada carrera, y los informes, desde cada análisis. Esta conexión solo sirve para ver los nombres y las series de carrera del último mes, y para poner o quitar esos tiempos e informes.</p><div class="acc2b"><button class="btn sec" data-act="nbTrae"' + (ocup ? ' disabled' : '') + '>' + (ocup ? 'Un momento…' : 'Actualizar los atletas') + '</button><button class="btn sec" data-act="nbFuera">Desconectar</button></div></div>';
    return '<details class="card infd" id="nb"' + (err || ocup ? ' open' : '') + '><summary><b>Conectar con el almacén de mi grupo</b></summary>' + e + '<p>Solo para quien usa Entrenador con su almacén. Tus atletas salen aquí solos, y los tiempos y los informes llegan a su ficha.</p><label class="mut" for="nb-u">Dirección del almacén</label><input class="inp" id="nb-u" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://script.google.com/…/exec"><label class="mut" for="nb-k">Tu clave de entrenador, o tu enlace de Entrenador</label><input class="inp" id="nb-k" type="password" autocomplete="off" autocapitalize="off" spellcheck="false"><p class="mut">La clave se usa una vez y no se guarda. Aquí queda otra limitada, que solo ve los nombres y las series de carrera del último mes, y pone o quita tiempos e informes.</p><label class="nb-c"><input type="checkbox" id="nb-n"> <span>He perdido un móvil: desconectar los demás aparatos</span></label><button class="btn" data-act="nbCon"' + (ocup ? ' disabled' : '') + '>' + (ocup ? 'Conectando…' : 'Conectar') + '</button></details>';
  }
  function envio(k, id, que) {   // la tarjeta para enviar un informe. id: de quién parece
    const v = envDe(k), L = C.L || [], s = eli && L.some(x => x.id === eli) ? eli : v && L.some(x => x.id === v.id) ? v.id : id, o = ocup === k;
    return '<div class="card nb-e"><h2>A la ficha del atleta</h2>' + (v ? '<p>Enviado a <b>' + esc(v.n) + '</b> el ' + TS.fDiaL(new Date(v.t).toISOString().slice(0, 10)) + '.</p>' : '') + '<label class="mut" for="nb-a">De quién es</label><select class="inp" id="nb-a"><option value="">Elige</option>' + L.slice().sort((a, b) => a.n.localeCompare(b.n, 'es')).map(x => '<option value="' + esc(x.id) + '"' + (x.id === s ? ' selected' : '') + '>' + esc(x.n) + '</option>').join('') + '</select><p class="mut">' + que + '</p><button class="btn" data-act="nbManda"' + (ocup ? ' disabled' : '') + '>' + (o ? 'Enviando…' : v ? 'Enviarlo otra vez' : 'Enviar a su ficha') + '</button>' + (v ? '<button class="lnk rojo" data-act="nbQuita"' + (ocup ? ' disabled' : '') + '>Quitarlo de su ficha</button>' : '') + '</div>';
  }
  const LOVE = 'Lo ve también el atleta en su app, en Documentación, con lo que hayas escrito en el informe.';
  const enTec = A => con() ? envio(kTec(A), quien(A.at), LOVE + (sin(A) ? ' <b>Aún está sin repasar.</b>' : '')) : '';
  function enInf() {   // al pie de un informe recién hecho
    const F = R.inf; if (!con() || !F || !F.res) return ''; if (F.k === 'tec') { const A = tecDe(F.tid); return A ? enTec(A) : ''; }
    return envio('n|' + F.res.n, F.k === 'at' ? quien((atl(R.sel) || {}).nombre) : '', LOVE + (F.k === 'car' ? ' <b>Es de toda la carrera: lleva los tiempos de los demás.</b>' : ''));
  }
  const lote = G => { if (!con()) return ''; const n = G.filter(A => AUT.hecho(A) && !sin(A) && quien(A.at)).length; return '<button class="btn sec au-b" data-act="nbLote"' + (n ? '' : ' disabled') + '>' + (n ? 'Enviar ' + (n === 1 ? 'el informe repasado a su ficha' : 'los ' + n + ' informes repasados a sus fichas') : 'Enviar a sus fichas: antes, repásalos') + '</button>'; };
  // ---------- los tiempos, como datos: a sus competiciones o tests, y la carrera entera a Entrenador ----------
  const D0 = c => parseFloat(c.prueba) || 0, enC = c => (C && C.car || {})[c.id] || null, firma = c => cmH(JSON.stringify([c.tipo, c.prueba, c.dia, c.an, c.compe, c.ronda, c.lugar, c.viento, c.hora, c.sx, c.P, c.nivel, c.cat, c.cub, c.vid, (c.filas || []).map(f => [quien(f.n), f.n, f.t, f.of, f.p, f.calle, f.tr, f.ap])]));
  function fichaDe(c, f) {   // cómo queda en su ficha, o por qué no va
    if (c.an) return { no: 'Solo se sabe el año: pon el día exacto en «Pasos y datos».' }; if (c.tipo === 'compe' && INF.rondaT(c.ronda) === 'entr') return { no: 'Es un entrenamiento: va con la carrera, no a sus competiciones.' };
    let it = itemC(c, f); const x = finDe(f); if (!it && c.tipo === 'compe' && x && D0(c) && !TS.esVallas(c.prueba) && Math.abs(c.P[c.P.length - 1] - D0(c)) < .01) it = itemC(Object.assign({}, c, { P: [D0(c)] }), Object.assign({}, f, { t: [x], p: [] }));
    if (!it) return { no: 'No tiene tiempos que se puedan guardar en su ficha.' }; const F = TS.desde(it); delete F.d.alt; F.obs = c.med || ''; const m = TS.valida(F); if (m) return { no: m }; const o = TS.limpia(F), N = TS.marcasUC([Object.assign({}, o, { est: 'ok' })]), k = Object.keys(N)[0];
    return { it: o, mk: k ? { k, s: N[k].s } : null };
  }
  const ponC = (id, x) => { const T = Object.assign({}, C.car); if (x) T[id] = Object.assign({}, T[id], x); else delete T[id]; return pon({ car: T }); };
  async function laSerie(c, f, id) {   // una serie de entreno: a la repetición libre de esa distancia, en su «Hoy»
    const X = SP.cabe(c, f); if (X) return { no: X }; const v = ((enC(c) || {}).A || {})[id] || {}, P = c.P.map((m, i) => [m, f.t[i]]).filter(p => p[1] != null);
    let b, z = { P, en: v.en };
    if (c.rep && !v.en) {   // se ha dicho qué repetición es
      const y = SP.reps(((await pide(C.u, { a: 'tc.plan', t: C.t, dia: c.dia, ids: [id] }, 60000)).L || [])[0], P[P.length - 1][0]), q = y[c.rep - 1]; if (y.length && !q) return { no: SP.pocas(y, P[P.length - 1][0]) }; if (q) { b = q.b; z = { P, gi: q.gi, ri: q.ri }; }
    }
    const r = (await pide(C.u, { a: 'tc.serie', b, t: C.t, id, dia: c.dia, gid: c.id, cam: c.cam, T: [z] }, 60000)).R[0]; if (r.ya) return { no: 'Su ' + c.rep + '.ª ya tiene ' + TS.fT(r.ya) + ': no se cambia.' }; if (r.cambio) return { iid: v.iid, en: v.en, tx: 'Ha cambiado ese tiempo en su app: se queda el suyo, ' + TS.fT(r.cambio) + '.' };
    return { iid: r.iid, en: { iid: r.iid, gi: r.gi, ri: r.ri, t: r.t }, tx: 'En su «Hoy»: ' + (r.n ? (r.ri + 1) + '.ª de ' + r.n + ' × ' + r.d + ' m.' : 'serie suelta de ' + r.d + ' m, porque no le quedaba ninguna libre en su plan.') };
  }
  async function una(c, f, id, modo, con) {   // una persona
    if (c.tipo === 'serie') return laSerie(c, f, id);
    const X = fichaDe(c, f); if (X.no) return { no: X.no }; const iid = h('m|' + c.id + '|' + id), r = await pide(C.u, { a: 'tc.marca', t: C.t, id, iid, it: X.it, mk: X.mk, modo, con }, 60000); return r.ya ? { ya: r.ya } : { iid: r.id, junta: r.junta ? 1 : 0, mk: r.mk || '' };
  }
  async function laCarrera(c) {
    const o = { filas: c.filas.map(f => { const g = quien(f.n), z = Object.assign({}, f); delete z.pa; delete z.club; if (g) z.at = g; return z; }) }; ['id', 'tipo', 'prueba', 'tramo', 'dia', 'an', 'sx', 'P', 'compe', 'ronda', 'lugar', 'viento', 'hora', 'vid', 'med', 'obs', 'nivel', 'cat', 'cub'].forEach(k => { if (c[k] != null) o[k] = c[k]; }); if (c.tipo === 'serie' && c.filas.length < 2) return pide(C.u, { a: 'tc.carreraX', t: C.t, cid: c.id }, 60000); return pide(C.u, { a: 'tc.carrera', t: C.t, c: o }, 60000);
  }
  async function mandaC(c, solo, modo, con, av) {   // solo: una persona que estaba en duda. av: para contarlo en la cámara
    const G = c.filas.map(f => [f, quien(f.n)]).filter(q => q[1] && (!solo || q[1] === solo)), A = Object.assign({}, (enC(c) || {}).A); let n = 0, mal_ = '';
    for (const [f, id] of G) { ocup = 'c|' + c.id; prog = ++n + ' de ' + G.length; pintar(); const v = A[id] || {}; try { const r = await una(c, f, id, modo || (v.iid && v.junta ? 'junta' : ''), con || v.iid); A[id] = r.no && v.iid ? v : r; if (av) av(f.id, r.no ? 'mal' : 'ok', r.no || r.tx); } catch (e) { mal_ = mal(e); if (av) av(f.id, 'mal', mal_); A[id] = Object.assign({}, v, { mal: mal_ }); if (e && (e.code === 'red' || e.code === 'clave' || e.code === 'accion')) break; } await ponC(c.id, { A: Object.assign({}, A) }); }
    if (!mal_) try { const r = await laCarrera(c); await ponC(c.id, { A, sin: r.sin || [], t: Date.now(), s: firma(c) }); } catch (e) { mal_ = mal(e); }
    ocup = ''; prog = ''; aviso(mal_ || (Object.values(A).some(a => a.ya) ? 'Falta que digas si es la misma' : 'Tiempos enviados')); pintar();
  }
  const NMK = { marca: ['Marca nueva', 'Mejora su marca actual.'], obj: ['Supera su objetivo', 'Mejora también su marca objetivo.'] };
  function enCar(c) {   // la tarjeta, en cada carrera
    if (!con() || !c || c.ej) return ''; const E = enC(c), A = E && E.A || {}, o = ocup === 'c|' + c.id, camb = E && E.t && E.s !== firma(c), se = c.tipo === 'serie', hay = Object.values(A).some(a => a.iid) || (E && E.t), M = Object.values(A).filter(a => a.mk);
    const fila = f => { const id = quien(f.n), a = A[id] || {}, X = !id || a.iid ? null : se ? { no: SP.cabe(c, f) } : fichaDe(c, f); let t = '', b = '';
      if (!id && ((E || {}).sin || []).includes(f.id)) t = 'Está de baja: no se ha guardado.'; else if (!id) t = 'No está en tu grupo: sale solo en la carrera, en Entrenador.'; else if (a.ya) { t = 'Ese día ya tiene ' + esc(pruC(c)) + '. ¿Es la misma?'; b = a.ya.map(y => '<button class="btn sec peq" data-act="nbMisma" data-arg="' + esc(id + '|' + y.id) + '"' + (ocup ? ' disabled' : '') + '>Es la misma: ' + esc([y.marca || 'sin marca', y.compe, y.ronda, y.por === 'at' ? 'puesta por el atleta' : ''].filter(Boolean).join(' · ')) + '</button>').join('') + '<button class="btn sec peq" data-act="nbOtra" data-arg="' + esc(id) + '"' + (ocup ? ' disabled' : '') + '>Es otra: añadirla</button>'; }
      else if (a.iid && se) t = esc(a.tx || 'En su «Hoy».'); else if (a.iid) t = a.junta ? 'En su ficha, junto a la que ya tenía.' : 'En su ficha.'; else t = X.no ? esc(X.no) : se ? 'Irá a su «Hoy», a la ' + (c.rep ? c.rep + '.ª' : 'primera libre') + ' de esa distancia.' : c.tipo === 'compe' ? 'Irá a sus competiciones.' : 'Irá a sus tests.';
      return '<li><b>' + esc(f.n) + '</b>' + (a.mk ? ' <span class="nb-m ' + a.mk + '">' + NMK[a.mk][0] + '</span>' : '') + '<small>' + t + (a.mal ? ' ' + esc(a.mal) : '') + '</small>' + (b ? '<span class="nb-bs">' + b + '</span>' : '') + '</li>'; };
    return '<div class="card nb-c2"><h2>Pasar los tiempos a tu grupo</h2><ul class="nb-l">' + c.filas.map(fila).join('') + '</ul>' + (M.length ? '<p class="nb-av">' + (M.some(a => a.mk === 'obj') ? 'Alguien supera su marca objetivo. ' : 'Hay marcas nuevas. ') + 'Para que cambien sus ritmos: en el Cuantificador, Grupo › «Marcas nuevas», ponla en sus marcas' + (M.some(a => a.mk === 'obj') ? ', cámbiale el objetivo en «Atletas y ritmos»' : '') + ' y publica.</p>' : '') + '<p class="mut">Cada atleta ve los suyos en ' + (se ? 'su «Hoy», como puestos por ti' : 'Tests y competiciones, ya validados') + '. ' + (se ? 'La serie' : 'La carrera') + ' entera solo la ves tú, en Entrenador › Tests › «Varios a la vez».</p>'
      + (Object.values(A).some(a => a.ya) ? '<p><b>Falta que digas, arriba, si es la misma o es otra.</b></p>' : hay && !camb && !Object.values(A).some(a => a.mal) && E.t ? '<p>Enviados el ' + TS.fDiaL(new Date(E.t).toISOString().slice(0, 10)) + '.</p>' : '<button class="btn" data-act="nbCar"' + (ocup ? ' disabled' : '') + '>' + (o ? 'Enviando ' + prog + '…' : camb ? 'Enviar los cambios' : hay ? 'Terminar de enviar' : 'Enviar los tiempos') + '</button>') + (hay ? '<button class="lnk rojo" data-act="nbCarX"' + (ocup ? ' disabled' : '') + '>Quitar lo enviado</button>' : '') + '</div>';
  }
  async function quitaC(c) {
    const A = (enC(c) || {}).A || {}, J = Object.values(A).some(a => a.junta); if (!confirm('¿Quitar estos tiempos de sus fichas y la carrera de Entrenador?' + (J ? ' Los que se juntaron con una competición que ya tenían se quedan: se corrigen en Entrenador.' : ''))) return; ocup = 'c|' + c.id; prog = ''; pintar();
    try { let qd = 0; for (const id of Object.keys(A)) if (A[id].iid && !A[id].junta) { if (A[id].en) qd += (await pide(C.u, { a: 'tc.serieX', t: C.t, id, dia: c.dia, gid: c.id, en: [A[id].en] }, 60000).catch(e => { if (e.code !== 'bloqueado') throw e; return {}; })).quedan || 0; else await pide(C.u, { a: 'tc.marcaX', t: C.t, id, iid: A[id].iid }).catch(e => { if (e.code !== 'bloqueado') throw e; }); const B = Object.assign({}, (enC(c) || {}).A); delete B[id]; await ponC(c.id, { A: B }); } await pide(C.u, { a: 'tc.carreraX', t: C.t, cid: c.id }); await ponC(c.id, null); aviso(qd ? 'Quitado. Queda lo que alguien ha cambiado en su app' : 'Quitado'); } catch (e) { aviso(mal(e)); } ocup = ''; pintar();
  }
  async function acc(a, g) {
    if (/^nbS[a-z]/.test(a)) return con() ? SP.acc(a, g) : 0;
    if (/^nb(Car|CarX|Misma|Otra)$/.test(a)) { const c = carDe(R.gid); if (!c || !con() || ocup) return; if (a === 'nbCarX') return quitaC(c); if (a === 'nbCar') return mandaC(c); const [id, y] = String(g).split('|'); return mandaC(c, id, a === 'nbMisma' ? 'junta' : 'otra', y); }
    if (a === 'nbCon') return ocup ? 0 : conecta(); if (!con() || ocup) return;
    if (a === 'nbTrae') { ocup = 'trae'; err = ''; pintar(); try { await trae(); aviso('Atletas al día'); } catch (e) { err = mal(e); } ocup = ''; return pintar(); }
    if (a === 'nbFuera') { const sn = SP.sinEnviar(); if (!confirm((sn ? 'Hay ' + corre(sn, 'serie medida', 'series medidas') + ' sin enviar, y se ' + (sn === 1 ? 'pierde' : 'pierden') + '. ' : '') + '¿Desconectar este aparato? Los nombres y los análisis se quedan aquí, y los informes enviados siguen en las fichas.')) return; await pon(null); err = ''; return pintar(); }
    if (a === 'nbLote') return AUT.envia(R.sid);
    const F = R.vista === 'informe' ? R.inf : null, A = F ? F.k === 'tec' ? tecDe(F.tid) : null : tecDe(R.tid); if (!A && !(F && F.res)) return; const k = A ? kTec(A) : 'n|' + F.res.n;
    if (a === 'nbQuita') { const v = envDe(k); if (!v || !confirm('¿Quitar este informe de la ficha de ' + v.n + '?')) return; ocup = k; pintar(); try { await pide(C.u, { a: 'tc.quita', t: C.t, id: v.id, iid: h(k) }); const E = Object.assign({}, C.env); delete E[h(k)]; await pon({ env: E }); aviso('Quitado de su ficha'); } catch (e) { aviso(mal(e)); } ocup = ''; return pintar(); }
    if (a === 'nbManda') {
      const id = ($('nb-a') || {}).value || ''; if (!id) return aviso('Elige de quién es'); const de = A && A.at && quien(A.at) !== id; if (de && !confirm('El análisis pone «' + A.at + '» y vas a enviarlo a ' + nomDe(id) + '. ¿Seguir?')) return; if (A && sin(A) && !confirm('Nadie ha repasado las fotos ni las pisadas. ' + nomDe(id) + ' lo verá así. ¿Enviarlo?')) return; if (F && F.k === 'car' && !confirm('Este informe lleva los tiempos de otras personas. ¿Enviarlo a ' + nomDe(id) + '?')) return;
      eli = id; ocup = k; pintar(); try { await manda(k, id, A ? F && F.res ? { b: F.res.b, n: F.res.n, tit: 'Técnica · ' + tecTit(A), dia: A.dia } : await deTec(A) : { b: F.res.b, n: F.res.n, tit: F.res.n.replace(/\.pdf$/, ''), dia: R.hoy }); aviso('Enviado a la ficha de ' + nomDe(id)); } catch (e) { aviso(mal(e)); } ocup = ''; eli = ''; return pintar();
    }
  }
  async function carga() { try { const o = await BD.lee('nube'); C = o && URLB.test(o.u || '') && o.t ? o : null; } catch (e) { C = null; } }
  async function alDia() { if (!con() || Date.now() - (C.ult || 0) < 6 * 36e5 || navigator.onLine === false) return; try { await trae(); if (!ocup && !tecleando() && ['ats', 'yo'].includes(R.vista)) pintar(); } catch (e) { if (e && e.code === 'clave') err = mal(e); } }
  return { api: (x, ms) => pide(C.u, Object.assign({ t: C.t }, x), ms || 60000), dato: k => (C || {})[k], pon, mandaC, con, tarjeta, enTec, enInf, enCar, lote, acc, carga, alDia, quien, nomDe, sin, manda: (A, id) => deTec(A).then(x => manda(kTec(A), id, x)), mal };
})();
