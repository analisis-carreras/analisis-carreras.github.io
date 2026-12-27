// La conexión con el almacén del grupo (6.4 o más nuevo), solo para quien lo tiene. Trae los nombres de sus atletas y lleva los informes en PDF a la ficha de cada uno.
// Guarda en este aparato una clave limitada: con ella no se puede leer nada más. La clave de quien entrena se usa una vez, para pedirla, y no se guarda. Sin conectar, la app no habla con nadie.
const NB = (() => {
  const URLB = /^https:\/\/script\.google\.com\/(?:a\/macros\/[\w.-]+|macros)\/s\/[\w-]{20,200}\/exec$/;
  let C = null, ocup = '', err = '', eli = '';   // C: {u, t, L: [{id, n}], ult, env: {informe: {id, n, t}}}
  const con = () => !!(C && C.t), h = s => { const k = cmH(s) + cmH(s.split('').reverse().join('')) + cmH('·' + s); return 'tc' + k.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 22); };
  const pon = async x => { const N = await BD.cambia('nube', o => x === null ? null : Object.assign({}, o, x)); C = N; };
  async function pide(u, x, ms) {
    const ctl = new AbortController(), r = setTimeout(() => ctl.abort(), ms || 45000); let j;
    try { j = await (await fetch(u, { method: 'POST', body: JSON.stringify(x), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: ctl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' })).json(); } catch (e) { throw { code: 'red' }; } finally { clearTimeout(r); }
    if (!j || !j.ok) throw { code: j && j.code || 'error', msg: j && j.msg }; return j.r;
  }
  const mal = e => { const c = e && e.code; return c === 'red' ? 'No contesta. Mira la conexión y prueba otra vez.' : c === 'clave' ? 'El almacén no acepta esta conexión. Desconecta y vuelve a conectar en Yo.' : c === 'accion' ? 'Tu almacén es antiguo: hace falta el 6.4 o más nuevo.' : c === 'bloqueado' ? 'Está de baja: sus datos están bloqueados.' : c === 'grande' ? 'El informe pasa de 8 MB.' : String(e && (e.msg || e.message) || 'No se ha podido.').slice(0, 140); };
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
    if (window.AC_PRUEBA) return ''; const e = err ? '<div class="alarma" role="alert">' + esc(err) + '</div>' : ''; if (con()) return '<div class="card" id="nb"><h2>Conectada con tu grupo</h2>' + e + '<p class="mut">' + corre((C.L || []).length, 'atleta', 'atletas') + (C.ult ? ', al día desde las ' + new Date(C.ult).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }) + ' del ' + TS.fDiaL(new Date(C.ult).toISOString().slice(0, 10)) : '') + '. Los informes se envían desde cada análisis. Esta conexión solo sirve para ver los nombres y para poner o quitar esos informes.</p><div class="acc2b"><button class="btn sec" data-act="nbTrae"' + (ocup ? ' disabled' : '') + '>' + (ocup ? 'Un momento…' : 'Actualizar los atletas') + '</button><button class="btn sec" data-act="nbFuera">Desconectar</button></div></div>';
    return '<details class="card infd" id="nb"' + (err || ocup ? ' open' : '') + '><summary><b>Conectar con el almacén de mi grupo</b></summary>' + e + '<p>Solo para quien usa Entrenador con su almacén. Tus atletas salen aquí solos y los informes llegan a su ficha.</p><label class="mut" for="nb-u">Dirección del almacén</label><input class="inp" id="nb-u" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://script.google.com/…/exec"><label class="mut" for="nb-k">Tu clave de entrenador, o tu enlace de Entrenador</label><input class="inp" id="nb-k" type="password" autocomplete="off" autocapitalize="off" spellcheck="false"><p class="mut">La clave se usa una vez y no se guarda. Aquí queda otra limitada, que solo ve los nombres y pone o quita informes.</p><label class="nb-c"><input type="checkbox" id="nb-n"> <span>He perdido un móvil: desconectar los demás aparatos</span></label><button class="btn" data-act="nbCon"' + (ocup ? ' disabled' : '') + '>' + (ocup ? 'Conectando…' : 'Conectar') + '</button></details>';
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
  async function acc(a) {
    if (a === 'nbCon') return ocup ? 0 : conecta(); if (!con() || ocup) return;
    if (a === 'nbTrae') { ocup = 'trae'; err = ''; pintar(); try { await trae(); aviso('Atletas al día'); } catch (e) { err = mal(e); } ocup = ''; return pintar(); }
    if (a === 'nbFuera') { if (!confirm('¿Desconectar este aparato? Los nombres y los análisis se quedan aquí, y los informes enviados siguen en las fichas.')) return; await pon(null); err = ''; return pintar(); }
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
  return { con, tarjeta, enTec, enInf, lote, acc, carga, alDia, quien, nomDe, sin, manda: (A, id) => deTec(A).then(x => manda(kTec(A), id, x)), mal };
})();
